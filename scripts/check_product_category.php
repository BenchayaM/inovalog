<?php
require_once __DIR__ . '/../api-bridge/dbconfig.php';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8mb4", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "🔍 Verificando produto MOTOR LAPIDADORA:\n\n";
    
    $stmt = $pdo->query("
        SELECT 
            p.id,
            p.nome,
            p.preco_base,
            p.categoria_id,
            c.nome as categoria_nome,
            c.codigo as categoria_codigo
        FROM products p
        LEFT JOIN product_categories c ON p.categoria_id = c.id
        WHERE p.nome LIKE '%MOTOR LAPIDADORA%'
    ");
    
    while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        echo "Produto: {$row['nome']}\n";
        echo "Preço Base: {$row['preco_base']}\n";
        echo "Categoria ID: {$row['categoria_id']}\n";
        echo "Categoria Nome: {$row['categoria_nome']}\n";
        echo "Categoria Código: {$row['categoria_codigo']}\n";
        echo "---\n";
    }
    
    echo "\n🔍 Verificando regras de desconto para cliente 17:\n\n";
    
    $stmt = $pdo->query("
        SELECT 
            customer_id,
            categoria,
            tipo,
            percentual,
            ativo
        FROM customer_discount_rules 
        WHERE customer_id = 17 AND ativo = 1
    ");
    
    while($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        echo "Cliente ID: {$row['customer_id']}\n";
        echo "Categoria: {$row['categoria']}\n";
        echo "Tipo: {$row['tipo']}\n";
        echo "Percentual: {$row['percentual']}%\n";
        echo "Ativo: {$row['ativo']}\n";
        echo "---\n";
    }
    
} catch(PDOException $e) {
    echo 'Erro: ' . $e->getMessage();
}
?>
