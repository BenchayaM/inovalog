<?php
require_once __DIR__ . '/../api-bridge/dbconfig.php';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "=== CRIANDO TABELA PAYMENT_CHAT_MESSAGES ===\n";
    
    // SQL para criar a tabela
    $sql = "
    CREATE TABLE IF NOT EXISTS payment_chat_messages (
      id INT AUTO_INCREMENT PRIMARY KEY,
      payment_id INT NOT NULL,
      sender_type ENUM('cliente', 'admin') NOT NULL,
      message TEXT NOT NULL,
      created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
      updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
      
      INDEX idx_payment_id (payment_id),
      INDEX idx_sender_type (sender_type),
      INDEX idx_created_at (created_at),
      
      FOREIGN KEY (payment_id) REFERENCES customer_payments(id) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ";
    
    $pdo->exec($sql);
    echo "✅ Tabela payment_chat_messages criada com sucesso!\n";
    
    // Verificar se foi criada
    $stmt = $pdo->query("SHOW TABLES LIKE 'payment_chat_messages'");
    if ($stmt->rowCount() > 0) {
        echo "✅ Tabela confirmada no banco de dados\n";
    } else {
        echo "❌ Erro: Tabela não foi criada\n";
    }
    
} catch (PDOException $e) {
    echo "❌ Erro: " . $e->getMessage() . "\n";
}
?>
