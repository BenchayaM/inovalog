<?php
require_once __DIR__ . '/../api-bridge/dbconfig.php';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "=== CORRIGINDO IDIOMA DAS NOTIFICAÇÕES ===\n";
    
    // Buscar notificações que não estão no formato JSON
    $stmt = $pdo->prepare("SELECT id, type, message FROM notifications WHERE message NOT LIKE '%\"key\"%'");
    $stmt->execute();
    $notifications = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo "Notificações encontradas para corrigir: " . count($notifications) . "\n\n";
    
    foreach ($notifications as $notification) {
        $oldMessage = $notification['message'];
        $newMessage = '';
        
        // Converter mensagens antigas para o formato JSON
        if (strpos($oldMessage, 'proforma') !== false && strpos($oldMessage, 'disponível') !== false) {
            $newMessage = json_encode([
                'key' => 'proformaAvailableNotification',
                'params' => []
            ]);
        } elseif (strpos($oldMessage, 'pedido') !== false && strpos($oldMessage, 'analisado') !== false) {
            $newMessage = json_encode([
                'key' => 'orderAnalyzedNotification',
                'params' => []
            ]);
        } else {
            // Para outras mensagens, usar uma chave genérica
            $newMessage = json_encode([
                'key' => 'generalNotification',
                'params' => ['message' => $oldMessage]
            ]);
        }
        
        // Atualizar a notificação
        $updateStmt = $pdo->prepare("UPDATE notifications SET message = ? WHERE id = ?");
        $updateStmt->execute([$newMessage, $notification['id']]);
        
        echo "ID {$notification['id']}: Atualizado\n";
        echo "  Antes: {$oldMessage}\n";
        echo "  Depois: {$newMessage}\n";
        echo "---\n";
    }
    
    echo "✅ Correção concluída!\n";
    
} catch (Exception $e) {
    echo "Erro: " . $e->getMessage() . "\n";
}
?>

