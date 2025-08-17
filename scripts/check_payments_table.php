<?php
require_once __DIR__ . '/../api-bridge/dbconfig.php';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8mb4", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "=== VERIFICANDO TABELA PAYMENTS ===\n";
    
    // Verificar se a tabela payments existe
    $stmt = $pdo->query("SHOW TABLES LIKE 'payments'");
    $tableExists = $stmt->rowCount() > 0;
    
    if ($tableExists) {
        echo "✅ Tabela payments existe\n";
        
        // Mostrar estrutura da tabela payments
        $stmt = $pdo->query("DESCRIBE payments");
        $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo "📋 Estrutura da tabela payments:\n";
        foreach ($columns as $column) {
            echo "  - {$column['Field']}: {$column['Type']}";
            if ($column['Key'] === 'PRI') {
                echo " (PRIMARY KEY)";
            }
            echo "\n";
        }
        
        // Verificar se há dados
        $stmt = $pdo->query("SELECT COUNT(*) as total FROM payments");
        $count = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
        echo "💰 Total de pagamentos: $count\n";
        
    } else {
        echo "❌ Tabela payments NÃO existe\n";
        
        // Verificar outras tabelas que podem conter pagamentos
        $stmt = $pdo->query("SHOW TABLES LIKE '%payment%'");
        $paymentTables = $stmt->fetchAll(PDO::FETCH_COLUMN);
        
        if (count($paymentTables) > 0) {
            echo "📋 Tabelas relacionadas a pagamentos encontradas:\n";
            foreach ($paymentTables as $table) {
                echo "  - $table\n";
            }
        }
    }
    
} catch (PDOException $e) {
    echo "❌ Erro: " . $e->getMessage() . "\n";
}
?>
