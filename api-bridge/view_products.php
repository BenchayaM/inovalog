<?php
header('Content-Type: application/json');
require_once 'dbconfig.php';

try {
    // Consulta todos os produtos
    $stmt = $pdo->prepare("SELECT * FROM products ORDER BY id DESC");
    $stmt->execute();
    $products = $stmt->fetchAll(PDO::FETCH_ASSOC);

    $result = [];

    foreach ($products as $product) {
        // Busca as imagens associadas a cada produto
        $stmtImg = $pdo->prepare("SELECT * FROM product_images WHERE product_id = :product_id");
        $stmtImg->execute([':product_id' => $product['id']]);
        $images = $stmtImg->fetchAll(PDO::FETCH_ASSOC);

        // Adiciona as imagens no array do produto
        $product['images'] = [];

        foreach ($images as $img) {
            $product['images'][] = [
                'filename' => $img['filename'],
                'original_name' => $img['original_name'],
                'url' => $img['file_path'],
                'full_url' => $_SERVER['REQUEST_SCHEME'] . '://' . $_SERVER['HTTP_HOST'] . $img['file_path'],
                'is_primary' => $img['is_primary']
            ];
        }

        $result[] = $product;
    }

    echo json_encode([
        'success' => true,
        'count' => count($result),
        'products' => $result
    ], JSON_UNESCAPED_SLASHES | JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);

} catch (PDOException $e) {
    echo json_encode([
        'success' => false,
        'message' => 'Erro na consulta: ' . $e->getMessage()
    ]);
}
