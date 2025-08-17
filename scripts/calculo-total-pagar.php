<?php
/**
 * Script para mostrar como está sendo calculado o Total a Pagar
 */

echo "🧮 Cálculo do Total a Pagar\n";
echo "===========================\n\n";

// Conectar ao banco de dados
try {
    $pdo = new PDO("mysql:host=localhost;dbname=inovalog_db", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "✅ Conectado ao banco de dados\n\n";
} catch (PDOException $e) {
    echo "❌ Erro de conexão: " . $e->getMessage() . "\n";
    exit;
}

// Buscar dados dos colaboradores
$stmt = $pdo->query("SELECT id, nome, salario FROM employees WHERE status = 'active'");
$employees = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo "👥 Colaboradores:\n";
$totalPayableEmployees = 0;
foreach ($employees as $employee) {
    $salary = floatval($employee['salario']);
    $totalPayableEmployees += $salary;
    echo "  - {$employee['nome']}: R$ " . number_format($salary, 2, ',', '.') . "\n";
}
echo "  Total a pagar colaboradores: R$ " . number_format($totalPayableEmployees, 2, ',', '.') . "\n\n";

// Buscar dados das despesas operacionais
$stmt = $pdo->query("SELECT id, descricao, valor FROM operational_expenses");
$expenses = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo "💰 Despesas Operacionais:\n";
$totalOperationalExpenses = 0;
foreach ($expenses as $expense) {
    $amount = floatval($expense['valor']);
    $totalOperationalExpenses += $amount;
    echo "  - {$expense['descricao']}: R$ " . number_format($amount, 2, ',', '.') . "\n";
}
echo "  Total despesas operacionais: R$ " . number_format($totalOperationalExpenses, 2, ',', '.') . "\n\n";

// Buscar dados dos fornecedores (por enquanto é 0)
$stmt = $pdo->query("SELECT id, nome_empresa FROM suppliers WHERE ativo = 1");
$suppliers = $stmt->fetchAll(PDO::FETCH_ASSOC);

echo "🏢 Fornecedores:\n";
$totalPayableSuppliers = 0; // Por enquanto é 0
foreach ($suppliers as $supplier) {
    echo "  - {$supplier['nome_empresa']}: R$ 0,00 (sem pagamentos pendentes)\n";
}
echo "  Total a pagar fornecedores: R$ " . number_format($totalPayableSuppliers, 2, ',', '.') . "\n\n";

// Calcular total geral
$totalGeral = $totalPayableSuppliers + $totalPayableEmployees + $totalOperationalExpenses;

echo "🧮 CÁLCULO FINAL:\n";
echo "==================\n";
echo "Total a pagar fornecedores: R$ " . number_format($totalPayableSuppliers, 2, ',', '.') . "\n";
echo "Total a pagar colaboradores: R$ " . number_format($totalPayableEmployees, 2, ',', '.') . "\n";
echo "Total despesas operacionais: R$ " . number_format($totalOperationalExpenses, 2, ',', '.') . "\n";
echo "----------------------------------------\n";
echo "TOTAL GERAL: R$ " . number_format($totalGeral, 2, ',', '.') . "\n\n";

echo "📊 Fórmula usada no frontend:\n";
echo "summary.total_payable_suppliers + summary.total_payable_employees + summary.total_operational_expenses\n";
echo "= {$totalPayableSuppliers} + {$totalPayableEmployees} + {$totalOperationalExpenses}\n";
echo "= {$totalGeral}\n\n";

echo "✅ Este valor aparece no card 'Total a Pagar' da página de Pagamentos e Despesas!\n";
?> 