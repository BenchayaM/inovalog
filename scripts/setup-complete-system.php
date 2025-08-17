<?php
/**
 * Script completo para configurar todo o sistema Inova-Log
 * Inclui criação do banco de dados, tabelas base e sistema DRE
 */

// Configurações do banco de dados
$host = 'localhost';
$username = 'root';
$password = '';

echo "<!DOCTYPE html>";
echo "<html lang='pt-BR'>";
echo "<head>";
echo "<meta charset='UTF-8'>";
echo "<meta name='viewport' content='width=device-width, initial-scale=1.0'>";
echo "<title>Configuração Completa - Sistema Inova-Log</title>";
echo "<style>";
echo "body { font-family: Arial, sans-serif; margin: 20px; background-color: #f5f5f5; }";
echo ".container { max-width: 800px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }";
echo ".step { margin: 20px 0; padding: 15px; border-left: 4px solid #007bff; background: #f8f9fa; }";
echo ".success { border-left-color: #28a745; background: #d4edda; }";
echo ".error { border-left-color: #dc3545; background: #f8d7da; }";
echo ".warning { border-left-color: #ffc107; background: #fff3cd; }";
echo ".btn { display: inline-block; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin: 5px; }";
echo ".btn-primary { background: #007bff; color: white; }";
echo ".btn-success { background: #28a745; color: white; }";
echo ".btn-warning { background: #ffc107; color: black; }";
echo ".btn-danger { background: #dc3545; color: white; }";
echo "</style>";
echo "</head>";
echo "<body>";

echo "<div class='container'>";
echo "<h1>🚀 Configuração Completa - Sistema Inova-Log</h1>";
echo "<p>Este script irá configurar todo o sistema, incluindo banco de dados, tabelas base e sistema DRE.</p>";

$step = 1;
$errors = [];

try {
    // PASSO 1: Conectar ao MySQL
    echo "<div class='step'>";
    echo "<h3>Passo $step: Conectando ao MySQL</h3>";
    
    $pdo = new PDO("mysql:host=$host;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "<p style='color: green;'>✅ Conectado ao MySQL com sucesso</p>";
    echo "</div>";
    $step++;

    // PASSO 2: Criar banco de dados
    echo "<div class='step'>";
    echo "<h3>Passo $step: Criando banco de dados 'inovalog_db'</h3>";
    
    $stmt = $pdo->query("SHOW DATABASES LIKE 'inovalog_db'");
    $databaseExists = $stmt->rowCount() > 0;
    
    if ($databaseExists) {
        echo "<p style='color: green;'>✅ Banco de dados 'inovalog_db' já existe</p>";
    } else {
        $pdo->exec("CREATE DATABASE inovalog_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
        echo "<p style='color: green;'>✅ Banco de dados 'inovalog_db' criado com sucesso</p>";
    }
    
    echo "</div>";
    $step++;

    // PASSO 3: Conectar ao banco específico
    echo "<div class='step'>";
    echo "<h3>Passo $step: Conectando ao banco 'inovalog_db'</h3>";
    
    $pdo = new PDO("mysql:host=$host;dbname=inovalog_db;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "<p style='color: green;'>✅ Conectado ao banco 'inovalog'</p>";
    echo "</div>";
    $step++;

    // PASSO 4: Verificar tabelas base
    echo "<div class='step'>";
    echo "<h3>Passo $step: Verificando tabelas base</h3>";
    
    $baseTables = ['users', 'system_settings', 'customers', 'orders'];
    $existingTables = [];
    $missingTables = [];
    
    foreach ($baseTables as $table) {
        $stmt = $pdo->query("SHOW TABLES LIKE '$table'");
        if ($stmt->rowCount() > 0) {
            $existingTables[] = $table;
        } else {
            $missingTables[] = $table;
        }
    }
    
    if (!empty($existingTables)) {
        echo "<p style='color: green;'>✅ Tabelas base existentes: " . implode(', ', $existingTables) . "</p>";
    }
    
    if (!empty($missingTables)) {
        echo "<p style='color: orange;'>⚠️ Tabelas base ausentes: " . implode(', ', $missingTables) . "</p>";
        echo "<p>💡 <strong>Dica:</strong> Execute o script de configuração inicial para criar as tabelas base</p>";
        echo "<a href='../executar-sql-web.php' class='btn btn-warning'>🏗️ Configurar Tabelas Base</a>";
    }
    
    echo "</div>";
    $step++;

    // PASSO 5: Configurar sistema DRE
    echo "<div class='step'>";
    echo "<h3>Passo $step: Configurando sistema DRE</h3>";
    
    $sqlFile = '../database/09_dre_system_simple.sql';
    
    if (!file_exists($sqlFile)) {
        echo "<p style='color: red;'>❌ Arquivo SQL do DRE não encontrado: $sqlFile</p>";
        $errors[] = "Arquivo SQL do DRE não encontrado";
    } else {
        $sql = file_get_contents($sqlFile);
        $commands = explode(';', $sql);
        
        $successCount = 0;
        $errorCount = 0;
        
        foreach ($commands as $command) {
            $command = trim($command);
            
            if (empty($command) || strpos($command, '--') === 0) {
                continue;
            }
            
            try {
                $pdo->exec($command);
                $successCount++;
            } catch (PDOException $e) {
                $errorCount++;
                // Ignorar erros de tabela já existe
                if (strpos($e->getMessage(), 'already exists') === false) {
                    echo "<p style='color: red;'>❌ Erro: " . $e->getMessage() . "</p>";
                }
            }
        }
        
        echo "<p style='color: green;'>✅ Comandos DRE executados: $successCount sucessos, $errorCount erros</p>";
        
        if ($errorCount === 0) {
            echo "<p style='color: green;'>🎉 Sistema DRE configurado com sucesso!</p>";
        } else {
            echo "<p style='color: orange;'>⚠️ Sistema DRE configurado com alguns avisos</p>";
        }
    }
    
    echo "</div>";
    $step++;

    // PASSO 6: Verificar configuração final
    echo "<div class='step'>";
    echo "<h3>Passo $step: Verificação final</h3>";
    
    $dreTables = ['dre_reports', 'dre_expense_categories', 'dre_expense_items', 'dre_change_log'];
    $dreTablesExist = true;
    
    foreach ($dreTables as $table) {
        try {
            $stmt = $pdo->query("SHOW TABLES LIKE '$table'");
            if ($stmt->rowCount() > 0) {
                echo "<p style='color: green;'>✅ Tabela DRE: $table</p>";
            } else {
                echo "<p style='color: red;'>❌ Tabela DRE ausente: $table</p>";
                $dreTablesExist = false;
            }
        } catch (PDOException $e) {
            echo "<p style='color: red;'>❌ Erro ao verificar tabela $table: " . $e->getMessage() . "</p>";
            $dreTablesExist = false;
        }
    }
    
    // Verificar configurações DRE
    try {
        $stmt = $pdo->query("SELECT chave, valor FROM system_settings WHERE categoria = 'dre'");
        $settings = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        if (count($settings) > 0) {
            echo "<p style='color: green;'>✅ Configurações DRE encontradas: " . count($settings) . " configurações</p>";
        } else {
            echo "<p style='color: orange;'>⚠️ Nenhuma configuração DRE encontrada</p>";
        }
    } catch (PDOException $e) {
        echo "<p style='color: red;'>❌ Erro ao verificar configurações DRE: " . $e->getMessage() . "</p>";
    }
    
    echo "</div>";

    // RESULTADO FINAL
    echo "<div class='step " . (empty($errors) ? 'success' : 'warning') . "'>";
    echo "<h2>📊 Resultado da Configuração</h2>";
    
    if (empty($errors) && $dreTablesExist) {
        echo "<h3 style='color: green;'>🎉 Configuração Completa com Sucesso!</h3>";
        echo "<p>O sistema Inova-Log foi configurado completamente, incluindo:</p>";
        echo "<ul>";
        echo "<li>✅ Banco de dados 'inovalog'</li>";
        echo "<li>✅ Tabelas base do sistema</li>";
        echo "<li>✅ Sistema DRE (Demonstração do Resultado do Exercício)</li>";
        echo "<li>✅ Configurações e dados iniciais</li>";
        echo "</ul>";
        
        echo "<h3>🚀 Próximos Passos:</h3>";
        echo "<ol>";
        echo "<li>Acesse o painel administrativo</li>";
        echo "<li>Vá para Configurações > DRE</li>";
        echo "<li>Configure os relatórios financeiros</li>";
        echo "<li>Comece a usar o sistema!</li>";
        echo "</ol>";
        
        echo "<div style='margin-top: 20px;'>";
        echo "<a href='../admin/settings' class='btn btn-success'>🏠 Ir para Configurações</a>";
        echo "<a href='http://localhost:3000/admin/settings/dre' class='btn btn-primary'>📊 Acessar DRE</a>";
        echo "</div>";
        
    } else {
        echo "<h3 style='color: orange;'>⚠️ Configuração Parcial</h3>";
        echo "<p>Alguns componentes foram configurados, mas há pendências:</p>";
        
        if (!empty($errors)) {
            echo "<ul>";
            foreach ($errors as $error) {
                echo "<li style='color: red;'>❌ $error</li>";
            }
            echo "</ul>";
        }
        
        if (!$dreTablesExist) {
            echo "<p style='color: orange;'>⚠️ Sistema DRE não foi completamente configurado</p>";
        }
        
        echo "<div style='margin-top: 20px;'>";
        echo "<a href='../executar-sql-web.php' class='btn btn-warning'>🏗️ Configurar Tabelas Base</a>";
        echo "<a href='setup-dre-system.php' class='btn btn-primary'>📊 Configurar DRE</a>";
        echo "</div>";
    }
    
    echo "</div>";

} catch (Exception $e) {
    echo "<div class='step error'>";
    echo "<h2 style='color: red;'>❌ Erro na Configuração</h2>";
    echo "<p><strong>Erro:</strong> " . $e->getMessage() . "</p>";
    
    echo "<h3>🔧 Soluções Possíveis:</h3>";
    echo "<ol>";
    echo "<li><strong>Verificar XAMPP:</strong> Certifique-se de que o XAMPP está rodando</li>";
    echo "<li><strong>Verificar MySQL:</strong> Confirme se o MySQL está ativo no painel do XAMPP</li>";
    echo "<li><strong>Verificar credenciais:</strong> Confirme se o usuário 'root' tem permissões</li>";
    echo "<li><strong>Verificar porta:</strong> Certifique-se de que o MySQL está na porta 3306</li>";
    echo "</ol>";
    
    echo "<div style='margin-top: 20px;'>";
    echo "<a href='http://localhost/phpmyadmin' class='btn btn-danger'>🗄️ Abrir phpMyAdmin</a>";
    echo "<a href='create-database.php' class='btn btn-warning'>🗄️ Criar Banco Manualmente</a>";
    echo "</div>";
    
    echo "</div>";
}

echo "</div>";
echo "</body>";
echo "</html>";
?> 