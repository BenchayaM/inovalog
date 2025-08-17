<?php
/**
 * Script para configurar o sistema DRE (Demonstração do Resultado do Exercício)
 * Executa a migração das tabelas e dados iniciais
 */

// Configurações do banco de dados
$host = 'localhost';
$dbname = 'inovalog_db';
$username = 'root';
$password = '';

try {
    // Primeiro, verificar se o banco de dados existe
    $pdo = new PDO("mysql:host=$host;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Verificar se o banco de dados existe
    $stmt = $pdo->query("SHOW DATABASES LIKE '$dbname'");
    $databaseExists = $stmt->rowCount() > 0;
    
    if (!$databaseExists) {
        echo "<h1 style='color: red;'>❌ Banco de Dados Não Encontrado</h1>";
        echo "<p>O banco de dados '$dbname' não existe.</p>";
        echo "<p>Execute primeiro o script para criar o banco de dados:</p>";
        echo "<p><a href='create-database.php' style='background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;'>🗄️ Criar Banco de Dados</a></p>";
        exit;
    }
    
    // Conectar ao banco de dados específico
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "<h1>🔧 Configuração do Sistema DRE</h1>";
    echo "<p>Iniciando configuração do sistema de Demonstração do Resultado do Exercício...</p>";
    
    // Ler o arquivo SQL
    $sqlFile = '../database/09_dre_system_simple.sql';
    
    if (!file_exists($sqlFile)) {
        throw new Exception("Arquivo SQL não encontrado: $sqlFile");
    }
    
    $sql = file_get_contents($sqlFile);
    
    // Dividir o SQL em comandos individuais
    $commands = explode(';', $sql);
    
    $successCount = 0;
    $errorCount = 0;
    
    foreach ($commands as $command) {
        $command = trim($command);
        
        if (empty($command) || strpos($command, '--') === 0) {
            continue;
        }
        
        try {
            // Executar comando
            $pdo->exec($command);
            $successCount++;
            
            // Log de sucesso para comandos importantes
            if (strpos($command, 'CREATE TABLE') !== false) {
                $tableName = '';
                if (preg_match('/CREATE TABLE.*?(\w+)/i', $command, $matches)) {
                    $tableName = $matches[1];
                }
                echo "<p style='color: green;'>✅ Tabela criada: $tableName</p>";
            } elseif (strpos($command, 'INSERT') !== false) {
                echo "<p style='color: blue;'>📝 Dados inseridos</p>";
            } elseif (strpos($command, 'CREATE INDEX') !== false) {
                echo "<p style='color: orange;'>🔍 Índice criado</p>";
            } elseif (strpos($command, 'CREATE FUNCTION') !== false) {
                echo "<p style='color: purple;'>⚙️ Função criada</p>";
            } elseif (strpos($command, 'CREATE TRIGGER') !== false) {
                echo "<p style='color: purple;'>🔔 Trigger criado</p>";
            }
            
        } catch (PDOException $e) {
            $errorCount++;
            echo "<p style='color: red;'>❌ Erro: " . $e->getMessage() . "</p>";
            
            // Se for erro de tabela já existe, não é crítico
            if (strpos($e->getMessage(), 'already exists') !== false) {
                echo "<p style='color: orange;'>⚠️ Tabela já existe, continuando...</p>";
            }
        }
    }
    
    echo "<hr>";
    echo "<h2>📊 Resumo da Execução</h2>";
    echo "<p><strong>Comandos executados com sucesso:</strong> $successCount</p>";
    echo "<p><strong>Erros encontrados:</strong> $errorCount</p>";
    
    if ($errorCount === 0) {
        echo "<h2 style='color: green;'>🎉 Sistema DRE configurado com sucesso!</h2>";
        echo "<p>O sistema de Demonstração do Resultado do Exercício foi configurado e está pronto para uso.</p>";
    } else {
        echo "<h2 style='color: orange;'>⚠️ Configuração concluída com avisos</h2>";
        echo "<p>Alguns comandos não puderam ser executados, mas o sistema pode estar funcional.</p>";
    }
    
    // Verificar se as tabelas foram criadas
    echo "<h3>🔍 Verificação das Tabelas</h3>";
    $tables = ['dre_reports', 'dre_configurations', 'dre_expense_categories', 'dre_expense_items', 'dre_change_log'];
    
    foreach ($tables as $table) {
        try {
            $stmt = $pdo->query("SHOW TABLES LIKE '$table'");
            if ($stmt->rowCount() > 0) {
                echo "<p style='color: green;'>✅ Tabela $table existe</p>";
                
                // Contar registros
                $countStmt = $pdo->query("SELECT COUNT(*) FROM $table");
                $count = $countStmt->fetchColumn();
                echo "<p style='margin-left: 20px;'>📊 Registros: $count</p>";
            } else {
                echo "<p style='color: red;'>❌ Tabela $table não encontrada</p>";
            }
        } catch (PDOException $e) {
            echo "<p style='color: red;'>❌ Erro ao verificar tabela $table: " . $e->getMessage() . "</p>";
        }
    }
    
    // Verificar configurações
    echo "<h3>⚙️ Verificação das Configurações</h3>";
    try {
        $stmt = $pdo->query("SELECT chave, valor FROM system_settings WHERE categoria = 'dre'");
        $settings = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        if (count($settings) > 0) {
            echo "<p style='color: green;'>✅ Configurações DRE encontradas:</p>";
            foreach ($settings as $setting) {
                echo "<p style='margin-left: 20px;'>🔧 {$setting['chave']}: {$setting['valor']}</p>";
            }
        } else {
            echo "<p style='color: orange;'>⚠️ Nenhuma configuração DRE encontrada</p>";
        }
    } catch (PDOException $e) {
        echo "<p style='color: red;'>❌ Erro ao verificar configurações: " . $e->getMessage() . "</p>";
    }
    
    echo "<hr>";
    echo "<h3>🚀 Próximos Passos</h3>";
    echo "<p>1. Acesse o painel administrativo</p>";
    echo "<p>2. Vá para Configurações > DRE</p>";
    echo "<p>3. Configure os relatórios financeiros</p>";
    echo "<p>4. Gere relatórios DRE mensais, trimestrais ou anuais</p>";
    
    echo "<p><a href='/admin/settings' style='background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;'>🏠 Ir para Configurações</a></p>";
    echo "<p><a href='http://localhost:3000/admin/settings/dre' style='background: #28a745; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin-left: 10px;'>📊 Acessar DRE</a></p>";
    
} catch (Exception $e) {
    echo "<h1 style='color: red;'>❌ Erro na Configuração</h1>";
    echo "<p><strong>Erro:</strong> " . $e->getMessage() . "</p>";
    echo "<p>Verifique se o banco de dados está configurado corretamente.</p>";
}
?> 