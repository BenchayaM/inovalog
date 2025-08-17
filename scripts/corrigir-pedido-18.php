<?php
header('Content-Type: text/html; charset=utf-8');
require_once '../api-bridge/dbconfig.php';

echo "<h1>🔧 CORREÇÃO MANUAL - PEDIDO PED-2025-0018</h1>";

try {
    // 1. Verificar dados atuais
    echo "<h2>1. Verificando dados atuais</h2>";
    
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
            cp.data_pagamento
        FROM orders o
        LEFT JOIN proforma_invoices p ON p.order_id = o.id
        LEFT JOIN customer_payments cp ON cp.order_id = o.id
        WHERE o.numero = 'PED-2025-0018'
        ORDER BY cp.data_pagamento DESC
        LIMIT 1
    ";
    
    $stmt = $pdo->prepare($query);
    $stmt->execute();
    $data = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$data) {
        echo "<p style='color: red;'>❌ Dados do pedido PED-2025-0018 não encontrados!</p>";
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
    echo "</ul>";
    
    // 2. Calcular correções necessárias
    $orderValue = $data['order_value'];
    $proformaValue = $data['proforma_value'];
    $currentPaymentValue = $data['payment_value'];
    
    // Nova lógica: valor pago = valor da proforma
    $correctPaymentValue = $proformaValue;
    $excedente = $correctPaymentValue - $orderValue;
    
    echo "<h2>2. Cálculo das correções</h2>";
    echo "<table border='1' style='border-collapse: collapse; width: 100%; margin: 10px 0;'>";
    echo "<tr style='background: #f0f0f0;'>";
    echo "<th>Item</th>";
    echo "<th>Valor Atual</th>";
    echo "<th>Valor Correto</th>";
    echo "<th>Diferença</th>";
    echo "</tr>";
    echo "<tr>";
    echo "<td><strong>Valor Pago</strong></td>";
    echo "<td>R$ " . number_format($currentPaymentValue, 2, ',', '.') . "</td>";
    echo "<td>R$ " . number_format($correctPaymentValue, 2, ',', '.') . "</td>";
    echo "<td>R$ " . number_format($correctPaymentValue - $currentPaymentValue, 2, ',', '.') . "</td>";
    echo "</tr>";
    echo "<tr>";
    echo "<td><strong>Crédito a Criar</strong></td>";
    echo "<td>R$ 0,00</td>";
    echo "<td>R$ " . number_format($excedente, 2, ',', '.') . "</td>";
    echo "<td>+R$ " . number_format($excedente, 2, ',', '.') . "</td>";
    echo "</tr>";
    echo "</table>";
    
    // 3. Verificar se já existe crédito para este pagamento
    echo "<h2>3. Verificando créditos existentes</h2>";
    
    $creditQuery = "
        SELECT id, valor, descricao, data_credito
        FROM customer_credits 
        WHERE usado_em_pagamento_id = ?
        ORDER BY data_credito DESC
    ";
    
    $stmt = $pdo->prepare($creditQuery);
    $stmt->execute([$data['payment_id']]);
    $existingCredits = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    $totalExistingCredit = 0;
    if ($existingCredits) {
        echo "<p>✅ Créditos existentes para este pagamento:</p>";
        echo "<ul>";
        foreach ($existingCredits as $credit) {
            echo "<li><strong>ID:</strong> {$credit['id']} - <strong>Valor:</strong> R$ " . number_format($credit['valor'], 2, ',', '.') . " - <strong>Descrição:</strong> {$credit['descricao']}</li>";
            $totalExistingCredit += $credit['valor'];
        }
        echo "</ul>";
        echo "<p><strong>Total de crédito existente:</strong> R$ " . number_format($totalExistingCredit, 2, ',', '.') . "</p>";
    } else {
        echo "<p>⚠️ Nenhum crédito encontrado para este pagamento.</p>";
    }
    
    // 4. Calcular crédito faltante
    $missingCredit = $excedente - $totalExistingCredit;
    
    echo "<h2>4. Análise da correção</h2>";
    echo "<ul>";
    echo "<li><strong>Excedente Esperado:</strong> R$ " . number_format($excedente, 2, ',', '.') . "</li>";
    echo "<li><strong>Crédito Existente:</strong> R$ " . number_format($totalExistingCredit, 2, ',', '.') . "</li>";
    echo "<li><strong>Crédito Faltante:</strong> R$ " . number_format($missingCredit, 2, ',', '.') . "</li>";
    echo "</ul>";
    
    // 5. Executar correções
    echo "<h2>5. Executando correções</h2>";
    
    $pdo->beginTransaction();
    
    try {
        // 5.1. Atualizar valor pago
        echo "<p>📝 Atualizando valor pago...</p>";
        
        $updatePaymentQuery = "
            UPDATE customer_payments 
            SET valor_pago = ? 
            WHERE id = ?
        ";
        
        $stmt = $pdo->prepare($updatePaymentQuery);
        $stmt->execute([$correctPaymentValue, $data['payment_id']]);
        
        echo "<p style='color: green;'>✅ Valor pago atualizado de R$ " . number_format($currentPaymentValue, 2, ',', '.') . " para R$ " . number_format($correctPaymentValue, 2, ',', '.') . "</p>";
        
        // 5.2. Criar crédito faltante (se necessário)
        if ($missingCredit > 0) {
            echo "<p>📝 Criando crédito faltante...</p>";
            
            $customerId = 17; // ID do cliente TESTE COMPANY
            
            $insertCreditQuery = "
                INSERT INTO customer_credits (
                    customer_id,
                    valor,
                    descricao,
                    usado_em_pagamento_id,
                    data_credito
                ) VALUES (?, ?, ?, ?, NOW())
            ";
            
            $creditDesc = "Correção manual - Pedido: {$data['order_number']}, Valor proforma: R$ " . number_format($proformaValue, 2, ',', '.') . ", Valor pedido: R$ " . number_format($orderValue, 2, ',', '.') . ", Excedente: R$ " . number_format($excedente, 2, ',', '.');
            
            $stmt = $pdo->prepare($insertCreditQuery);
            $stmt->execute([
                $customerId,
                $missingCredit,
                $creditDesc,
                $data['payment_id']
            ]);
            
            $newCreditId = $pdo->lastInsertId();
            
            echo "<p style='color: green;'>✅ Crédito faltante criado com sucesso!</p>";
            echo "<ul>";
            echo "<li><strong>ID do Crédito:</strong> {$newCreditId}</li>";
            echo "<li><strong>Valor:</strong> R$ " . number_format($missingCredit, 2, ',', '.') . "</li>";
            echo "<li><strong>Descrição:</strong> {$creditDesc}</li>";
            echo "</ul>";
        } else {
            echo "<p style='color: green;'>✅ O crédito já está correto!</p>";
        }
        
        $pdo->commit();
        
        echo "<h2>✅ CORREÇÃO CONCLUÍDA COM SUCESSO!</h2>";
        echo "<p>O pedido PED-2025-0018 foi corrigido:</p>";
        echo "<ul>";
        echo "<li>✅ Valor pago atualizado para R$ " . number_format($correctPaymentValue, 2, ',', '.') . "</li>";
        if ($missingCredit > 0) {
            echo "<li>✅ Crédito de R$ " . number_format($missingCredit, 2, ',', '.') . " criado para o cliente</li>";
        }
        echo "<li>✅ Interface agora mostrará o restante como crédito</li>";
        echo "</ul>";
        
    } catch (Exception $e) {
        $pdo->rollBack();
        echo "<p style='color: red;'>❌ Erro durante a correção: " . $e->getMessage() . "</p>";
        echo "<p>Rollback executado. Nenhuma alteração foi aplicada.</p>";
    }
    
} catch (PDOException $e) {
    echo "<p style='color: red;'>❌ Erro de banco de dados: " . $e->getMessage() . "</p>";
} catch (Exception $e) {
    echo "<p style='color: red;'>❌ Erro: " . $e->getMessage() . "</p>";
}
?> 