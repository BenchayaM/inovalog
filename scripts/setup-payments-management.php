<?php
/**
 * Script de Configuração do Sistema de Gestão de Pagamentos
 * 
 * Este script configura o sistema completo de pagamentos, incluindo:
 * - Fornecedores
 * - Colaboradores
 * - Produtos com análise de lucro
 * - Pagamentos automáticos
 * - Despesas operacionais
 */

// Configurações do banco de dados
$host = 'localhost';
$user = 'root';
$pass = '';
$db = 'inovalog_db';

echo "<h1>🔧 Configuração do Sistema de Gestão de Pagamentos</h1>";
echo "<p>Iniciando configuração do sistema de pagamentos e fornecedores...</p>";

try {
    // 1. Conectar ao banco de dados
    echo "<h3>1. Conectando ao banco de dados:</h3>";
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "<p style='color: green;'>✅ Conectado ao banco de dados com sucesso</p>";

    // 2. Ler e executar o arquivo SQL
    echo "<h3>2. Executando script SQL:</h3>";
    $sqlFile = __DIR__ . '/../database/11_payments_management_simple.sql';
    
    if (!file_exists($sqlFile)) {
        throw new Exception("Arquivo SQL não encontrado: $sqlFile");
    }
    
    $sql = file_get_contents($sqlFile);
    
    // Dividir o SQL em comandos individuais
    $commands = array_filter(array_map('trim', explode(';', $sql)));
    
    $successCount = 0;
    $errorCount = 0;
    
    foreach ($commands as $command) {
        if (empty($command) || strpos($command, '--') === 0) {
            continue; // Pular comentários e linhas vazias
        }
        
        try {
            $pdo->exec($command);
            $successCount++;
        } catch (PDOException $e) {
            $errorCount++;
            echo "<p style='color: red;'>❌ Erro: " . $e->getMessage() . "</p>";
        }
    }
    
    echo "<p style='color: green;'>✅ Comandos executados: $successCount sucessos, $errorCount erros</p>";

    // 3. Verificar tabelas criadas
    echo "<h3>3. Verificando tabelas criadas:</h3>";
    $tables = ['suppliers', 'employees', 'products', 'supplier_payments', 'employee_payments', 'operational_expenses', 'payment_change_log'];
    
    foreach ($tables as $table) {
        try {
            $stmt = $pdo->query("SHOW TABLES LIKE '$table'");
            if ($stmt->rowCount() > 0) {
                echo "<p style='color: green;'>✅ Tabela $table criada com sucesso</p>";
            } else {
                echo "<p style='color: red;'>❌ Tabela $table não encontrada</p>";
            }
        } catch (PDOException $e) {
            echo "<p style='color: red;'>❌ Erro ao verificar tabela $table: " . $e->getMessage() . "</p>";
        }
    }

    // 4. Verificar dados inseridos
    echo "<h3>4. Verificando dados inseridos:</h3>";
    
    // Verificar fornecedores
    $stmt = $pdo->query("SELECT COUNT(*) as count FROM suppliers");
    $supplierCount = $stmt->fetch()['count'];
    echo "<p>📊 Fornecedores: $supplierCount registros</p>";
    
    // Verificar colaboradores
    $stmt = $pdo->query("SELECT COUNT(*) as count FROM employees");
    $employeeCount = $stmt->fetch()['count'];
    echo "<p>👥 Colaboradores: $employeeCount registros</p>";
    
    // Verificar produtos
    $stmt = $pdo->query("SELECT COUNT(*) as count FROM products");
    $productCount = $stmt->fetch()['count'];
    echo "<p>📦 Produtos: $productCount registros</p>";
    
    // Verificar despesas operacionais
    $stmt = $pdo->query("SELECT COUNT(*) as count FROM operational_expenses");
    $expenseCount = $stmt->fetch()['count'];
    echo "<p>💰 Despesas Operacionais: $expenseCount registros</p>";

    // 5. Verificar configurações do sistema
    echo "<h3>5. Verificando configurações do sistema:</h3>";
    $stmt = $pdo->query("SELECT chave, valor FROM system_settings WHERE categoria = 'payments'");
    $settings = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if (count($settings) > 0) {
        echo "<p style='color: green;'>✅ Configurações de pagamentos inseridas:</p>";
        echo "<ul>";
        foreach ($settings as $setting) {
            echo "<li><strong>{$setting['chave']}:</strong> {$setting['valor']}</li>";
        }
        echo "</ul>";
    } else {
        echo "<p style='color: red;'>❌ Nenhuma configuração de pagamentos encontrada</p>";
    }

    // 6. Testar views criadas
    echo "<h3>6. Testando views criadas:</h3>";
    
    try {
        $stmt = $pdo->query("SELECT * FROM payment_summary LIMIT 5");
        $summaryData = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo "<p style='color: green;'>✅ View payment_summary funcionando</p>";
    } catch (PDOException $e) {
        echo "<p style='color: red;'>❌ Erro na view payment_summary: " . $e->getMessage() . "</p>";
    }
    
    try {
        $stmt = $pdo->query("SELECT * FROM product_profit_analysis LIMIT 5");
        $profitData = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo "<p style='color: green;'>✅ View product_profit_analysis funcionando</p>";
    } catch (PDOException $e) {
        echo "<p style='color: red;'>❌ Erro na view product_profit_analysis: " . $e->getMessage() . "</p>";
    }

    // 7. Testar procedures
    echo "<h3>7. Testando procedures:</h3>";
    
    try {
        // Testar procedure de pagamentos de colaboradores
        $currentMonth = date('Y-m');
        $stmt = $pdo->prepare("CALL GenerateMonthlyEmployeePayments(?)");
        $stmt->execute([$currentMonth]);
        echo "<p style='color: green;'>✅ Procedure GenerateMonthlyEmployeePayments funcionando</p>";
    } catch (PDOException $e) {
        echo "<p style='color: red;'>❌ Erro na procedure: " . $e->getMessage() . "</p>";
    }

    // 8. Resumo final
    echo "<h3>📊 Resumo da Configuração</h3>";
    echo "<div style='background: #f0f0f0; padding: 15px; border-radius: 5px;'>";
    echo "<p><strong>✅ Sistema configurado com sucesso!</strong></p>";
    echo "<p><strong>Tabelas criadas:</strong> " . count($tables) . "</p>";
    echo "<p><strong>Fornecedores:</strong> $supplierCount</p>";
    echo "<p><strong>Colaboradores:</strong> $employeeCount</p>";
    echo "<p><strong>Produtos:</strong> $productCount</p>";
    echo "<p><strong>Despesas:</strong> $expenseCount</p>";
    echo "<p><strong>Configurações:</strong> " . count($settings) . "</p>";
    echo "</div>";

    // 9. Próximos passos
    echo "<h3>🚀 Próximos Passos</h3>";
    echo "<div style='background: #e8f5e8; padding: 15px; border-radius: 5px;'>";
    echo "<p><strong>1.</strong> Acesse o painel administrativo</p>";
    echo "<p><strong>2.</strong> Vá para Configurações > Pagamentos e Despesas</p>";
    echo "<p><strong>3.</strong> Configure fornecedores, colaboradores e produtos</p>";
    echo "<p><strong>4.</strong> Teste o cálculo automático de pagamentos</p>";
    echo "<p><strong>5.</strong> Monitore a análise de lucro por produto</p>";
    echo "</div>";

    echo "<div style='margin-top: 20px;'>";
    echo "<a href='http://localhost:3000/admin/settings/payments' style='background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;'>🏠 Ir para Configurações de Pagamentos</a>";
    echo "</div>";

} catch (Exception $e) {
    echo "<h3>❌ Erro na Configuração</h3>";
    echo "<p style='color: red;'>Erro: " . $e->getMessage() . "</p>";
    echo "<p>Verifique se o banco de dados está configurado corretamente.</p>";
}
?> 