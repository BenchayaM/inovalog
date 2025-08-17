<?php
/**
 * Script simples para criar as tabelas DRE
 * Sem triggers complexos - apenas as tabelas básicas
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
echo "<title>Correção Tabelas DRE</title>";
echo "<style>";
echo "body { font-family: Arial, sans-serif; margin: 20px; background-color: #f5f5f5; }";
echo ".container { max-width: 800px; margin: 0 auto; background: white; padding: 30px; border-radius: 10px; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }";
echo ".step { margin: 20px 0; padding: 15px; border-left: 4px solid #007bff; background: #f8f9fa; }";
echo ".success { border-left-color: #28a745; background: #d4edda; }";
echo ".error { border-left-color: #dc3545; background: #f8d7da; }";
echo "</style>";
echo "</head>";
echo "<body>";

echo "<div class='container'>";
echo "<h1>🔧 Correção das Tabelas DRE</h1>";
echo "<p>Criando tabelas DRE de forma simples...</p>";

try {
    // Conectar ao banco de dados
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "<div class='step success'>";
    echo "<h3>✅ Conectado ao banco de dados</h3>";
    echo "<p>Banco: $dbname</p>";
    echo "</div>";
    
    // Array com os comandos SQL simplificados
    $sqlCommands = [
        // 1. Tabela de relatórios DRE
        "CREATE TABLE IF NOT EXISTS dre_reports (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(255) NOT NULL,
            periodo VARCHAR(20) NOT NULL,
            tipo ENUM('monthly', 'quarterly', 'annual') NOT NULL DEFAULT 'monthly',
            status ENUM('draft', 'in_progress', 'completed', 'archived') NOT NULL DEFAULT 'draft',
            receita DECIMAL(15,2) DEFAULT 0.00,
            despesas DECIMAL(15,2) DEFAULT 0.00,
            lucro DECIMAL(15,2) DEFAULT 0.00,
            margem DECIMAL(5,2) DEFAULT 0.00,
            custo_mercadorias_vendidas DECIMAL(15,2) DEFAULT 0.00,
            custos_operacionais DECIMAL(15,2) DEFAULT 0.00,
            custos_administrativos DECIMAL(15,2) DEFAULT 0.00,
            custos_marketing DECIMAL(15,2) DEFAULT 0.00,
            custos_financeiros DECIMAL(15,2) DEFAULT 0.00,
            impostos_taxas DECIMAL(15,2) DEFAULT 0.00,
            observacoes TEXT,
            arquivo_pdf_url VARCHAR(500),
            created_by INT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_periodo (periodo),
            INDEX idx_tipo (tipo),
            INDEX idx_status (status),
            INDEX idx_created_at (created_at)
        ) ENGINE=InnoDB",
        
        // 2. Tabela de categorias de despesas
        "CREATE TABLE IF NOT EXISTS dre_expense_categories (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(100) NOT NULL,
            descricao TEXT,
            tipo ENUM('fixed', 'variable', 'operational', 'administrative') NOT NULL,
            percentual_padrao DECIMAL(5,2) DEFAULT 0.00,
            ativo BOOLEAN DEFAULT true,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB",
        
        // 3. Tabela de itens de despesa
        "CREATE TABLE IF NOT EXISTS dre_expense_items (
            id INT AUTO_INCREMENT PRIMARY KEY,
            dre_report_id INT NOT NULL,
            categoria_id INT,
            descricao VARCHAR(255) NOT NULL,
            valor DECIMAL(15,2) NOT NULL,
            percentual_receita DECIMAL(5,2) DEFAULT 0.00,
            observacoes TEXT,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_dre_report (dre_report_id),
            INDEX idx_categoria (categoria_id)
        ) ENGINE=InnoDB",
        
        // 4. Tabela de histórico de alterações
        "CREATE TABLE IF NOT EXISTS dre_change_log (
            id INT AUTO_INCREMENT PRIMARY KEY,
            dre_report_id INT NOT NULL,
            campo_alterado VARCHAR(100) NOT NULL,
            valor_anterior TEXT,
            valor_novo TEXT,
            alterado_por INT,
            data_alteracao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_dre_report (dre_report_id),
            INDEX idx_data_alteracao (data_alteracao)
        ) ENGINE=InnoDB"
    ];
    
    echo "<div class='step'>";
    echo "<h3>🔧 Criando tabelas DRE</h3>";
    
    $successCount = 0;
    $errorCount = 0;
    
    foreach ($sqlCommands as $index => $sql) {
        try {
            $pdo->exec($sql);
            $successCount++;
            
            $tableNames = ['dre_reports', 'dre_expense_categories', 'dre_expense_items', 'dre_change_log'];
            $tableName = $tableNames[$index];
            
            echo "<p style='color: green;'>✅ Tabela criada: $tableName</p>";
            
        } catch (PDOException $e) {
            $errorCount++;
            $errorMsg = $e->getMessage();
            
            if (strpos($errorMsg, 'already exists') !== false) {
                echo "<p style='color: orange;'>⚠️ Tabela já existe (ignorando)</p>";
            } else {
                echo "<p style='color: red;'>❌ Erro: $errorMsg</p>";
            }
        }
    }
    
    echo "<p><strong>Resumo:</strong> $successCount sucessos, $errorCount erros</p>";
    echo "</div>";
    
    // Inserir dados iniciais
    echo "<div class='step'>";
    echo "<h3>📝 Inserindo dados iniciais</h3>";
    
    // Configurações DRE
    try {
        $pdo->exec("INSERT IGNORE INTO system_settings (chave, valor, tipo, categoria, descricao) VALUES
        ('dre_auto_generate', 'true', 'boolean', 'dre', 'Gerar relatórios DRE automaticamente'),
        ('dre_generation_frequency', 'monthly', 'string', 'dre', 'Frequência de geração'),
        ('dre_default_margin', '28.5', 'number', 'dre', 'Margem padrão em percentual'),
        ('dre_include_taxes', 'true', 'boolean', 'dre', 'Incluir impostos nos cálculos'),
        ('dre_currency', 'USD', 'string', 'dre', 'Moeda padrão dos relatórios DRE'),
        ('dre_decimal_places', '2', 'number', 'dre', 'Casas decimais para valores monetários')");
        echo "<p style='color: blue;'>✅ Configurações DRE inseridas</p>";
    } catch (PDOException $e) {
        echo "<p style='color: orange;'>⚠️ Configurações já existem</p>";
    }
    
    // Categorias de despesas
    try {
        $pdo->exec("INSERT IGNORE INTO dre_expense_categories (nome, descricao, tipo, percentual_padrao) VALUES
        ('Custo das Mercadorias Vendidas', 'Custos diretos dos produtos vendidos', 'variable', 65.00),
        ('Custos Operacionais', 'Frete, logística e custos de operação', 'operational', 15.00),
        ('Custos Administrativos', 'Despesas administrativas e gerenciais', 'administrative', 10.00),
        ('Marketing e Vendas', 'Custos de marketing e vendas', 'variable', 5.00),
        ('Custos Financeiros', 'Juros, taxas bancárias e custos financeiros', 'fixed', 3.00),
        ('Impostos e Taxas', 'Impostos, taxas e encargos governamentais', 'fixed', 2.00)");
        echo "<p style='color: blue;'>✅ Categorias de despesas inseridas</p>";
    } catch (PDOException $e) {
        echo "<p style='color: orange;'>⚠️ Categorias já existem</p>";
    }
    
    // Relatórios de exemplo
    try {
        $pdo->exec("INSERT IGNORE INTO dre_reports (nome, periodo, tipo, status, receita, despesas, lucro, margem, created_at) VALUES
        ('DRE Janeiro 2024', '2024-01', 'monthly', 'completed', 125000.00, 89000.00, 36000.00, 28.80, '2024-01-31 23:59:59'),
        ('DRE Dezembro 2023', '2023-12', 'monthly', 'completed', 118000.00, 85000.00, 33000.00, 28.00, '2023-12-31 23:59:59'),
        ('DRE Trimestral Q4 2023', '2023-Q4', 'quarterly', 'completed', 345000.00, 245000.00, 100000.00, 29.00, '2023-12-31 23:59:59'),
        ('DRE Anual 2023', '2023', 'annual', 'completed', 1250000.00, 890000.00, 360000.00, 28.80, '2023-12-31 23:59:59'),
        ('DRE Fevereiro 2024', '2024-02', 'monthly', 'in_progress', 0.00, 0.00, 0.00, 0.00, '2024-02-01 00:00:00')");
        echo "<p style='color: blue;'>✅ Relatórios de exemplo inseridos</p>";
    } catch (PDOException $e) {
        echo "<p style='color: orange;'>⚠️ Relatórios já existem</p>";
    }
    
    echo "</div>";
    
    // Verificação final
    echo "<div class='step'>";
    echo "<h3>🔍 Verificação final</h3>";
    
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
    
    // Resultado final
    echo "<div class='step " . ($allTablesExist ? 'success' : 'error') . "'>";
    echo "<h2>📊 Resultado da Configuração</h2>";
    
    if ($allTablesExist) {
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
        echo "<a href='../admin/settings' style='background: #28a745; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin: 5px;'>🏠 Ir para Configurações</a>";
        echo "<a href='http://localhost:3000/admin/settings/dre' style='background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; margin: 5px;'>📊 Acessar DRE</a>";
        echo "</div>";
        
    } else {
        echo "<h3 style='color: orange;'>⚠️ Configuração Parcial</h3>";
        echo "<p>Algumas tabelas não foram criadas. Tente novamente.</p>";
        
        echo "<div style='margin-top: 20px;'>";
        echo "<a href='fix-dre-tables.php' style='background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;'>🔄 Tentar Novamente</a>";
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
    echo "<a href='http://localhost/phpmyadmin' style='background: #007bff; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;'>🗄️ Abrir phpMyAdmin</a>";
    echo "</div>";
    
    echo "</div>";
}

echo "</div>";
echo "</body>";
echo "</html>";
?> 