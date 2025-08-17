<?php
try {
    $pdo = new PDO('mysql:host=localhost;dbname=inovalog', 'root', '');
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Verificar pedido ID 28
    $stmt = $pdo->query('SELECT id, numero, status_pedido, status_finalizado, created_at FROM orders WHERE id = 28');
    $order = $stmt->fetch(PDO::FETCH_ASSOC);
    
    if ($order) {
        echo "=== PEDIDO ID 28 ===\n";
        echo "ID: " . $order['id'] . "\n";
        echo "Número: " . $order['numero'] . "\n";
        echo "Status: " . $order['status_pedido'] . "\n";
        echo "Status Finalizado: " . $order['status_finalizado'] . "\n";
        echo "Criado em: " . $order['created_at'] . "\n";
        
        // Verificar se o status está no mapeamento
        $statusMapping = [
            "aguardando_analise" => 0,
            "aguardando_proforma" => 1,
            "proforma_disponivel" => 3,
            "producao" => 3.7,
            "Producao" => 3.7,
            "carregamento" => 4.2,
            "transporte" => 5.2,
            "finalizado" => 7
        ];
        
        $status = $order['status_pedido'];
        $mappedValue = $statusMapping[$status] ?? 'NÃO ENCONTRADO';
        
        echo "\n=== ANÁLISE DA BARRA DE PROGRESSO ===\n";
        echo "Status no banco: '$status'\n";
        echo "Tipo do status: " . gettype($status) . "\n";
        echo "Valor mapeado: $mappedValue\n";
        
        if ($mappedValue !== 'NÃO ENCONTRADO') {
            $progress = ($mappedValue / 7) * 100;
            echo "Progresso calculado: " . number_format($progress, 1) . "%\n";
        } else {
            echo "ERRO: Status não encontrado no mapeamento!\n";
        }
        
    } else {
        echo "Pedido ID 28 não encontrado\n";
    }
    
    // Verificar outros pedidos para comparação
    echo "\n=== OUTROS PEDIDOS PARA COMPARAÇÃO ===\n";
    $stmt = $pdo->query('SELECT id, numero, status_pedido FROM orders ORDER BY id DESC LIMIT 5');
    while ($row = $stmt->fetch(PDO::FETCH_ASSOC)) {
        echo "ID: " . $row['id'] . " | Número: " . $row['numero'] . " | Status: " . $row['status_pedido'] . "\n";
    }
    
} catch (Exception $e) {
    echo 'Erro: ' . $e->getMessage() . "\n";
}
?>
