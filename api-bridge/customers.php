<?php
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
header('Content-Type: application/json');
require_once 'dbconfig.php';

try {
    $stmt = $pdo->query("SELECT id, nome, email FROM customers ORDER BY nome");
    $customers = $stmt->fetchAll();
    echo json_encode(['success' => true, 'data' => $customers]);
} catch (Exception $e) {
    echo json_encode(['success' => false, 'error' => $e->getMessage()]);
}
?> 