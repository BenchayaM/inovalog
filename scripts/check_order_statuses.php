<?php
require_once __DIR__ . '/../api-bridge/dbconfig.php';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "=== VERIFICAÇÃO DE STATUS DOS PEDIDOS ===\n\n";
    
    // Verificar status_pedido
    $stmt = $pdo->query('SELECT DISTINCT status_pedido FROM orders ORDER BY status_pedido');
    $statuses = $stmt->fetchAll(PDO::FETCH_COLUMN);
    echo "Status encontrados em status_pedido: " . implode(', ', $statuses) . "\n";
    
    // Verificar status (campo antigo)
    $stmt = $pdo->query('SELECT DISTINCT status FROM orders ORDER BY status');
    $oldStatuses = $stmt->fetchAll(PDO::FETCH_COLUMN);
    echo "Status encontrados em status (antigo): " . implode(', ', $oldStatuses) . "\n";
    
    // Total de pedidos
    $stmt = $pdo->query('SELECT COUNT(*) as total FROM orders');
    $total = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    echo "Total de pedidos: " . $total . "\n\n";
    
    // Mostrar alguns pedidos recentes
    echo "=== PEDIDOS RECENTES ===\n";
    $stmt = $pdo->query('SELECT id, numero, status_pedido, status, created_at FROM orders ORDER BY id DESC LIMIT 10');
    $orders = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($orders as $order) {
        echo "ID: {$order['id']} | Número: {$order['numero']} | Status_pedido: {$order['status_pedido']} | Status: {$order['status']} | Data: {$order['created_at']}\n";
    }
    
} catch(PDOException $e) {
    echo 'Erro: ' . $e->getMessage() . "\n";
}
?>
