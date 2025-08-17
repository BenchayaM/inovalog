<?php
header('Content-Type: text/html; charset=utf-8');
require_once '../api-bridge/dbconfig.php';

echo "<h1>🧹 LIMPEZA NOVAMENTE DO BANCO DE DADOS</h1>";
echo "<p style='color: red; font-weight: bold;'>⚠️ ATENÇÃO: Esta operação irá APAGAR TODOS os dados novamente!</p>";

// Verificar se é uma confirmação
if (!isset($_GET['confirm']) || $_GET['confirm'] !== 'true') {
    echo "<h2>❌ Confirmação Necessária</h2>";
    echo "<p>Para executar a limpeza novamente, acesse:</p>";
    echo "<p><a href='?confirm=true' style='color: red; font-weight: bold;'>🔴 CLIQUE AQUI PARA CONFIRMAR A LIMPEZA NOVAMENTE</a></p>";
    echo "<p>⚠️ Esta ação é IRREVERSÍVEL!</p>";
    exit;
}

try {
    echo "<h2>🔄 Iniciando limpeza novamente...</h2>";
    
    // 1. Verificar dados existentes
    echo "<h3>1. Verificando dados existentes</h3>";
    
    $tables = [
        'customer_credits' => 'Créditos de Clientes',
        'customer_payments' => 'Pagamentos de Clientes', 
        'proforma_services' => 'Serviços de Proforma',
        'proforma_items' => 'Itens de Proforma',
        'proforma_invoices' => 'Proformas',
        'order_services' => 'Serviços de Pedido',
        'order_items' => 'Itens de Pedido',
        'orders' => 'Pedidos'
    ];
    
    $counts = [];
    foreach ($tables as $table => $description) {
        $stmt = $pdo->prepare("SELECT COUNT(*) as count FROM $table");
        $stmt->execute();
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        $counts[$table] = $result['count'];
        echo "<p>📊 $description: <strong>{$result['count']}</strong> registros</p>";
    }
    
    // 2. Executar limpeza
    echo "<h3>2. Executando limpeza</h3>";
    
    $pdo->beginTransaction();
    
    try {
        // Ordem de exclusão (respeitando foreign keys)
        $deleteOrder = [
            'customer_credits',
            'customer_payments', 
            'proforma_services',
            'proforma_items',
            'proforma_invoices',
            'order_services',
            'order_items',
            'orders'
        ];
        
        foreach ($deleteOrder as $table) {
            echo "<p>🗑️ Limpando $table...</p>";
            
            $stmt = $pdo->prepare("DELETE FROM $table");
            $stmt->execute();
            $deletedRows = $stmt->rowCount();
            
            echo "<p style='color: green;'>✅ $table: <strong>$deletedRows</strong> registros removidos</p>";
        }
        
        // 3. Resetar auto-increment
        echo "<h3>3. Resetando contadores</h3>";
        
        $resetOrder = [
            'customer_credits',
            'customer_payments',
            'proforma_services', 
            'proforma_items',
            'proforma_invoices',
            'order_services',
            'order_items',
            'orders'
        ];
        
        foreach ($resetOrder as $table) {
            $stmt = $pdo->prepare("ALTER TABLE $table AUTO_INCREMENT = 1");
            $stmt->execute();
            echo "<p>🔄 Resetado auto-increment de $table</p>";
        }
        
        $pdo->commit();
        
        echo "<h2>✅ LIMPEZA CONCLUÍDA NOVAMENTE!</h2>";
        echo "<p>🎉 Todos os dados foram removidos novamente:</p>";
        echo "<ul>";
        foreach ($counts as $table => $count) {
            echo "<li>🗑️ <strong>$table</strong>: $count registros removidos</li>";
        }
        echo "</ul>";
        
        echo "<h3>📋 Resumo da limpeza:</h3>";
        echo "<ul>";
        echo "<li>✅ Pedidos: Removidos</li>";
        echo "<li>✅ Proformas: Removidas</li>";
        echo "<li>✅ Pagamentos: Removidos</li>";
        echo "<li>✅ Créditos: Removidos</li>";
        echo "<li>✅ Itens e Serviços: Removidos</li>";
        echo "<li>✅ Contadores: Resetados</li>";
        echo "</ul>";
        
        echo "<h3>🚀 Próximos passos:</h3>";
        echo "<ol>";
        echo "<li>✅ Banco limpo novamente</li>";
        echo "<li>✅ Lógica corrigida implementada</li>";
        echo "<li>✅ Pode criar novos pedidos e testar</li>";
        echo "<li>✅ Agora o valor pago será o que o usuário informar</li>";
        echo "<li>✅ Crédito será calculado corretamente</li>";
        echo "</ol>";
        
        echo "<p style='color: green; font-weight: bold;'>🎯 Banco de dados limpo novamente! Pode testar a nova lógica.</p>";
        
    } catch (Exception $e) {
        $pdo->rollBack();
        echo "<p style='color: red;'>❌ Erro durante a limpeza: " . $e->getMessage() . "</p>";
        echo "<p>Rollback executado. Nenhuma alteração foi aplicada.</p>";
    }
    
} catch (PDOException $e) {
    echo "<p style='color: red;'>❌ Erro de banco de dados: " . $e->getMessage() . "</p>";
} catch (Exception $e) {
    echo "<p style='color: red;'>❌ Erro: " . $e->getMessage() . "</p>";
}
?> 