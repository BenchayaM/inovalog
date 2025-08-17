<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json');

echo json_encode([
    'success' => true,
    'message' => 'API funcionando',
    'data' => [
        [
            'order_id' => 1,
            'order_number' => 'PED-2025-0001',
            'cliente_nome' => 'Cliente Teste',
            'status_pedido' => 'aguardando_analise',
            'valor_pedido' => 100.00,
            'valor_proforma' => 100.00,
            'valor_pago' => 0,
            'valor_restante' => 100.00,
            'status' => 'pendente',
            'valor_credito' => 0
        ]
    ]
]);
?>
