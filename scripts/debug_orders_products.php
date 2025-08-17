<?php
require_once __DIR__ . '/../api-bridge/dbconfig.php';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "=== DEBUG PEDIDOS E PRODUTOS ===\n\n";
    
    // Verificar total de pedidos
    $stmt = $pdo->query('SELECT COUNT(*) as total FROM orders');
    $totalOrders = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    echo "Total de pedidos: " . $totalOrders . "\n";
    
    // Verificar pedidos com produtos
    $stmt = $pdo->query('SELECT COUNT(DISTINCT o.id) as total FROM orders o INNER JOIN order_items oi ON o.id = oi.order_id');
    $ordersWithProducts = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    echo "Pedidos com produtos: " . $ordersWithProducts . "\n";
    
    // Verificar pedidos sem produtos
    $stmt = $pdo->query('SELECT COUNT(*) as total FROM orders o LEFT JOIN order_items oi ON o.id = oi.order_id WHERE oi.id IS NULL');
    $ordersWithoutProducts = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    echo "Pedidos sem produtos: " . $ordersWithoutProducts . "\n\n";
    
    // Verificar pedidos com produtos que têm fornecedores
    $stmt = $pdo->query('SELECT COUNT(DISTINCT o.id) as total FROM orders o INNER JOIN order_items oi ON o.id = oi.order_id INNER JOIN products p ON oi.product_id = p.id INNER JOIN suppliers s ON p.supplier_id = s.id');
    $ordersWithSuppliers = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    echo "Pedidos com produtos que têm fornecedores: " . $ordersWithSuppliers . "\n\n";
    
    // Mostrar pedidos recentes
    echo "=== PEDIDOS RECENTES ===\n";
    $stmt = $pdo->query('SELECT o.id, o.numero, o.status_pedido, COUNT(oi.id) as total_items FROM orders o LEFT JOIN order_items oi ON o.id = oi.order_id GROUP BY o.id ORDER BY o.id DESC LIMIT 10');
    $orders = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($orders as $order) {
        echo "ID: {$order['id']} | Número: {$order['numero']} | Status: {$order['status_pedido']} | Itens: {$order['total_items']}\n";
    }
    
    // Verificar produtos sem fornecedores
    echo "\n=== PRODUTOS SEM FORNECEDORES ===\n";
    $stmt = $pdo->query('SELECT COUNT(*) as total FROM products WHERE supplier_id IS NULL');
    $productsWithoutSuppliers = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    echo "Produtos sem fornecedores: " . $productsWithoutSuppliers . "\n";
    
    // Verificar fornecedores
    echo "\n=== FORNECEDORES ===\n";
    $stmt = $pdo->query('SELECT COUNT(*) as total FROM suppliers WHERE ativo = 1');
    $activeSuppliers = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    echo "Fornecedores ativos: " . $activeSuppliers . "\n";
    
    $stmt = $pdo->query('SELECT COUNT(*) as total FROM suppliers');
    $totalSuppliers = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
    echo "Total de fornecedores: " . $totalSuppliers . "\n";
    
} catch(PDOException $e) {
    echo 'Erro: ' . $e->getMessage() . "\n";
}
?>
