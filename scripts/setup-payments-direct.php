<?php
/**
 * Script de Configuração do Sistema de Gestão de Pagamentos
 * VERSÃO DIRETA - SEM ARQUIVO SQL EXTERNO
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

    // 2. Criar tabelas
    echo "<h3>2. Criando tabelas:</h3>";
    
    $successCount = 0;
    $errorCount = 0;

    // Array de comandos SQL
    $sqlCommands = [
        // Tabela de Fornecedores
        "CREATE TABLE IF NOT EXISTS suppliers (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(255) NOT NULL,
            email VARCHAR(255),
            telefone VARCHAR(50),
            endereco TEXT,
            cnpj VARCHAR(20),
            condicoes_pagamento VARCHAR(100) DEFAULT '30 dias',
            total_produtos INT DEFAULT 0,
            total_pagar DECIMAL(15,2) DEFAULT 0.00,
            status ENUM('active', 'inactive') DEFAULT 'active',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        )",

        // Tabela de Colaboradores
        "CREATE TABLE IF NOT EXISTS employees (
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

        // Tabela de Produtos
        "CREATE TABLE IF NOT EXISTS products (
            id INT AUTO_INCREMENT PRIMARY KEY,
            nome VARCHAR(255) NOT NULL,
            fornecedor_id INT,
            preco_custo DECIMAL(15,2) DEFAULT 0.00,
            preco_venda DECIMAL(15,2) DEFAULT 0.00,
            quantidade_estoque INT DEFAULT 0,
            status ENUM('active', 'inactive') DEFAULT 'active',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            FOREIGN KEY (fornecedor_id) REFERENCES suppliers(id) ON DELETE SET NULL
        )",

        // Tabela de Pagamentos a Fornecedores
        "CREATE TABLE IF NOT EXISTS supplier_payments (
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

        // Tabela de Pagamentos a Colaboradores
        "CREATE TABLE IF NOT EXISTS employee_payments (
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

        // Tabela de Despesas Operacionais
        "CREATE TABLE IF NOT EXISTS operational_expenses (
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

        // Tabela de Log de Mudanças
        "CREATE TABLE IF NOT EXISTS payment_change_log (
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

    // Executar comandos de criação de tabelas
    foreach ($sqlCommands as $sql) {
        try {
            $pdo->exec($sql);
            $successCount++;
        } catch (PDOException $e) {
            $errorCount++;
            echo "<p style='color: red;'>❌ Erro: " . $e->getMessage() . "</p>";
        }
    }

    echo "<p style='color: green;'>✅ Tabelas criadas: $successCount sucessos, $errorCount erros</p>";

    // 3. Inserir dados iniciais
    echo "<h3>3. Inserindo dados iniciais:</h3>";
    
    $dataCommands = [
        // Fornecedores
        "INSERT IGNORE INTO suppliers (nome, email, telefone, endereco, cnpj, condicoes_pagamento) VALUES
        ('ABC Supplies Ltd', 'contato@abcsupplies.com', '+55 11 3456-7890', 'Rua das Flores, 123 - São Paulo, SP', '12.345.678/0001-90', '30 dias'),
        ('XYZ Manufacturing', 'financeiro@xyz.com', '+55 11 9876-5432', 'Av. Industrial, 456 - Campinas, SP', '98.765.432/0001-10', '15 dias'),
        ('Tech Solutions', 'vendas@techsolutions.com', '+55 11 2345-6789', 'Rua da Tecnologia, 789 - São Paulo, SP', '11.222.333/0001-44', '45 dias')",

        // Colaboradores
        "INSERT IGNORE INTO employees (nome, cargo, salario, taxa_comissao, metodo_pagamento, conta_bancaria) VALUES
        ('João Silva', 'Vendedor', 3000.00, 5.00, 'bank_transfer', 'Banco do Brasil - 12345-6'),
        ('Maria Santos', 'Gerente de Vendas', 4500.00, 8.00, 'bank_transfer', 'Itaú - 67890-1'),
        ('Pedro Oliveira', 'Assistente Administrativo', 2500.00, 0.00, 'bank_transfer', 'Santander - 11111-2')",

        // Produtos
        "INSERT IGNORE INTO products (nome, fornecedor_id, preco_custo, preco_venda, quantidade_estoque) VALUES
        ('Produto A', 1, 100.00, 150.00, 50),
        ('Produto B', 2, 200.00, 280.00, 30),
        ('Produto C', 1, 75.00, 120.00, 100),
        ('Produto D', 3, 300.00, 450.00, 25)",

        // Despesas Operacionais
        "INSERT IGNORE INTO operational_expenses (descricao, categoria, valor, data_vencimento, fornecedor) VALUES
        ('Conta de Energia', 'utilities', 1200.00, '2024-02-15', 'Companhia de Energia'),
        ('Aluguel do Escritório', 'rent', 5000.00, '2024-02-05', 'Imobiliária Central'),
        ('Seguro Empresarial', 'insurance', 800.00, '2024-02-20', 'Seguros ABC'),
        ('Marketing Digital', 'marketing', 2500.00, '2024-02-10', 'Agência Digital Pro')"
    ];

    foreach ($dataCommands as $sql) {
        try {
            $pdo->exec($sql);
            $successCount++;
        } catch (PDOException $e) {
            $errorCount++;
            echo "<p style='color: red;'>❌ Erro: " . $e->getMessage() . "</p>";
        }
    }

    // 4. Criar índices
    echo "<h3>4. Criando índices:</h3>";
    
    $indexCommands = [
        "CREATE INDEX idx_suppliers_status ON suppliers(status)",
        "CREATE INDEX idx_employees_status ON employees(status)",
        "CREATE INDEX idx_products_fornecedor ON products(fornecedor_id)",
        "CREATE INDEX idx_products_status ON products(status)",
        "CREATE INDEX idx_supplier_payments_status ON supplier_payments(status)",
        "CREATE INDEX idx_employee_payments_status ON employee_payments(status)",
        "CREATE INDEX idx_operational_expenses_status ON operational_expenses(status)"
    ];

    foreach ($indexCommands as $sql) {
        try {
            $pdo->exec($sql);
            $successCount++;
        } catch (PDOException $e) {
            $errorCount++;
            echo "<p style='color: red;'>❌ Erro: " . $e->getMessage() . "</p>";
        }
    }

    // 5. Inserir configurações do sistema
    echo "<h3>5. Inserindo configurações do sistema:</h3>";
    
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
            $successCount++;
        } catch (PDOException $e) {
            $errorCount++;
            echo "<p style='color: red;'>❌ Erro: " . $e->getMessage() . "</p>";
        }
    }

    // 6. Criar views
    echo "<h3>6. Criando views:</h3>";
    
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
            $successCount++;
        } catch (PDOException $e) {
            $errorCount++;
            echo "<p style='color: red;'>❌ Erro: " . $e->getMessage() . "</p>";
        }
    }

    // 7. Verificar tabelas criadas
    echo "<h3>7. Verificando tabelas criadas:</h3>";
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

    // 8. Verificar dados inseridos
    echo "<h3>8. Verificando dados inseridos:</h3>";
    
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

    // 9. Verificar configurações do sistema
    echo "<h3>9. Verificando configurações do sistema:</h3>";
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

    // 10. Resumo final
    echo "<h3>📊 Resumo da Configuração</h3>";
    echo "<div style='background: #f0f0f0; padding: 15px; border-radius: 5px;'>";
    echo "<p><strong>✅ Sistema configurado com sucesso!</strong></p>";
    echo "<p><strong>Tabelas criadas:</strong> " . count($tables) . "</p>";
    echo "<p><strong>Fornecedores:</strong> $supplierCount</p>";
    echo "<p><strong>Colaboradores:</strong> $employeeCount</p>";
    echo "<p><strong>Produtos:</strong> $productCount</p>";
    echo "<p><strong>Despesas:</strong> $expenseCount</p>";
    echo "<p><strong>Configurações:</strong> " . count($settings) . "</p>";
    echo "<p><strong>Comandos executados:</strong> $successCount sucessos, $errorCount erros</p>";
    echo "</div>";

    // 11. Próximos passos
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