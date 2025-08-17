<?php
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: https://www.inova-log.com');
header('Access-Control-Allow-Methods: GET, POST, PUT, DELETE');
header('Access-Control-Allow-Headers: Content-Type');

// Configuração do banco local
$host = 'localhost';
$dbname = 'inovalog_db';
$username = 'inovalog_gb';
$password = 'sua_senha_aqui';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$dbname;charset=utf8mb4", $username, $password);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    $method = $_SERVER['REQUEST_METHOD'];
    $path = $_GET['path'] ?? '';
    
    switch ($path) {
        case 'test-connection':
            echo json_encode([
                'success' => true,
                'message' => 'Conexão estabelecida via API Bridge',
                'timestamp' => date('c')
            ]);
            break;
            
        case 'tables':
            $stmt = $pdo->query("SHOW TABLES");
            $tables = $stmt->fetchAll(PDO::FETCH_COLUMN);
            echo json_encode([
                'success' => true,
                'tables' => $tables,
                'count' => count($tables)
            ]);
            break;
            
        case 'products':
            if ($method === 'GET') {
                $stmt = $pdo->query("SELECT * FROM products LIMIT 10");
                $products = $stmt->fetchAll(PDO::FETCH_ASSOC);
                echo json_encode(['success' => true, 'data' => $products]);
            }
            break;
            
        default:
            echo json_encode(['error' => 'Endpoint não encontrado']);
    }
    
} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'error' => 'Erro de conexão: ' . $e->getMessage()
    ]);
}
?>
