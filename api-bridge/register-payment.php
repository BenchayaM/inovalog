<?php
header('Content-Type: application/json');
require_once 'dbconfig.php';

$data = json_decode(file_get_contents('php://input'), true);

$customer_id = $data['customer_id'];
$order_id = $data['order_id'];
$proforma_id = $data['proforma_id'];
$valor_pago = $data['valor_pago'];
$data_pagamento = $data['data_pagamento'];
$origem = $data['origem'];
$observacao = $data['observacao'];

$query = "INSERT INTO customer_payments (customer_id, order_id, proforma_id, valor_pago, data_pagamento, origem, observacao)
          VALUES (?, ?, ?, ?, ?, ?, ?)";

$stmt = $conn->prepare($query);
$stmt->bind_param("iiidsss", $customer_id, $order_id, $proforma_id, $valor_pago, $data_pagamento, $origem, $observacao);

if ($stmt->execute()) {
    $payment_id = $conn->insert_id;
    
    // Verificar se há pagamento excedente e criar crédito automaticamente
    if ($order_id) {
        // Buscar o valor total do pedido
        $order_query = "SELECT valor_total FROM orders WHERE id = ?";
        $order_stmt = $conn->prepare($order_query);
        $order_stmt->bind_param("i", $order_id);
        $order_stmt->execute();
        $order_result = $order_stmt->get_result();
        
        if ($order_result->num_rows > 0) {
            $order_data = $order_result->fetch_assoc();
            $order_value = $order_data['valor_total'];
            $overpayment = max(0, $valor_pago - $order_value);
            
            // Se há pagamento excedente, criar crédito
            if ($overpayment > 0) {
                $credit_query = "INSERT INTO customer_credits (customer_id, valor, descricao, usado_em_pagamento_id) VALUES (?, ?, ?, ?)";
                $credit_stmt = $conn->prepare($credit_query);
                $credit_desc = "Pagamento excedente do pedido $order_id - Valor pago: $" . number_format($valor_pago, 2) . ", Valor pedido: $" . number_format($order_value, 2);
                $credit_stmt->bind_param("idsi", $customer_id, $overpayment, $credit_desc, $payment_id);
                $credit_stmt->execute();
            }
        }
    }
    
    // Verificar se há pagamento excedente por proforma e criar crédito automaticamente
    if ($proforma_id) {
        // Buscar o valor total da proforma e do pedido
        $proforma_query = "SELECT p.subtotal as valor_proforma, o.valor_total as valor_pedido, o.numero as numero_pedido 
                          FROM proforma_invoices p 
                          LEFT JOIN orders o ON p.order_id = o.id 
                          WHERE p.id = ?";
        $proforma_stmt = $conn->prepare($proforma_query);
        $proforma_stmt->bind_param("i", $proforma_id);
        $proforma_stmt->execute();
        $proforma_result = $proforma_stmt->get_result();
        
        if ($proforma_result->num_rows > 0) {
            $proforma_data = $proforma_result->fetch_assoc();
            $proforma_value = $proforma_data['valor_proforma'];
            $order_value = $proforma_data['valor_pedido'];
            $order_number = $proforma_data['numero_pedido'];
            
            // Se o pagamento é maior que o valor do pedido, criar crédito com o excedente
            $overpayment = max(0, $valor_pago - $order_value);
            
            if ($overpayment > 0) {
                $credit_query = "INSERT INTO customer_credits (customer_id, valor, descricao, usado_em_pagamento_id) VALUES (?, ?, ?, ?)";
                $credit_stmt = $conn->prepare($credit_query);
                $credit_desc = "Pagamento excedente via proforma - Pedido: $order_number, Valor pago: $" . number_format($valor_pago, 2) . ", Valor pedido: $" . number_format($order_value, 2) . ", Valor proforma: $" . number_format($proforma_value, 2);
                $credit_stmt->bind_param("idsi", $customer_id, $overpayment, $credit_desc, $payment_id);
                $credit_stmt->execute();
            }
        }
    }
    
    echo json_encode(['success' => true, 'payment_id' => $payment_id]);
} else {
    echo json_encode(['success' => false, 'error' => $stmt->error]);
}
?> 