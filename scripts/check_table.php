<?php
require_once __DIR__ . '/../api-bridge/dbconfig.php';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "=== VERIFICANDO TABELA PAYMENT_CHAT_MESSAGES ===\n";
    
    // Verificar se a tabela existe
    $stmt = $pdo->query("SHOW TABLES LIKE 'payment_chat_messages'");
    $tableExists = $stmt->rowCount() > 0;
    
    if ($tableExists) {
        echo "✅ Tabela payment_chat_messages existe\n";
        
        // Contar mensagens
        $stmt = $pdo->query("SELECT COUNT(*) as total FROM payment_chat_messages");
        $count = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
        echo "📨 Total de mensagens: $count\n";
        
        // Verificar pagamentos
        $stmt = $pdo->query("SELECT COUNT(*) as total FROM payments");
        $paymentsCount = $stmt->fetch(PDO::FETCH_ASSOC)['total'];
        echo "💰 Total de pagamentos: $paymentsCount\n";
        
        if ($paymentsCount > 0) {
            // Mostrar alguns pagamentos
            $stmt = $pdo->query("SELECT id, order_id, valor_pago FROM payments LIMIT 3");
            $payments = $stmt->fetchAll(PDO::FETCH_ASSOC);
            echo "\n📋 Pagamentos disponíveis:\n";
            foreach ($payments as $payment) {
                echo "  - ID: {$payment['id']}, Order: {$payment['order_id']}, Valor: {$payment['valor_pago']}\n";
            }
        }
        
    } else {
        echo "❌ Tabela payment_chat_messages NÃO existe\n";
        echo "Execute o comando SQL para criar a tabela\n";
    }
    
} catch (PDOException $e) {
    echo "❌ Erro: " . $e->getMessage() . "\n";
}
?>
