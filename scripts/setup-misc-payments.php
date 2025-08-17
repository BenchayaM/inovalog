<?php
require_once 'dbconfig.php';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "🔗 Conectado ao banco de dados: $dbname\n";
    
    // Ler o arquivo SQL
    $sqlFile = '../database/14_misc_payments.sql';
    if (!file_exists($sqlFile)) {
        throw new Exception("Arquivo SQL não encontrado: $sqlFile");
    }
    
    $sql = file_get_contents($sqlFile);
    echo "📄 Arquivo SQL carregado: $sqlFile\n";
    
    // Executar as queries
    $queries = explode(';', $sql);
    
    foreach ($queries as $query) {
        $query = trim($query);
        if (!empty($query)) {
            $pdo->exec($query);
            echo "✅ Query executada com sucesso\n";
        }
    }
    
    echo "\n🎉 Tabela misc_payments criada com sucesso!\n";
    echo "📊 Estrutura da tabela:\n";
    
    $stmt = $pdo->query("DESCRIBE misc_payments");
    $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($columns as $column) {
        echo "  - {$column['Field']}: {$column['Type']}\n";
    }
    
} catch (Exception $e) {
    echo "❌ Erro: " . $e->getMessage() . "\n";
}
?> 