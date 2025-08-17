<?php
require_once '../api-bridge/dbconfig.php';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "=== TESTE TABELA PAYMENT_CHAT_MESSAGES ===\n";
    
    // Verificar se a tabela existe
    $stmt = $pdo->query("SHOW TABLES LIKE 'payment_chat_messages'");
    $tableExists = $stmt->rowCount() > 0;
    
    if ($tableExists) {
        echo "✅ Tabela payment_chat_messages existe\n";
        
        // Verificar estrutura da tabela
        $stmt = $pdo->query("DESCRIBE payment_chat_messages");
        $columns = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        echo "📋 Estrutura da tabela:\n";
        foreach ($columns as $column) {
            echo "  - {$column['Field']}: {$column['Type']}\n";
        }
        
        // Verificar se há pagamentos para testar
        $stmt = $pdo->query("SELECT id, order_id, valor_pago FROM payments LIMIT 5");
        $payments = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        if (count($payments) > 0) {
            echo "\n💰 Pagamentos disponíveis para teste:\n";
            foreach ($payments as $payment) {
                echo "  - ID: {$payment['id']}, Order: {$payment['order_id']}, Valor: {$payment['valor_pago']}\n";
            }
            
            // Testar inserção de mensagem
            $testPaymentId = $payments[0]['id'];
            echo "\n🧪 Testando inserção de mensagem para payment_id: $testPaymentId\n";
            
            $stmt = $pdo->prepare("INSERT INTO payment_chat_messages (payment_id, sender_type, message) VALUES (?, ?, ?)");
            $result = $stmt->execute([$testPaymentId, 'admin', 'Mensagem de teste do script PHP']);
            
            if ($result) {
                echo "✅ Mensagem inserida com sucesso\n";
                
                // Verificar mensagens
                $stmt = $pdo->prepare("SELECT * FROM payment_chat_messages WHERE payment_id = ? ORDER BY created_at DESC LIMIT 5");
                $stmt->execute([$testPaymentId]);
                $messages = $stmt->fetchAll(PDO::FETCH_ASSOC);
                
                echo "📨 Mensagens no chat:\n";
                foreach ($messages as $msg) {
                    echo "  - {$msg['sender_type']}: {$msg['message']} ({$msg['created_at']})\n";
                }
            } else {
                echo "❌ Erro ao inserir mensagem\n";
            }
        } else {
            echo "❌ Nenhum pagamento encontrado para teste\n";
        }
        
    } else {
        echo "❌ Tabela payment_chat_messages NÃO existe\n";
        echo "Execute: mysql -u root -p inovalog_db < database/18_payment_chat_messages.sql\n";
    }
    
} catch (PDOException $e) {
    echo "❌ Erro de conexão: " . $e->getMessage() . "\n";
}
?>
