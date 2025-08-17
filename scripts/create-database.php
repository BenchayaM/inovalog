<?php
/**
 * Script para criar o banco de dados inovalog
 * Executa antes da configuração do sistema DRE
 */

// Configurações do banco de dados
$host = 'localhost';
$username = 'root';
$password = '';

try {
    // Conectar ao MySQL sem especificar banco de dados
    $pdo = new PDO("mysql:host=$host;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "<h1>🗄️ Criação do Banco de Dados</h1>";
    echo "<p>Verificando e criando o banco de dados 'inovalog_db'...</p>";
    
    // Verificar se o banco de dados existe
    $stmt = $pdo->query("SHOW DATABASES LIKE 'inovalog_db'");
    $databaseExists = $stmt->rowCount() > 0;
    
    if ($databaseExists) {
        echo "<p style='color: green;'>✅ Banco de dados 'inovalog_db' já existe</p>";
    } else {
        // Criar o banco de dados
        $pdo->exec("CREATE DATABASE inovalog_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci");
        echo "<p style='color: green;'>✅ Banco de dados 'inovalog_db' criado com sucesso</p>";
    }
    
    // Conectar ao banco de dados inovalog_db
    $pdo = new PDO("mysql:host=$host;dbname=inovalog_db;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "<p style='color: blue;'>🔗 Conectado ao banco de dados 'inovalog'</p>";
    
    // Verificar se as tabelas básicas existem
    $tables = ['users', 'system_settings', 'customers', 'orders'];
    $existingTables = [];
    $missingTables = [];
    
    foreach ($tables as $table) {
        $stmt = $pdo->query("SHOW TABLES LIKE '$table'");
        if ($stmt->rowCount() > 0) {
            $existingTables[] = $table;
        } else {
            $missingTables[] = $table;
        }
    }
    
    echo "<h2>📊 Status das Tabelas</h2>";
    
    if (!empty($existingTables)) {
        echo "<p style='color: green;'>✅ Tabelas existentes:</p>";
        echo "<ul>";
        foreach ($existingTables as $table) {
            echo "<li>$table</li>";
        }
        echo "</ul>";
    }
    
    if (!empty($missingTables)) {
        echo "<p style='color: orange;'>⚠️ Tabelas ausentes:</p>";
        echo "<ul>";
        foreach ($missingTables as $table) {
            echo "<li>$table</li>";
        }
        echo "</ul>";
        
        echo "<p>💡 <strong>Dica:</strong> Execute primeiro o script de configuração inicial do sistema:</p>";
        echo "<p><a href='../executar-sql-web.php' style='background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;'>🏗️ Configurar Sistema Base</a></p>";
    }
    
    echo "<hr>";
    echo "<h2>🚀 Próximos Passos</h2>";
    
    if (empty($missingTables)) {
        echo "<p style='color: green;'>✅ Sistema base configurado! Agora você pode configurar o DRE:</p>";
        echo "<p><a href='setup-dre-system.php' style='background: #28a745; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;'>📊 Configurar Sistema DRE</a></p>";
    } else {
        echo "<p style='color: orange;'>⚠️ Configure primeiro o sistema base antes de configurar o DRE.</p>";
        echo "<ol>";
        echo "<li>Execute o script de configuração inicial</li>";
        echo "<li>Depois execute o script de configuração DRE</li>";
        echo "<li>Acesse o painel administrativo</li>";
        echo "</ol>";
    }
    
    echo "<p><a href='../admin/settings' style='background: #6c757d; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin-left: 10px;'>🏠 Ir para Configurações</a></p>";
    
} catch (Exception $e) {
    echo "<h1 style='color: red;'>❌ Erro na Criação do Banco</h1>";
    echo "<p><strong>Erro:</strong> " . $e->getMessage() . "</p>";
    
    echo "<h2>🔧 Soluções Possíveis:</h2>";
    echo "<ol>";
    echo "<li><strong>Verificar credenciais MySQL:</strong> Confirme se o usuário 'root' tem permissões adequadas</li>";
    echo "<li><strong>Verificar se o MySQL está rodando:</strong> Certifique-se de que o serviço MySQL está ativo</li>";
    echo "<li><strong>Verificar configurações do XAMPP:</strong> Confirme se o XAMPP está configurado corretamente</li>";
    echo "<li><strong>Verificar porta MySQL:</strong> Certifique-se de que o MySQL está rodando na porta padrão (3306)</li>";
    echo "</ol>";
    
    echo "<h3>🔍 Verificações:</h3>";
    echo "<p>1. Abra o painel de controle do XAMPP</p>";
    echo "<p>2. Verifique se o MySQL está iniciado (luz verde)</p>";
    echo "<p>3. Clique em 'Admin' para abrir o phpMyAdmin</p>";
    echo "<p>4. Verifique se consegue acessar o MySQL</p>";
    
    echo "<p><a href='http://localhost/phpmyadmin' style='background: #17a2b8; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;'>🗄️ Abrir phpMyAdmin</a></p>";
}
?> 