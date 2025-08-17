<?php
/**
 * Script para remover a coluna fornecedor_id duplicada
 */

echo "🗑️ Removendo Coluna Fornecedor_ID Duplicada\n";
echo "==========================================\n\n";

try {
    $pdo = new PDO("mysql:host=localhost;dbname=inovalog_db", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "✅ Conectado ao banco de dados\n\n";
} catch (PDOException $e) {
    echo "❌ Erro de conexão: " . $e->getMessage() . "\n";
    exit;
}

// Verificar se a coluna fornecedor_id existe
echo "📋 Verificando colunas da tabela products:\n";
$stmt = $pdo->query("DESCRIBE products");
$columns = $stmt->fetchAll(PDO::FETCH_ASSOC);

$hasFornecedorId = false;
$hasSupplierId = false;

foreach ($columns as $column) {
    echo "  - " . $column['Field'] . " (" . $column['Type'] . ")\n";
    if ($column['Field'] === 'fornecedor_id') {
        $hasFornecedorId = true;
    }
    if ($column['Field'] === 'supplier_id') {
        $hasSupplierId = true;
    }
}

echo "\n📊 Status das colunas:\n";
echo "  - supplier_id existe: " . ($hasSupplierId ? "✅ Sim" : "❌ Não") . "\n";
echo "  - fornecedor_id existe: " . ($hasFornecedorId ? "✅ Sim" : "❌ Não") . "\n";

if (!$hasFornecedorId) {
    echo "\n❌ Coluna 'fornecedor_id' não existe!\n";
    exit;
}

if (!$hasSupplierId) {
    echo "\n⚠️ Coluna 'supplier_id' não existe! Não é seguro remover fornecedor_id.\n";
    exit;
}

// Verificar se há dados na coluna fornecedor_id
echo "\n📋 Verificando dados na coluna fornecedor_id:\n";
$stmt = $pdo->query("SELECT id, nome, fornecedor_id, supplier_id FROM products WHERE fornecedor_id IS NOT NULL");
$productsWithFornecedorId = $stmt->fetchAll(PDO::FETCH_ASSOC);

if (empty($productsWithFornecedorId)) {
    echo "  - Nenhum produto com fornecedor_id definido\n";
} else {
    foreach ($productsWithFornecedorId as $product) {
        echo "  - " . $product['nome'] . " (ID: " . $product['id'] . ") - fornecedor_id: " . $product['fornecedor_id'] . " | supplier_id: " . $product['supplier_id'] . "\n";
    }
}

echo "\n⚠️ ATENÇÃO: Esta ação irá remover a coluna 'fornecedor_id'!\n";
echo "Deseja continuar? (Digite 'SIM' para confirmar): ";
$handle = fopen("php://stdin", "r");
$confirmation = trim(fgets($handle));
fclose($handle);

if (strtoupper($confirmation) !== 'SIM') {
    echo "❌ Operação cancelada pelo usuário\n";
    exit;
}

// Remover a coluna fornecedor_id
echo "\n🗑️ Removendo coluna fornecedor_id...\n";
try {
    $stmt = $pdo->prepare("ALTER TABLE products DROP COLUMN fornecedor_id");
    $stmt->execute();
    
    echo "✅ Coluna 'fornecedor_id' removida com sucesso!\n";
} catch (PDOException $e) {
    echo "❌ Erro ao remover coluna: " . $e->getMessage() . "\n";
    echo "💡 Pode ser necessário remover a chave estrangeira primeiro.\n";
    
    // Tentar remover a chave estrangeira primeiro
    echo "\n🔧 Tentando remover chave estrangeira...\n";
    try {
        $stmt = $pdo->prepare("ALTER TABLE products DROP FOREIGN KEY products_ibfk_5");
        $stmt->execute();
        echo "✅ Chave estrangeira removida!\n";
        
        // Agora tentar remover a coluna novamente
        $stmt = $pdo->prepare("ALTER TABLE products DROP COLUMN fornecedor_id");
        $stmt->execute();
        echo "✅ Coluna 'fornecedor_id' removida com sucesso!\n";
    } catch (PDOException $e2) {
        echo "❌ Erro ao remover chave estrangeira: " . $e2->getMessage() . "\n";
    }
}

// Verificar se foi removida
echo "\n📋 Verificação pós-remoção:\n";
$stmt = $pdo->query("DESCRIBE products");
$columnsAfter = $stmt->fetchAll(PDO::FETCH_ASSOC);

$stillHasFornecedorId = false;
foreach ($columnsAfter as $column) {
    if ($column['Field'] === 'fornecedor_id') {
        $stillHasFornecedorId = true;
        break;
    }
}

if (!$stillHasFornecedorId) {
    echo "✅ Coluna 'fornecedor_id' foi removida com sucesso!\n";
} else {
    echo "❌ Coluna 'fornecedor_id' ainda existe\n";
}

echo "\n✅ Operação concluída!\n";
?> 