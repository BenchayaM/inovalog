<?php
// Configuração básica
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Função para calcular preço personalizado
function calculatePersonalizedPrice($basePrice, $categoryName, $rules) {
    $totalPercentage = 0;
    
    foreach ($rules as $rule) {
        if ($rule['categoria'] === $categoryName || $rule['categoria'] === 'Todos os Produtos') {
            if ($rule['tipo'] === 'desconto') {
                $totalPercentage -= $rule['percentual'];
            } else {
                $totalPercentage += $rule['percentual'];
            }
        }
    }
    
    $finalPrice = $basePrice * (1 + $totalPercentage / 100);
    return max(0, $finalPrice);
}

// Configuração do banco
$host = 'localhost';
$dbname = 'inovalog_db';
$username = 'root';
$password = '';

try {
    // Conexão com banco
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    // Query simples para buscar todos os pedidos
$query = "
SELECT 
  o.id AS order_id,
  o.customer_id,
  o.numero AS order_number,
  c.nome AS cliente_nome,
  o.status_pedido,
  o.status_finalizado,
            COALESCE((SELECT SUM(valor_pago) FROM customer_payments WHERE order_id = o.id), 0) AS valor_pago
FROM orders o
LEFT JOIN customers c ON c.id = o.customer_id
ORDER BY o.id DESC
";

    $stmt = $pdo->query($query);
    $rows = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    // Processar cada pedido
    $result = [];
    foreach ($rows as $row) {
        // Calcular SEMPRE pelo que está gravado (sem regras/personalização)
        $valorQuery = "
            SELECT 
                COALESCE((SELECT SUM(valor_total) FROM order_items WHERE order_id = ?), 0) +
                COALESCE((SELECT SUM(valor * quantidade) FROM order_services WHERE order_id = ?), 0) AS valor_total
        ";
        $valorStmt = $pdo->prepare($valorQuery);
        $valorStmt->execute([$row['order_id'], $row['order_id']]);
        $valorTotal = $valorStmt->fetchColumn();
        
        // Calcular valores derivados
        $valorPago = floatval($row['valor_pago']);
        $valorRestante = $valorTotal - $valorPago;
        
        // Determinar status
        if ($valorPago == 0) {
            $status = 'pendente';
        } elseif ($valorPago >= $valorTotal) {
            $status = 'pago';
        } else {
            $status = 'parcial';
        }
        
        // Buscar proforma
        $proformaQuery = "SELECT id, numero FROM proforma_invoices WHERE order_id = ? ORDER BY id DESC LIMIT 1";
        $proformaStmt = $pdo->prepare($proformaQuery);
        $proformaStmt->execute([$row['order_id']]);
        $proforma = $proformaStmt->fetch();
        
        // Montar resultado
        $result[] = [
            'order_id' => $row['order_id'],
            'customer_id' => $row['customer_id'],
            'order_number' => $row['order_number'],
            'cliente_nome' => $row['cliente_nome'],
            'status_pedido' => $row['status_pedido'],
            'status_finalizado' => $row['status_finalizado'],
            'valor_pago' => $valorPago,
            'valor_pedido' => $valorTotal,
            'valor_restante' => $valorRestante,
            'status' => $status,
            'valor_credito' => max(0, $valorPago - $valorTotal),
            'proforma_id' => $proforma ? $proforma['id'] : null,
            'proforma_numero' => $proforma ? $proforma['numero'] : null,
            'valor_proforma' => 0 // Simplificado por enquanto
        ];
    }
    
    // Retornar resultado
    echo json_encode([
        'success' => true,
        'data' => $result
    ]);
    
} catch (Exception $e) {
    // Retornar erro
    http_response_code(500);
    echo json_encode([
        'success' => false,
        'error' => 'Erro interno: ' . $e->getMessage()
    ]);
}
?> 