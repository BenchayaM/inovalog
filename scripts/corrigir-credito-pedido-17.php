<?php
header('Content-Type: text/html; charset=utf-8');
require_once 'api-bridge/dbconfig.php';

echo "<h1>🔧 CORREÇÃO DO CRÉDITO - PEDIDO PED-2025-0017</h1>";

try {
    // 1. Verificar dados do pedido e proforma
    echo "<h2>1. Verificando dados do pedido e proforma</h2>";
    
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
        WHERE o.numero = 'PED-2025-0017'
        ORDER BY cp.data_pagamento DESC
        LIMIT 1
    ";
    
    $stmt = $pdo->prepare($query);
    $stmt->execute();
    $data = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$data) {
        echo "<p style='color: red;'>❌ Dados do pedido PED-2025-0017 não encontrados!</p>";
        exit;
    }
    
    echo "<p>✅ Dados encontrados:</p>";
    echo "<ul>";
    echo "<li><strong>Pedido:</strong> {$data['order_number']} (ID: {$data['order_id']})</li>";
    echo "<li><strong>Valor do Pedido:</strong> R$ " . number_format($data['order_value'], 2, ',', '.') . "</li>";
    echo "<li><strong>Proforma:</strong> {$data['proforma_number']} (ID: {$data['proforma_id']})</li>";
    echo "<li><strong>Valor da Proforma:</strong> R$ " . number_format($data['proforma_value'], 2, ',', '.') . "</li>";
    echo "<li><strong>Pagamento Registrado:</strong> R$ " . number_format($data['payment_value'], 2, ',', '.') . "</li>";
    echo "<li><strong>Data do Pagamento:</strong> {$data['data_pagamento']}</li>";
    echo "</ul>";
    
    // 2. Calcular excedente correto
    $orderValue = $data['order_value'];
    $proformaValue = $data['proforma_value'];
    $paymentValue = $data['payment_value'];
    $expectedOverpayment = $proformaValue - $orderValue;
    
    echo "<h2>2. Cálculo do excedente</h2>";
    echo "<ul>";
    echo "<li><strong>Valor da Proforma:</strong> R$ " . number_format($proformaValue, 2, ',', '.') . "</li>";
    echo "<li><strong>Valor do Pedido:</strong> R$ " . number_format($orderValue, 2, ',', '.') . "</li>";
    echo "<li><strong>Excedente Esperado:</strong> R$ " . number_format($expectedOverpayment, 2, ',', '.') . "</li>";
    echo "<li><strong>Pagamento Registrado:</strong> R$ " . number_format($paymentValue, 2, ',', '.') . "</li>";
    echo "</ul>";
    
    // 3. Verificando créditos existentes para este pagamento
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
    $missingCredit = $expectedOverpayment - $totalExistingCredit;
    
    echo "<h2>4. Análise do crédito faltante</h2>";
    echo "<ul>";
    echo "<li><strong>Excedente Esperado:</strong> R$ " . number_format($expectedOverpayment, 2, ',', '.') . "</li>";
    echo "<li><strong>Crédito Existente:</strong> R$ " . number_format($totalExistingCredit, 2, ',', '.') . "</li>";
    echo "<li><strong>Crédito Faltante:</strong> R$ " . number_format($missingCredit, 2, ',', '.') . "</li>";
    echo "</ul>";
    
    if ($missingCredit > 0) {
        echo "<p style='color: red;'>❌ Há crédito faltante que precisa ser criado!</p>";
        
        // 5. Criar o crédito faltante
        echo "<h2>5. Criando crédito faltante</h2>";
        
        $insertQuery = "
            INSERT INTO customer_credits (
                customer_id, 
                valor, 
                descricao, 
                usado_em_pagamento_id,
                data_credito
            ) VALUES (?, ?, ?, ?, NOW())
        ";
        
        $customerId = 17; // ID do cliente TESTE COMPANY
        $creditDesc = "Correção de crédito faltante - Pedido: {$data['order_number']}, Proforma: {$data['proforma_number']}, Valor pago: R$ " . number_format($proformaValue, 2, ',', '.') . ", Valor pedido: R$ " . number_format($orderValue, 2, ',', '.') . ", Excedente: R$ " . number_format($expectedOverpayment, 2, ',', '.');
        
        $stmt = $pdo->prepare($insertQuery);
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
        
        // 6. Verificar crédito total do cliente
        echo "<h2>6. Verificando crédito total do cliente</h2>";
        
        $totalQuery = "
            SELECT 
                c.nome as cliente_nome,
                SUM(cc.valor) as total_credito
            FROM customer_credits cc
            JOIN customers c ON cc.customer_id = c.id
            WHERE cc.customer_id = ?
            GROUP BY cc.customer_id, c.nome
        ";
        
        $stmt = $pdo->prepare($totalQuery);
        $stmt->execute([$customerId]);
        $totalCredit = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($totalCredit) {
            echo "<p><strong>Cliente:</strong> {$totalCredit['cliente_nome']}</p>";
            echo "<p><strong>Total de Crédito:</strong> R$ " . number_format($totalCredit['total_credito'], 2, ',', '.') . "</p>";
        }
        
    } else {
        echo "<p style='color: green;'>✅ O crédito já está correto!</p>";
    }
    
    echo "<h2>✅ CORREÇÃO CONCLUÍDA!</h2>";
    echo "<p>O crédito do pedido PED-2025-0017 foi verificado e corrigido.</p>";
    
} catch (PDOException $e) {
    echo "<p style='color: red;'>❌ Erro de banco de dados: " . $e->getMessage() . "</p>";
} catch (Exception $e) {
    echo "<p style='color: red;'>❌ Erro: " . $e->getMessage() . "</p>";
}
?> 