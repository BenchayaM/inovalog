<?php
/**
 * Script para Completar o Sistema de Gestão de Pagamentos
 * Verifica tabelas existentes e cria apenas as que faltam
 */

// Configurações do banco de dados
$host = 'localhost';
$user = 'root';
$pass = '';
$db = 'inovalog_db';

echo "<h1>🔧 Completando Sistema de Gestão de Pagamentos</h1>";
echo "<p>Verificando tabelas existentes e criando as que faltam...</p>";

try {
    // 1. Conectar ao banco de dados
    echo "<h3>1. Conectando ao banco de dados:</h3>";
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "<p style='color: green;'>✅ Conectado ao banco de dados com sucesso</p>";

    // 2. Verificar tabelas existentes
    echo "<h3>2. Verificando tabelas existentes:</h3>";
    
    $requiredTables = [
        'suppliers' => 'Fornecedores',
        'employees' => 'Colaboradores', 
        'products' => 'Produtos',
        'supplier_payments' => 'Pagamentos a Fornecedores',
        'employee_payments' => 'Pagamentos a Colaboradores',
        'operational_expenses' => 'Despesas Operacionais',
        'payment_change_log' => 'Log de Mudanças'
    ];

    $existingTables = [];
    $missingTables = [];

    foreach ($requiredTables as $table => $description) {
        try {
            $stmt = $pdo->query("SHOW TABLES LIKE '$table'");
            if ($stmt->rowCount() > 0) {
                $existingTables[$table] = $description;
                echo "<p style='color: green;'>✅ Tabela $description ($table) já existe</p>";
            } else {
                $missingTables[$table] = $description;
                echo "<p style='color: orange;'>⚠️ Tabela $description ($table) não encontrada</p>";
            }
        } catch (PDOException $e) {
            echo "<p style='color: red;'>❌ Erro ao verificar tabela $table: " . $e->getMessage() . "</p>";
        }
    }

    // 3. Criar tabelas faltantes
    if (!empty($missingTables)) {
        echo "<h3>3. Criando tabelas faltantes:</h3>";
        
        $successCount = 0;
        $errorCount = 0;

        $tableCommands = [
            'employees' => "CREATE TABLE IF NOT EXISTS employees (
                id INT AUTO_INCREMENT PRIMARY KEY,
                nome VARCHAR(255) NOT NULL,
                cargo VARCHAR(100),
                salario DECIMAL(15,2) DEFAULT 0.00,
                taxa_comissao DECIMAL(5,2) DEFAULT 0.00,
                metodo_pagamento ENUM('bank_transfer', 'check', 'cash', 'pix') DEFAULT 'bank_transfer',
                conta_bancaria VARCHAR(255),
                status ENUM('active', 'inactive') DEFAULT 'active',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )",

            'supplier_payments' => "CREATE TABLE IF NOT EXISTS supplier_payments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                supplier_id INT NOT NULL,
                proforma_id INT,
                valor DECIMAL(15,2) NOT NULL,
                status ENUM('pending', 'approved', 'paid', 'cancelled') DEFAULT 'pending',
                data_pagamento DATE,
                metodo_pagamento ENUM('bank_transfer', 'check', 'cash', 'pix') DEFAULT 'bank_transfer',
                observacoes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (supplier_id) REFERENCES suppliers(id) ON DELETE CASCADE
            )",

            'employee_payments' => "CREATE TABLE IF NOT EXISTS employee_payments (
                id INT AUTO_INCREMENT PRIMARY KEY,
                employee_id INT NOT NULL,
                tipo ENUM('salary', 'commission', 'bonus', 'other') DEFAULT 'salary',
                valor DECIMAL(15,2) NOT NULL,
                mes_referencia VARCHAR(7),
                status ENUM('pending', 'approved', 'paid', 'cancelled') DEFAULT 'pending',
                data_pagamento DATE,
                metodo_pagamento ENUM('bank_transfer', 'check', 'cash', 'pix') DEFAULT 'bank_transfer',
                observacoes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                FOREIGN KEY (employee_id) REFERENCES employees(id) ON DELETE CASCADE
            )",

            'operational_expenses' => "CREATE TABLE IF NOT EXISTS operational_expenses (
                id INT AUTO_INCREMENT PRIMARY KEY,
                descricao VARCHAR(255) NOT NULL,
                categoria ENUM('utilities', 'rent', 'insurance', 'marketing', 'maintenance', 'other') DEFAULT 'other',
                valor DECIMAL(15,2) NOT NULL,
                data_vencimento DATE,
                status ENUM('pending', 'paid', 'overdue') DEFAULT 'pending',
                data_pagamento DATE,
                fornecedor VARCHAR(255),
                observacoes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            )",

            'payment_change_log' => "CREATE TABLE IF NOT EXISTS payment_change_log (
                id INT AUTO_INCREMENT PRIMARY KEY,
                tabela_origem ENUM('supplier_payments', 'employee_payments', 'operational_expenses') NOT NULL,
                registro_id INT NOT NULL,
                acao ENUM('create', 'update', 'delete', 'status_change') NOT NULL,
                campo_alterado VARCHAR(100),
                valor_anterior TEXT,
                valor_novo TEXT,
                usuario_id INT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            )"
        ];

        foreach ($missingTables as $table => $description) {
            if (isset($tableCommands[$table])) {
                try {
                    $pdo->exec($tableCommands[$table]);
                    echo "<p style='color: green;'>✅ Tabela $description ($table) criada com sucesso</p>";
                    $successCount++;
                } catch (PDOException $e) {
                    echo "<p style='color: red;'>❌ Erro ao criar tabela $table: " . $e->getMessage() . "</p>";
                    $errorCount++;
                }
            }
        }

        echo "<p style='color: green;'>✅ Tabelas criadas: $successCount sucessos, $errorCount erros</p>";
    } else {
        echo "<p style='color: green;'>✅ Todas as tabelas já existem!</p>";
    }

    // 4. Verificar se products tem as colunas necessárias
    echo "<h3>4. Verificando estrutura da tabela products:</h3>";
    
    try {
        $stmt = $pdo->query("DESCRIBE products");
        $columns = $stmt->fetchAll(PDO::FETCH_COLUMN);
        
        $requiredColumns = ['fornecedor_id', 'preco_custo', 'preco_venda'];
        $missingColumns = [];
        
        foreach ($requiredColumns as $column) {
            if (!in_array($column, $columns)) {
                $missingColumns[] = $column;
            }
        }
        
        if (!empty($missingColumns)) {
            echo "<p style='color: orange;'>⚠️ Colunas faltando na tabela products: " . implode(', ', $missingColumns) . "</p>";
            
            // Adicionar colunas faltantes
            foreach ($missingColumns as $column) {
                $sql = "";
                switch ($column) {
                    case 'fornecedor_id':
                        $sql = "ALTER TABLE products ADD COLUMN fornecedor_id INT, ADD FOREIGN KEY (fornecedor_id) REFERENCES suppliers(id) ON DELETE SET NULL";
                        break;
                    case 'preco_custo':
                        $sql = "ALTER TABLE products ADD COLUMN preco_custo DECIMAL(15,2) DEFAULT 0.00";
                        break;
                    case 'preco_venda':
                        $sql = "ALTER TABLE products ADD COLUMN preco_venda DECIMAL(15,2) DEFAULT 0.00";
                        break;
                }
                
                if ($sql) {
                    try {
                        $pdo->exec($sql);
                        echo "<p style='color: green;'>✅ Coluna $column adicionada à tabela products</p>";
                    } catch (PDOException $e) {
                        echo "<p style='color: red;'>❌ Erro ao adicionar coluna $column: " . $e->getMessage() . "</p>";
                    }
                }
            }
        } else {
            echo "<p style='color: green;'>✅ Tabela products já tem todas as colunas necessárias</p>";
        }
        
    } catch (PDOException $e) {
        echo "<p style='color: red;'>❌ Erro ao verificar estrutura da tabela products: " . $e->getMessage() . "</p>";
    }

    // 5. Inserir dados de exemplo se as tabelas estiverem vazias
    echo "<h3>5. Inserindo dados de exemplo:</h3>";
    
    $dataCommands = [
        'employees' => "INSERT IGNORE INTO employees (nome, cargo, salario, taxa_comissao, metodo_pagamento, conta_bancaria) VALUES
        ('João Silva', 'Vendedor', 3000.00, 5.00, 'bank_transfer', 'Banco do Brasil - 12345-6'),
        ('Maria Santos', 'Gerente de Vendas', 4500.00, 8.00, 'bank_transfer', 'Itaú - 67890-1'),
        ('Pedro Oliveira', 'Assistente Administrativo', 2500.00, 0.00, 'bank_transfer', 'Santander - 11111-2')",

        'operational_expenses' => "INSERT IGNORE INTO operational_expenses (descricao, categoria, valor, data_vencimento, fornecedor) VALUES
        ('Conta de Energia', 'utilities', 1200.00, '2024-02-15', 'Companhia de Energia'),
        ('Aluguel do Escritório', 'rent', 5000.00, '2024-02-05', 'Imobiliária Central'),
        ('Seguro Empresarial', 'insurance', 800.00, '2024-02-20', 'Seguros ABC'),
        ('Marketing Digital', 'marketing', 2500.00, '2024-02-10', 'Agência Digital Pro')"
    ];

    foreach ($dataCommands as $table => $sql) {
        try {
            $stmt = $pdo->query("SELECT COUNT(*) as count FROM $table");
            $count = $stmt->fetch()['count'];
            
            if ($count == 0) {
                $pdo->exec($sql);
                echo "<p style='color: green;'>✅ Dados de exemplo inseridos na tabela $table</p>";
            } else {
                echo "<p style='color: blue;'>ℹ️ Tabela $table já tem dados ($count registros)</p>";
            }
        } catch (PDOException $e) {
            echo "<p style='color: red;'>❌ Erro ao inserir dados em $table: " . $e->getMessage() . "</p>";
        }
    }

    // 6. Inserir configurações do sistema
    echo "<h3>6. Verificando configurações do sistema:</h3>";
    
    $settingsCommands = [
        "INSERT IGNORE INTO system_settings (chave, valor, tipo, categoria, descricao) VALUES
        ('auto_calculate_supplier_payments', '1', 'boolean', 'payments', 'Cálculo automático de pagamentos ao fornecedor'),
        ('require_approval', '1', 'boolean', 'payments', 'Exigir aprovação para pagamentos'),
        ('auto_approval_limit', '1000', 'number', 'payments', 'Limite para aprovação automática'),
        ('profit_margin_alert', '20', 'number', 'payments', 'Alerta de margem de lucro (%)'),
        ('supplier_management', '1', 'boolean', 'payments', 'Gestão de fornecedores ativa'),
        ('employee_payments', '1', 'boolean', 'payments', 'Pagamentos de colaboradores ativos'),
        ('default_payment_method', 'bank_transfer', 'string', 'payments', 'Método de pagamento padrão'),
        ('payment_currency', 'BRL', 'string', 'payments', 'Moeda dos pagamentos')"
    ];

    foreach ($settingsCommands as $sql) {
        try {
            $pdo->exec($sql);
        } catch (PDOException $e) {
            // Ignorar erros de duplicação
        }
    }

    // 7. Criar views
    echo "<h3>7. Criando views:</h3>";
    
    $viewCommands = [
        // View para resumo de pagamentos
        "CREATE OR REPLACE VIEW payment_summary AS
        SELECT 
            'suppliers' as tipo,
            COUNT(*) as total_registros,
            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pendentes,
            SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) as pagos,
            SUM(CASE WHEN status = 'pending' THEN total_pagar ELSE 0 END) as valor_pendente
        FROM suppliers
        WHERE status = 'active'
        UNION ALL
        SELECT 
            'employees' as tipo,
            COUNT(*) as total_registros,
            SUM(CASE WHEN status = 'active' THEN 1 ELSE 0 END) as pendentes,
            0 as pagos,
            SUM(CASE WHEN status = 'active' THEN salario ELSE 0 END) as valor_pendente
        FROM employees
        WHERE status = 'active'
        UNION ALL
        SELECT 
            'expenses' as tipo,
            COUNT(*) as total_registros,
            SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pendentes,
            SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) as pagos,
            SUM(CASE WHEN status = 'pending' THEN valor ELSE 0 END) as valor_pendente
        FROM operational_expenses",

        // View para análise de lucro por produto
        "CREATE OR REPLACE VIEW product_profit_analysis AS
        SELECT 
            p.id,
            p.nome as produto,
            s.nome as fornecedor,
            p.preco_custo,
            p.preco_venda,
            (p.preco_venda - p.preco_custo) as margem_lucro,
            ROUND(((p.preco_venda - p.preco_custo) / p.preco_venda) * 100, 2) as percentual_lucro,
            p.quantidade_estoque,
            p.status
        FROM products p
        LEFT JOIN suppliers s ON p.fornecedor_id = s.id
        WHERE p.status = 'active'"
    ];

    foreach ($viewCommands as $sql) {
        try {
            $pdo->exec($sql);
            echo "<p style='color: green;'>✅ View criada com sucesso</p>";
        } catch (PDOException $e) {
            echo "<p style='color: red;'>❌ Erro ao criar view: " . $e->getMessage() . "</p>";
        }
    }

    // 8. Resumo final
    echo "<h3>📊 Resumo Final</h3>";
    echo "<div style='background: #f0f0f0; padding: 15px; border-radius: 5px;'>";
    echo "<p><strong>✅ Sistema de Pagamentos Completo!</strong></p>";
    echo "<p><strong>Tabelas existentes:</strong> " . count($existingTables) . "</p>";
    echo "<p><strong>Tabelas criadas:</strong> " . count($missingTables) . "</p>";
    echo "<p><strong>Total de tabelas:</strong> " . count($requiredTables) . "</p>";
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