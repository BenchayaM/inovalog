<?php
require_once __DIR__ . '/../api-bridge/dbconfig.php';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "=== VERIFICANDO TABELA PAYMENT_CHAT_MESSAGES ===\n";
    
    // Verificar se a tabela existe
    $stmt = $pdo->query("SHOW TABLES LIKE 'payment_chat_messages'");
    $tableExists = $stmt->rowCount() > 0;
    
    echo "Tabela payment_chat_messages existe: " . ($tableExists ? "SIM" : "NÃO") . "\n";
    
    if ($tableExists) {
        // Verificar estrutura da tabela
        $stmt = $pdo->query("DESCRIBE payment_chat_messages");
        $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo "\nEstrutura da tabela:\n";
        foreach ($columns as $column) {
            echo "- {$column['Field']}: {$column['Type']} " . ($column['Null'] === 'NO' ? 'NOT NULL' : 'NULL') . "\n";
        }
        
        // Verificar se há mensagens
        $stmt = $pdo->query("SELECT COUNT(*) as total FROM payment_chat_messages");
        $count = $stmt->fetch(PDO::FETCH_ASSOC);
        echo "\nTotal de mensagens: {$count['total']}\n";
    }
    
} catch (PDOException $e) {
    echo "Erro: " . $e->getMessage() . "\n";
}
?>
