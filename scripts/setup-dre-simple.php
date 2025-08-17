<?php
/**
 * Script para configurar apenas o sistema DRE (versão simplificada)
 * Compatível com MariaDB
 */

// Configurações do banco de dados
$host = 'localhost';
$dbname = 'inovalog_db';
$username = 'root';
$password = '';

echo "<!DOCTYPE html>";
echo "<html lang='pt-BR'>";
echo "<head>";
echo "<meta charset='UTF-8'>";
echo "<meta name='viewport' content='width=device-width, initial-scale=1.0'>";
echo "<title>Configuração DRE Simplificada</title>";
echo "<style>";
echo "body { font-family: Arial, sans-serif; margin: 20px; background-color: #f5f5f5; }";
echo ".container { max-width: 800px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }";
echo ".step { margin: 20px 0; padding: 15px; border-left: 4px solid #007bff; background: #f8f9fa; }";
echo ".success { border-left-color: #28a745; background: #d4edda; }";
echo ".error { border-left-color: #dc3545; background: #f8d7da; }";
echo ".btn { display: inline-block; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin: 5px; }";
echo ".btn-success { background: #28a745; color: white; }";
echo ".btn-primary { background: #007bff; color: white; }";
echo "</style>";
echo "</head>";
echo "<body>";

echo "<div class='container'>";
echo "<h1>📊 Configuração DRE Simplificada</h1>";
echo "<p>Configurando o sistema DRE com versão compatível com MariaDB...</p>";

try {
    // Conectar ao banco de dados
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "<div class='step success'>";
    echo "<h3>✅ Conectado ao banco de dados</h3>";
    echo "<p>Banco: $dbname</p>";
    echo "</div>";
    
    // Ler o arquivo SQL simplificado
    $sqlFile = '../database/09_dre_system_simple.sql';
    
    if (!file_exists($sqlFile)) {
        throw new Exception("Arquivo SQL não encontrado: $sqlFile");
    }
    
    $sql = file_get_contents($sqlFile);
    
    // Dividir o SQL em comandos individuais
    $commands = explode(';', $sql);
    
    $successCount = 0;
    $errorCount = 0;
    $errors = [];
    
    echo "<div class='step'>";
    echo "<h3>🔧 Executando comandos SQL</h3>";
    
    foreach ($commands as $command) {
        $command = trim($command);
        
        if (empty($command) || strpos($command, '--') === 0) {
            continue;
        }
        
        try {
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
            } elseif (strpos($command, 'CREATE TRIGGER') !== false) {
                echo "<p style='color: purple;'>🔔 Trigger criado</p>";
            }
            
        } catch (PDOException $e) {
            $errorCount++;
            $errorMsg = $e->getMessage();
            
            // Ignorar erros de tabela já existe
            if (strpos($errorMsg, 'already exists') !== false) {
                echo "<p style='color: orange;'>⚠️ Tabela já existe (ignorando)</p>";
            } else {
                echo "<p style='color: red;'>❌ Erro: $errorMsg</p>";
                $errors[] = $errorMsg;
            }
        }
    }
    
    echo "<p><strong>Resumo:</strong> $successCount sucessos, $errorCount erros</p>";
    echo "</div>";
    
    // Verificar se as tabelas foram criadas
    echo "<div class='step'>";
    echo "<h3>🔍 Verificação das Tabelas</h3>";
    
    $dreTables = ['dre_reports', 'dre_expense_categories', 'dre_expense_items', 'dre_change_log'];
    $allTablesExist = true;
    
    foreach ($dreTables as $table) {
        try {
            $stmt = $pdo->query("SHOW TABLES LIKE '$table'");
            if ($stmt->rowCount() > 0) {
                echo "<p style='color: green;'>✅ Tabela DRE: $table</p>";
                
                // Contar registros
                $countStmt = $pdo->query("SELECT COUNT(*) FROM $table");
                $count = $countStmt->fetchColumn();
                echo "<p style='margin-left: 20px;'>📊 Registros: $count</p>";
            } else {
                echo "<p style='color: red;'>❌ Tabela DRE ausente: $table</p>";
                $allTablesExist = false;
            }
        } catch (PDOException $e) {
            echo "<p style='color: red;'>❌ Erro ao verificar tabela $table: " . $e->getMessage() . "</p>";
            $allTablesExist = false;
        }
    }
    
    echo "</div>";
    
    // Verificar configurações DRE
    echo "<div class='step'>";
    echo "<h3>⚙️ Verificação das Configurações</h3>";
    
    try {
        $stmt = $pdo->query("SELECT chave, valor FROM system_settings WHERE categoria = 'dre'");
        $settings = $stmt->fetchAll(PDO::FETCH_ASSOC);
        
        if (count($settings) > 0) {
            echo "<p style='color: green;'>✅ Configurações DRE encontradas: " . count($settings) . " configurações</p>";
            foreach ($settings as $setting) {
                echo "<p style='margin-left: 20px;'>🔧 {$setting['chave']}: {$setting['valor']}</p>";
            }
        } else {
            echo "<p style='color: orange;'>⚠️ Nenhuma configuração DRE encontrada</p>";
        }
    } catch (PDOException $e) {
        echo "<p style='color: red;'>❌ Erro ao verificar configurações DRE: " . $e->getMessage() . "</p>";
    }
    
    echo "</div>";
    
    // Resultado final
    echo "<div class='step " . ($allTablesExist ? 'success' : 'error') . "'>";
    echo "<h2>📊 Resultado da Configuração</h2>";
    
    if ($allTablesExist && empty($errors)) {
        echo "<h3 style='color: green;'>🎉 Sistema DRE configurado com sucesso!</h3>";
        echo "<p>O sistema DRE foi configurado e está pronto para uso.</p>";
        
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
        
        if (!$allTablesExist) {
            echo "<p style='color: orange;'>⚠️ Algumas tabelas DRE não foram criadas</p>";
        }
        
        echo "<div style='margin-top: 20px;'>";
        echo "<a href='setup-dre-system.php' class='btn btn-primary'>🔄 Tentar Novamente</a>";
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
    echo "<li><strong>Verificar banco de dados:</strong> Confirme se o banco 'inovalog_db' existe</li>";
    echo "<li><strong>Verificar permissões:</strong> Confirme se o usuário 'root' tem permissões</li>";
    echo "</ol>";
    
    echo "<div style='margin-top: 20px;'>";
    echo "<a href='http://localhost/phpmyadmin' class='btn btn-primary'>🗄️ Abrir phpMyAdmin</a>";
    echo "</div>";
    
    echo "</div>";
}

echo "</div>";
echo "</body>";
echo "</html>";
?> 