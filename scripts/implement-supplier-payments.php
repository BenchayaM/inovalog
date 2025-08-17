<?php
/**
 * Script para implementar cálculo automático de pagamentos aos fornecedores
 * usando o relacionamento existente (product_id)
 */

echo "🚀 Implementando Sistema de Pagamentos aos Fornecedores\n";
echo "======================================================\n\n";

try {
    $pdo = new PDO("mysql:host=localhost;dbname=inovalog_db", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "✅ Conectado ao banco de dados\n\n";
} catch (PDOException $e) {
    echo "❌ Erro de conexão: " . $e->getMessage() . "\n";
    exit;
}

// 1. Inserir fornecedores de exemplo se não existirem
echo "📋 Verificando fornecedores...\n";
$stmt = $pdo->query("SELECT COUNT(*) FROM suppliers");
$supplierCount = $stmt->fetchColumn();

if ($supplierCount == 0) {
    echo "📋 Inserindo fornecedores de exemplo...\n";
    $pdo->exec("INSERT INTO suppliers (nome_empresa, email, telefone, ativo) VALUES
                ('Fornecedor A', 'fornecedor_a@email.com', '+55 11 1234-5678', 1),
                ('Fornecedor B', 'fornecedor_b@email.com', '+55 11 8765-4321', 1)");
    echo "✅ Fornecedores inseridos\n";
} else {
    echo "✅ Fornecedores já existem\n";
}

// 2. Atualizar produtos com fornecedores
echo "📋 Atualizando produtos com fornecedores...\n";
$pdo->exec("UPDATE products SET fornecedor_id = 1 WHERE fornecedor_id IS NULL");
echo "✅ Produtos atualizados\n";

// 3. Criar view para pagamentos pendentes aos fornecedores
echo "📋 Criando view supplier_pending_payments...\n";
$pdo->exec("CREATE OR REPLACE VIEW supplier_pending_payments AS
            SELECT 
                s.id as supplier_id,
                s.nome_empresa as supplier_name,
                s.email as supplier_email,
                COUNT(DISTINCT oi.order_id) as total_orders,
                COUNT(oi.id) as total_items,
                SUM(p.preco_custo * oi.quantidade) as total_payable,
                SUM(oi.valor_total) as total_revenue,
                (SUM(oi.valor_total) - SUM(p.preco_custo * oi.quantidade)) as total_profit
            FROM suppliers s
            LEFT JOIN products p ON s.id = p.fornecedor_id
            LEFT JOIN order_items oi ON p.id = oi.product_id
            LEFT JOIN orders o ON oi.order_id = o.id
            WHERE s.ativo = 1 
                AND p.fornecedor_id IS NOT NULL
                AND o.status IN ('approved', 'in_production', 'shipped', 'delivered')
            GROUP BY s.id, s.nome_empresa, s.email");
echo "✅ View supplier_pending_payments criada\n";

// 4. Criar view para resumo de pagamentos
echo "📋 Criando view payment_summary_real...\n";
$pdo->exec("CREATE OR REPLACE VIEW payment_summary_real AS
            SELECT 
                'suppliers' as type,
                COUNT(*) as count,
                SUM(total_payable) as total_payable,
                SUM(total_revenue) as total_revenue,
                SUM(total_profit) as total_profit
            FROM supplier_pending_payments
            UNION ALL
            SELECT 
                'employees' as type,
                COUNT(*) as count,
                SUM(salario) as total_payable,
                0 as total_revenue,
                0 as total_profit
            FROM employees 
            WHERE status = 'active'
            UNION ALL
            SELECT 
                'expenses' as type,
                COUNT(*) as count,
                SUM(valor) as total_payable,
                0 as total_revenue,
                0 as total_profit
            FROM operational_expenses 
            WHERE status = 'pending'");
echo "✅ View payment_summary_real criada\n";

// 5. Criar view para detalhes dos pagamentos
echo "📋 Criando view supplier_payment_details...\n";
$pdo->exec("CREATE OR REPLACE VIEW supplier_payment_details AS
            SELECT 
                s.id as supplier_id,
                s.nome_empresa as supplier_name,
                s.email as supplier_email,
                p.nome as product_name,
                p.preco_custo as product_cost,
                oi.quantidade as quantity,
                (p.preco_custo * oi.quantidade) as total_cost,
                oi.valor_total as total_revenue,
                (oi.valor_total - (p.preco_custo * oi.quantidade)) as profit,
                o.id as order_id,
                o.status as order_status,
                o.created_at as order_date
            FROM suppliers s
            JOIN products p ON s.id = p.fornecedor_id
            JOIN order_items oi ON p.id = oi.product_id
            JOIN orders o ON oi.order_id = o.id
            WHERE s.ativo = 1 
                AND p.fornecedor_id IS NOT NULL
                AND o.status IN ('approved', 'in_production', 'shipped', 'delivered')
            ORDER BY s.nome_empresa, o.created_at DESC");
echo "✅ View supplier_payment_details criada\n";

// 6. Verificar resultados
echo "\n📊 Verificando resultados...\n";

// Verificar fornecedores
$stmt = $pdo->query("SELECT * FROM suppliers WHERE ativo = 1");
$suppliers = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo "📋 Fornecedores:\n";
foreach ($suppliers as $supplier) {
    echo "  - " . $supplier['nome_empresa'] . " (ID: " . $supplier['id'] . ")\n";
}

// Verificar produtos com fornecedores
$stmt = $pdo->query("SELECT p.nome, p.preco_custo, s.nome_empresa 
                     FROM products p 
                     JOIN suppliers s ON p.fornecedor_id = s.id 
                     WHERE p.fornecedor_id IS NOT NULL");
$products = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo "\n📋 Produtos com Fornecedores:\n";
foreach ($products as $product) {
    echo "  - " . $product['nome'] . " (Custo: R$ " . number_format($product['preco_custo'], 2, ',', '.') . ") - " . $product['nome_empresa'] . "\n";
}

// Verificar pagamentos pendentes
$stmt = $pdo->query("SELECT * FROM supplier_pending_payments");
$pendingPayments = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo "\n📋 Pagamentos Pendentes aos Fornecedores:\n";
if (empty($pendingPayments)) {
    echo "  - Nenhum pagamento pendente (sem pedidos aprovados)\n";
} else {
    foreach ($pendingPayments as $payment) {
        echo "  - " . $payment['supplier_name'] . ": R$ " . number_format($payment['total_payable'], 2, ',', '.') . "\n";
        echo "    Pedidos: " . $payment['total_orders'] . " | Itens: " . $payment['total_items'] . "\n";
    }
}

// Verificar resumo de pagamentos
$stmt = $pdo->query("SELECT * FROM payment_summary_real");
$summary = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo "\n📊 Resumo de Pagamentos:\n";
foreach ($summary as $item) {
    echo "  - " . ucfirst($item['type']) . ": R$ " . number_format($item['total_payable'], 2, ',', '.') . "\n";
}

// Calcular total geral
$totalGeral = array_sum(array_column($summary, 'total_payable'));
echo "\n💰 TOTAL GERAL: R$ " . number_format($totalGeral, 2, ',', '.') . "\n";

echo "\n✅ Sistema de pagamentos aos fornecedores implementado com sucesso!\n";
echo "🚀 Agora a API pode usar dados reais para calcular os pagamentos.\n";
?> 