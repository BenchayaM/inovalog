<?php
header('Content-Type: text/html; charset=utf-8');
require_once '../api-bridge/dbconfig.php';

echo "<h1>🔍 DEBUG DO PAGAMENTO</h1>";

try {
    // 1. Verificar dados atuais
    echo "<h2>1. Dados atuais do pedido</h2>";
    
    $query = "
        SELECT 
            o.id as order_id,
            o.numero as order_number,
            o.valor_total as order_value,
            p.id as proforma_id,
            p.numero as proforma_number,
            p.subtotal as proforma_value,
            cp.id as payment_id,
            cp.valor_pago as payment_value,
            cp.data_pagamento,
            cp.origem,
            cp.observacao
        FROM orders o
        LEFT JOIN proforma_invoices p ON p.order_id = o.id
        LEFT JOIN customer_payments cp ON cp.order_id = o.id
        WHERE o.numero = 'PED-2025-0001'
        ORDER BY cp.data_pagamento DESC
        LIMIT 1
    ";
    
    $stmt = $pdo->prepare($query);
    $stmt->execute();
    $data = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$data) {
        echo "<p style='color: red;'>❌ Dados do pedido PED-2025-0001 não encontrados!</p>";
        exit;
    }
    
    echo "<p>✅ Dados encontrados:</p>";
    echo "<ul>";
    echo "<li><strong>Pedido:</strong> {$data['order_number']} (ID: {$data['order_id']})</li>";
    echo "<li><strong>Valor do Pedido:</strong> R$ " . number_format($data['order_value'], 2, ',', '.') . "</li>";
    echo "<li><strong>Proforma:</strong> {$data['proforma_number']} (ID: {$data['proforma_id']})</li>";
    echo "<li><strong>Valor da Proforma:</strong> R$ " . number_format($data['proforma_value'], 2, ',', '.') . "</li>";
    echo "<li><strong>Pagamento Atual:</strong> R$ " . number_format($data['payment_value'], 2, ',', '.') . "</li>";
    echo "<li><strong>Data do Pagamento:</strong> {$data['data_pagamento']}</li>";
    echo "<li><strong>Origem:</strong> {$data['origem']}</li>";
    echo "<li><strong>Observação:</strong> {$data['observacao']}</li>";
    echo "</ul>";
    
    // 2. Verificar créditos
    echo "<h2>2. Créditos do cliente</h2>";
    
    $creditQuery = "
        SELECT id, valor, descricao, data_credito, usado_em_pagamento_id
        FROM customer_credits 
        WHERE customer_id = (SELECT customer_id FROM orders WHERE numero = 'PED-2025-0001')
        ORDER BY data_credito DESC
    ";
    
    $stmt = $pdo->prepare($creditQuery);
    $stmt->execute();
    $credits = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if ($credits) {
        echo "<p>✅ Créditos encontrados:</p>";
        echo "<ul>";
        $totalCredit = 0;
        foreach ($credits as $credit) {
            echo "<li><strong>ID:</strong> {$credit['id']} - <strong>Valor:</strong> R$ " . number_format($credit['valor'], 2, ',', '.') . " - <strong>Descrição:</strong> {$credit['descricao']}</li>";
            $totalCredit += $credit['valor'];
        }
        echo "</ul>";
        echo "<p><strong>Total de crédito:</strong> R$ " . number_format($totalCredit, 2, ',', '.') . "</p>";
    } else {
        echo "<p>⚠️ Nenhum crédito encontrado.</p>";
    }
    
    // 3. Simular o que deveria acontecer
    echo "<h2>3. Análise do problema</h2>";
    
    $orderValue = $data['order_value'];
    $proformaValue = $data['proforma_value'];
    $currentPaymentValue = $data['payment_value'];
    
    echo "<p><strong>Problema identificado:</strong></p>";
    echo "<ul>";
    echo "<li>✅ Valor do pedido: R$ " . number_format($orderValue, 2, ',', '.') . "</li>";
    echo "<li>✅ Valor da proforma: R$ " . number_format($proformaValue, 2, ',', '.') . "</li>";
    echo "<li>❌ Valor pago registrado: R$ " . number_format($currentPaymentValue, 2, ',', '.') . " (DEVERIA SER R$ " . number_format($proformaValue, 2, ',', '.') . ")</li>";
    echo "<li>❌ Crédito esperado: R$ " . number_format($proformaValue - $orderValue, 2, ',', '.') . " (NÃO FOI CRIADO)</li>";
    echo "</ul>";
    
    echo "<p style='color: red;'><strong>CONCLUSÃO:</strong> O sistema registrou apenas o valor do pedido (R$ " . number_format($orderValue, 2, ',', '.') . ") em vez do valor da proforma (R$ " . number_format($proformaValue, 2, ',', '.') . ").</p>";
    
    // 4. Corrigir manualmente
    echo "<h2>4. Correção manual</h2>";
    
    if ($currentPaymentValue != $proformaValue) {
        echo "<p>🔧 Corrigindo pagamento...</p>";
        
        $pdo->beginTransaction();
        
        try {
            // Atualizar valor pago
            $updateQuery = "UPDATE customer_payments SET valor_pago = ? WHERE order_id = ?";
            $stmt = $pdo->prepare($updateQuery);
            $stmt->execute([$proformaValue, $data['order_id']]);
            
            echo "<p style='color: green;'>✅ Valor pago atualizado de R$ " . number_format($currentPaymentValue, 2, ',', '.') . " para R$ " . number_format($proformaValue, 2, ',', '.') . "</p>";
            
            // Criar crédito
            $expectedCredit = $proformaValue - $orderValue;
            
            $insertCreditQuery = "
                INSERT INTO customer_credits (
                    customer_id, valor, descricao, usado_em_pagamento_id, data_credito
                ) VALUES (?, ?, ?, ?, NOW())
            ";
            
            $customerId = 17; // ID do cliente TESTE COMPANY
            $creditDesc = "Correção manual - Pedido: {$data['order_number']}, Valor proforma: R$ " . number_format($proformaValue, 2, ',', '.') . ", Valor pedido: R$ " . number_format($orderValue, 2, ',', '.') . ", Excedente: R$ " . number_format($expectedCredit, 2, ',', '.');
            
            $stmt = $pdo->prepare($insertCreditQuery);
            $stmt->execute([
                $customerId,
                $expectedCredit,
                $creditDesc,
                $data['payment_id']
            ]);
            
            $newCreditId = $pdo->lastInsertId();
            
            echo "<p style='color: green;'>✅ Crédito criado: R$ " . number_format($expectedCredit, 2, ',', '.') . " (ID: {$newCreditId})</p>";
            
            $pdo->commit();
            
            echo "<h2>✅ CORREÇÃO CONCLUÍDA!</h2>";
            echo "<p>🎉 O pagamento foi corrigido:</p>";
            echo "<ul>";
            echo "<li>✅ Valor pago: R$ " . number_format($proformaValue, 2, ',', '.') . "</li>";
            echo "<li>✅ Crédito criado: R$ " . number_format($expectedCredit, 2, ',', '.') . "</li>";
            echo "<li>✅ Interface deve mostrar saldo negativo em verde</li>";
            echo "</ul>";
            
        } catch (Exception $e) {
            $pdo->rollBack();
            echo "<p style='color: red;'>❌ Erro durante correção: " . $e->getMessage() . "</p>";
        }
        
    } else {
        echo "<p style='color: green;'>✅ O pagamento já está correto!</p>";
    }
    
} catch (PDOException $e) {
    echo "<p style='color: red;'>❌ Erro de banco de dados: " . $e->getMessage() . "</p>";
} catch (Exception $e) {
    echo "<p style='color: red;'>❌ Erro: " . $e->getMessage() . "</p>";
}
?> 