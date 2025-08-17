<?php
require_once __DIR__ . '/../api-bridge/dbconfig.php';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8mb4", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "🔍 Verificando pedidos e seus itens:\n\n";
    
    $stmt = $pdo->query("
        SELECT 
            o.id, 
            CONCAT('PED-', YEAR(o.data_pedido), '-', LPAD(o.id, 4, '0')) as numero_pedido, 
            o.data_pedido, 
            o.status_pedido, 
            COUNT(oi.id) as total_itens 
        FROM orders o 
        LEFT JOIN order_items oi ON o.id = oi.order_id 
        GROUP BY o.id 
        ORDER BY o.id
    ");
    
    $pedidosComItens = 0;
    $pedidosSemItens = 0;
    
    while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        $status = $row['total_itens'] > 0 ? "✅ COM ITENS" : "❌ SEM ITENS";
        echo "Pedido: {$row['numero_pedido']} - Itens: {$row['total_itens']} - Status: {$row['status_pedido']} - {$status}\n";
        
        if ($row['total_itens'] > 0) {
            $pedidosComItens++;
        } else {
            $pedidosSemItens++;
        }
    }
    
    echo "\n📊 RESUMO:\n";
    echo "Total de pedidos: " . ($pedidosComItens + $pedidosSemItens) . "\n";
    echo "Pedidos COM itens: {$pedidosComItens}\n";
    echo "Pedidos SEM itens: {$pedidosSemItens}\n";
    
} catch(PDOException $e) {
    echo 'Erro: ' . $e->getMessage();
}
?>
