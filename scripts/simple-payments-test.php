<?php
echo "🔍 Teste Simples - Dados de Pagamentos\n";
echo "=====================================\n\n";

try {
    $pdo = new PDO("mysql:host=localhost;dbname=inovalog_db", "root", "");
    echo "✅ Conectado ao banco\n\n";
    
    // Testar fornecedores
    echo "📋 Fornecedores:\n";
    $stmt = $pdo->query("SELECT id, nome_empresa FROM suppliers");
    $suppliers = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if (empty($suppliers)) {
        echo "❌ Nenhum fornecedor\n";
    } else {
        foreach ($suppliers as $s) {
            echo "✅ " . $s['nome_empresa'] . " (ID: " . $s['id'] . ")\n";
        }
    }
    
    // Testar produtos
    echo "\n📦 Produtos:\n";
    $stmt = $pdo->query("SELECT id, nome, supplier_id, preco_aquisicao, preco_base FROM products WHERE ativo = 1");
    $products = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if (empty($products)) {
        echo "❌ Nenhum produto\n";
    } else {
        foreach ($products as $p) {
            echo "✅ " . $p['nome'] . " - Supplier: " . ($p['supplier_id'] ?? 'NULL') . "\n";
        }
    }
    
} catch (Exception $e) {
    echo "❌ Erro: " . $e->getMessage() . "\n";
}

echo "\n✅ Fim do teste\n";
?> 