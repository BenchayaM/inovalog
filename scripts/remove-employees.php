<?php
/**
 * Script para remover colaboradores do banco de dados
 */

echo "🗑️ Removendo Colaboradores do Banco de Dados\n";
echo "==========================================\n\n";

try {
    $pdo = new PDO("mysql:host=localhost;dbname=inovalog_db", "root", "");
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    echo "✅ Conectado ao banco de dados\n\n";
} catch (PDOException $e) {
    echo "❌ Erro de conexão: " . $e->getMessage() . "\n";
    exit;
}

// Verificar colaboradores existentes
echo "📋 Colaboradores existentes:\n";
$stmt = $pdo->query("SELECT * FROM employees");
$employees = $stmt->fetchAll(PDO::FETCH_ASSOC);

if (empty($employees)) {
    echo "  - Nenhum colaborador encontrado\n";
} else {
    foreach ($employees as $employee) {
        echo "  - ID: " . $employee['id'] . " | Nome: " . $employee['nome'] . 
             " | Cargo: " . $employee['cargo'] . " | Salário: R$ " . number_format($employee['salario'], 2, ',', '.') . "\n";
    }
}

echo "\n⚠️ ATENÇÃO: Esta ação irá remover TODOS os colaboradores!\n";
echo "Deseja continuar? (Digite 'SIM' para confirmar): ";
$handle = fopen("php://stdin", "r");
$confirmation = trim(fgets($handle));
fclose($handle);

if (strtoupper($confirmation) !== 'SIM') {
    echo "❌ Operação cancelada pelo usuário\n";
    exit;
}

// Remover todos os colaboradores
echo "\n🗑️ Removendo colaboradores...\n";
try {
    $stmt = $pdo->prepare("DELETE FROM employees");
    $stmt->execute();
    $deletedCount = $stmt->rowCount();
    
    echo "✅ " . $deletedCount . " colaborador(es) removido(s) com sucesso!\n";
} catch (PDOException $e) {
    echo "❌ Erro ao remover colaboradores: " . $e->getMessage() . "\n";
}

// Verificar se foram removidos
echo "\n📋 Verificação pós-remoção:\n";
$stmt = $pdo->query("SELECT COUNT(*) as total FROM employees");
$result = $stmt->fetch(PDO::FETCH_ASSOC);

if ($result['total'] == 0) {
    echo "✅ Todos os colaboradores foram removidos com sucesso!\n";
} else {
    echo "⚠️ Ainda existem " . $result['total'] . " colaborador(es) no banco\n";
}

echo "\n✅ Operação concluída!\n";
echo "💡 Agora você pode focar apenas no cálculo de fornecedores\n";
?> 