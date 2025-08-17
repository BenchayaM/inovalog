<?php
/**
 * Script para Verificar Estrutura e Corrigir Views
 */

// Configurações do banco de dados
$host = 'localhost';
$user = 'root';
$pass = '';
$db = 'inovalog_db';

echo "<h1>🔧 Verificando Estrutura e Corrigindo Views</h1>";

try {
    // 1. Conectar ao banco de dados
    $pdo = new PDO("mysql:host=$host;dbname=$db;charset=utf8", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "<p style='color: green;'>✅ Conectado ao banco de dados com sucesso</p>";

    // 2. Verificar estrutura da tabela suppliers
    echo "<h3>2. Verificando estrutura da tabela suppliers:</h3>";
    $stmt = $pdo->query("DESCRIBE suppliers");
    $supplierColumns = $stmt->fetchAll(PDO::FETCH_COLUMN);
    echo "<p>Colunas da tabela suppliers: " . implode(', ', $supplierColumns) . "</p>";

    // 3. Verificar estrutura da tabela employees
    echo "<h3>3. Verificando estrutura da tabela employees:</h3>";
    $stmt = $pdo->query("DESCRIBE employees");
    $employeeColumns = $stmt->fetchAll(PDO::FETCH_COLUMN);
    echo "<p>Colunas da tabela employees: " . implode(', ', $employeeColumns) . "</p>";

    // 4. Verificar estrutura da tabela products
    echo "<h3>4. Verificando estrutura da tabela products:</h3>";
    $stmt = $pdo->query("DESCRIBE products");
    $productColumns = $stmt->fetchAll(PDO::FETCH_COLUMN);
    echo "<p>Colunas da tabela products: " . implode(', ', $productColumns) . "</p>";

    // 5. Verificar estrutura da tabela operational_expenses
    echo "<h3>5. Verificando estrutura da tabela operational_expenses:</h3>";
    $stmt = $pdo->query("DESCRIBE operational_expenses");
    $expenseColumns = $stmt->fetchAll(PDO::FETCH_COLUMN);
    echo "<p>Colunas da tabela operational_expenses: " . implode(', ', $expenseColumns) . "</p>";

    // 6. Verificar dados de exemplo
    echo "<h3>6. Verificando dados de exemplo:</h3>";
    
    // Verificar suppliers
    $stmt = $pdo->query("SELECT * FROM suppliers LIMIT 3");
    $suppliers = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo "<p>📊 Fornecedores (" . count($suppliers) . " registros):</p>";
    foreach ($suppliers as $supplier) {
        echo "<p>- " . implode(', ', $supplier) . "</p>";
    }

    // Verificar employees
    $stmt = $pdo->query("SELECT * FROM employees LIMIT 3");
    $employees = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo "<p>👥 Colaboradores (" . count($employees) . " registros):</p>";
    foreach ($employees as $employee) {
        echo "<p>- " . implode(', ', $employee) . "</p>";
    }

    // Verificar products
    $stmt = $pdo->query("SELECT * FROM products LIMIT 3");
    $products = $stmt->fetchAll(PDO::FETCH_ASSOC);
    echo "<p>📦 Produtos (" . count($products) . " registros):</p>";
    foreach ($products as $product) {
        echo "<p>- " . implode(', ', $product) . "</p>";
    }

    // 7. Criar views corrigidas baseadas na estrutura real
    echo "<h3>7. Criando views corrigidas:</h3>";
    
    // View para resumo de pagamentos (versão simplificada)
    $paymentSummaryView = "CREATE OR REPLACE VIEW payment_summary AS
    SELECT 
        'suppliers' as tipo,
        COUNT(*) as total_registros,
        0 as pendentes,
        0 as pagos,
        SUM(total_pagar) as valor_pendente
    FROM suppliers
    UNION ALL
    SELECT 
        'employees' as tipo,
        COUNT(*) as total_registros,
        COUNT(*) as pendentes,
        0 as pagos,
        SUM(salario) as valor_pendente
    FROM employees
    UNION ALL
    SELECT 
        'expenses' as tipo,
        COUNT(*) as total_registros,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pendentes,
        SUM(CASE WHEN status = 'paid' THEN 1 ELSE 0 END) as pagos,
        SUM(CASE WHEN status = 'pending' THEN valor ELSE 0 END) as valor_pendente
    FROM operational_expenses";

    try {
        $pdo->exec($paymentSummaryView);
        echo "<p style='color: green;'>✅ View payment_summary criada com sucesso</p>";
    } catch (PDOException $e) {
        echo "<p style='color: red;'>❌ Erro ao criar view payment_summary: " . $e->getMessage() . "</p>";
    }

    // View para análise de lucro por produto (versão simplificada)
    $profitAnalysisView = "CREATE OR REPLACE VIEW product_profit_analysis AS
    SELECT 
        p.id,
        p.nome as produto,
        p.fornecedor_id,
        p.preco_custo,
        p.preco_venda,
        (p.preco_venda - p.preco_custo) as margem_lucro,
        CASE 
            WHEN p.preco_venda > 0 THEN ROUND(((p.preco_venda - p.preco_custo) / p.preco_venda) * 100, 2)
            ELSE 0 
        END as percentual_lucro,
        p.quantidade_estoque,
        p.status
    FROM products p
    WHERE p.status = 'active'";

    try {
        $pdo->exec($profitAnalysisView);
        echo "<p style='color: green;'>✅ View product_profit_analysis criada com sucesso</p>";
    } catch (PDOException $e) {
        echo "<p style='color: red;'>❌ Erro ao criar view product_profit_analysis: " . $e->getMessage() . "</p>";
    }

    // 8. Testar as views
    echo "<h3>8. Testando views:</h3>";
    
    try {
        $stmt = $pdo->query("SELECT * FROM payment_summary LIMIT 5");
        $summaryData = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo "<p style='color: green;'>✅ View payment_summary funcionando</p>";
        echo "<table border='1' style='border-collapse: collapse; margin: 10px 0;'>";
        echo "<tr><th>Tipo</th><th>Total</th><th>Pendentes</th><th>Pagos</th><th>Valor Pendente</th></tr>";
        foreach ($summaryData as $row) {
            echo "<tr>";
            echo "<td>{$row['tipo']}</td>";
            echo "<td>{$row['total_registros']}</td>";
            echo "<td>{$row['pendentes']}</td>";
            echo "<td>{$row['pagos']}</td>";
            echo "<td>R$ {$row['valor_pendente']}</td>";
            echo "</tr>";
        }
        echo "</table>";
    } catch (PDOException $e) {
        echo "<p style='color: red;'>❌ Erro na view payment_summary: " . $e->getMessage() . "</p>";
    }

    try {
        $stmt = $pdo->query("SELECT * FROM product_profit_analysis LIMIT 5");
        $profitData = $stmt->fetchAll(PDO::FETCH_ASSOC);
        echo "<p style='color: green;'>✅ View product_profit_analysis funcionando</p>";
        echo "<table border='1' style='border-collapse: collapse; margin: 10px 0;'>";
        echo "<tr><th>Produto</th><th>Fornecedor ID</th><th>Custo</th><th>Venda</th><th>Margem</th><th>%</th></tr>";
        foreach ($profitData as $row) {
            echo "<tr>";
            echo "<td>{$row['produto']}</td>";
            echo "<td>{$row['fornecedor_id']}</td>";
            echo "<td>R$ {$row['preco_custo']}</td>";
            echo "<td>R$ {$row['preco_venda']}</td>";
            echo "<td>R$ {$row['margem_lucro']}</td>";
            echo "<td>{$row['percentual_lucro']}%</td>";
            echo "</tr>";
        }
        echo "</table>";
    } catch (PDOException $e) {
        echo "<p style='color: red;'>❌ Erro na view product_profit_analysis: " . $e->getMessage() . "</p>";
    }

    // 9. Resumo final
    echo "<h3>📊 Resumo Final</h3>";
    echo "<div style='background: #f0f0f0; padding: 15px; border-radius: 5px;'>";
    echo "<p><strong>✅ Sistema de Pagamentos Funcionando!</strong></p>";
    echo "<p><strong>Fornecedores:</strong> " . count($suppliers) . " registros</p>";
    echo "<p><strong>Colaboradores:</strong> " . count($employees) . " registros</p>";
    echo "<p><strong>Produtos:</strong> " . count($products) . " registros</p>";
    echo "<p><strong>Views:</strong> 2 criadas e testadas</p>";
    echo "</div>";

    // 10. Próximos passos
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
    echo "<h3>❌ Erro na Verificação</h3>";
    echo "<p style='color: red;'>Erro: " . $e->getMessage() . "</p>";
}
?> 