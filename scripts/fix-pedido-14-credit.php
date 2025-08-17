<?php
header('Content-Type: application/json');
require_once 'api-bridge/dbconfig.php';

echo "=== CORREÇÃO DE CRÉDITO PEDIDO 14 ===\n";

try {
    // Buscar o pagamento do pedido 14
    $paymentQuery = "
        SELECT 
            cp.id as payment_id,
            cp.customer_id,
            cp.valor_pago,
            cp.data_pagamento,
            o.id as order_id,
            o.numero as order_number,
            o.valor_total as order_value,
            p.id as proforma_id,
            p.numero as proforma_number,
            p.subtotal as proforma_value
        FROM customer_payments cp
        LEFT JOIN orders o ON cp.order_id = o.id
        LEFT JOIN proforma_invoices p ON cp.proforma_id = p.id
        WHERE o.numero = 'PED-2025-0014'
        ORDER BY cp.data_pagamento DESC
        LIMIT 1
    ";
    
    $stmt = $pdo->prepare($paymentQuery);
    $stmt->execute();
    $payment = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if (!$payment) {
        echo "❌ Pagamento do pedido PED-2025-0014 não encontrado!\n";
        exit;
    }
    
    echo "📦 Pagamento encontrado:\n";
    echo "- ID do pagamento: {$payment['payment_id']}\n";
    echo "- Cliente ID: {$payment['customer_id']}\n";
    echo "- Valor pago: R$ " . number_format($payment['valor_pago'], 2) . "\n";
    echo "- Valor do pedido: R$ " . number_format($payment['order_value'], 2) . "\n";
    echo "- Valor da proforma: R$ " . number_format($payment['proforma_value'], 2) . "\n";
    
    // Calcular o excedente
    $overpayment = max(0, $payment['valor_pago'] - $payment['order_value']);
    
    echo "\n💰 Excedente calculado: R$ " . number_format($overpayment, 2) . "\n";
    
    if ($overpayment > 0) {
        // Verificar se já existe crédito para este pagamento
        $creditCheckQuery = "
            SELECT id, valor, descricao 
            FROM customer_credits 
            WHERE usado_em_pagamento_id = ?
        ";
        
        $stmt = $pdo->prepare($creditCheckQuery);
        $stmt->execute([$payment['payment_id']]);
        $existingCredit = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($existingCredit) {
            echo "⚠️  Crédito já existe para este pagamento:\n";
            echo "- ID: {$existingCredit['id']}\n";
            echo "- Valor: R$ " . number_format($existingCredit['valor'], 2) . "\n";
            echo "- Descrição: {$existingCredit['descricao']}\n";
        } else {
            // Criar o crédito
            $creditQuery = "
                INSERT INTO customer_credits (
                    customer_id, 
                    valor, 
                    descricao, 
                    usado_em_pagamento_id,
                    data_credito
                ) VALUES (?, ?, ?, ?, NOW())
            ";
            
            $creditDesc = "Pagamento excedente via proforma - Pedido: {$payment['order_number']}, Valor pago: R$ " . number_format($payment['valor_pago'], 2) . ", Valor pedido: R$ " . number_format($payment['order_value'], 2) . ", Valor proforma: R$ " . number_format($payment['proforma_value'], 2);
            
            $stmt = $pdo->prepare($creditQuery);
            $stmt->execute([
                $payment['customer_id'],
                $overpayment,
                $creditDesc,
                $payment['payment_id']
            ]);
            
            $creditId = $pdo->lastInsertId();
            
            echo "✅ Crédito criado com sucesso!\n";
            echo "- ID do crédito: {$creditId}\n";
            echo "- Valor: R$ " . number_format($overpayment, 2) . "\n";
            echo "- Descrição: {$creditDesc}\n";
        }
        
        // Verificar crédito total do cliente
        $totalCreditQuery = "
            SELECT 
                c.nome as cliente_nome,
                SUM(cc.valor) as total_credito
            FROM customer_credits cc
            JOIN customers c ON cc.customer_id = c.id
            WHERE cc.customer_id = ?
            GROUP BY cc.customer_id, c.nome
        ";
        
        $stmt = $pdo->prepare($totalCreditQuery);
        $stmt->execute([$payment['customer_id']]);
        $totalCredit = $stmt->fetch(PDO::FETCH_ASSOC);
        
        if ($totalCredit) {
            echo "\n📊 Resumo do cliente:\n";
            echo "- Nome: {$totalCredit['cliente_nome']}\n";
            echo "- Total de crédito: R$ " . number_format($totalCredit['total_credito'], 2) . "\n";
        }
        
    } else {
        echo "ℹ️  Não há excedente para criar crédito.\n";
    }
    
} catch (PDOException $e) {
    echo "❌ Erro: " . $e->getMessage() . "\n";
} catch (Exception $e) {
    echo "❌ Erro: " . $e->getMessage() . "\n";
}
?> 