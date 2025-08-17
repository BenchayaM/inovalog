<?php
require_once __DIR__ . '/../api-bridge/dbconfig.php';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8mb4", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "=== CRIANDO TABELA PAYMENT_CHAT_MESSAGES ===\n";
    
    // SQL para criar a tabela
    $sql = "
    -- Tabela para mensagens do chat de pagamentos
    CREATE TABLE IF NOT EXISTS payment_chat_messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      payment_id INT NOT NULL,
      sender_type ENUM('cliente', 'admin') NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      
      -- Índices para melhor performance
      INDEX idx_payment_id (payment_id),
      INDEX idx_sender_type (sender_type),
      INDEX idx_created_at (created_at),
      
      -- Chave estrangeira para payments
      FOREIGN KEY (payment_id) REFERENCES payments(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    
    -- Comentários da tabela
    ALTER TABLE payment_chat_messages COMMENT = 'Mensagens do chat específico para pagamentos';
    ";
    
    // Executar o SQL
    $pdo->exec($sql);
    
    echo "✅ Tabela payment_chat_messages criada com sucesso!\n";
    
    // Verificar se foi criada
    $stmt = $pdo->query("SHOW TABLES LIKE 'payment_chat_messages'");
    $tableExists = $stmt->rowCount() > 0;
    
    if ($tableExists) {
        echo "✅ Confirmação: Tabela existe no banco de dados\n";
        
        // Mostrar estrutura da tabela
        $stmt = $pdo->query("DESCRIBE payment_chat_messages");
        $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo "📋 Estrutura da tabela:\n";
        foreach ($columns as $column) {
            echo "  - {$column['Field']}: {$column['Type']}\n";
        }
    } else {
        echo "❌ Erro: Tabela não foi criada\n";
    }
    
} catch (PDOException $e) {
    echo "❌ Erro: " . $e->getMessage() . "\n";
}
?>
