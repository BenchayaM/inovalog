<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json');

require_once 'dbconfig.php';

try {
    // Testar conexão
    $testQuery = "SELECT 1 as test";
    $stmt = $pdo->query($testQuery);
    $result = $stmt->fetch();
    
    // Verificar se há pedidos
    $ordersQuery = "SELECT COUNT(*) as total FROM orders";
    $ordersStmt = $pdo->query($ordersQuery);
    $totalOrders = $ordersStmt->fetchColumn();
    
    // Buscar alguns pedidos de exemplo
    $sampleQuery = "SELECT id, numero, customer_id, status_pedido FROM orders ORDER BY id DESC LIMIT 5";
    $sampleStmt = $pdo->query($sampleQuery);
    $sampleOrders = $sampleStmt->fetchAll();
    
    // Verificar se há clientes
    $customersQuery = "SELECT COUNT(*) as total FROM customers";
    $customersStmt = $pdo->query($customersQuery);
    $totalCustomers = $customersStmt->fetchColumn();
    
    echo json_encode([
        'success' => true,
        'message' => 'Conexão com banco OK',
        'data' => [
            'connection_test' => $result['test'],
            'total_orders' => $totalOrders,
            'total_customers' => $totalCustomers,
            'sample_orders' => $sampleOrders
        ]
    ]);
    
} catch (Exception $e) {
    echo json_encode([
        'success' => false,
        'error' => $e->getMessage(),
        'debug_info' => [
            'file' => $e->getFile(),
            'line' => $e->getLine()
        ]
    ]);
}
?> 