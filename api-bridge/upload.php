<?php
// CORS headers para permitir requisições do frontend
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Conexão com o banco de dados
require_once __DIR__ . '/dbconfig.php';

header('Content-Type: application/json');

$response = [
    'success' => false,
    'message' => '',
    'files' => [],
    'count' => 0
];

// Verifica se foi enviado algum arquivo
if (!isset($_FILES['images']) && !isset($_FILES['files'])) {
    $response['message'] = 'Nenhum arquivo enviado.';
    echo json_encode($response);
    exit;
}

// Usa 'files' se disponível, senão usa 'images'
$files = isset($_FILES['files']) ? $_FILES['files'] : $_FILES['images'];
$productId = isset($_POST['product_id']) ? (int)$_POST['product_id'] : 0;

// Se não tiver product_id, gera um temporário para salvar a imagem
if ($productId <= 0) {
    $productId = time();
}

// Buscar o código do produto para usar no nome do arquivo
$productCode = '';
if ($productId > 0) {
    try {
        $stmt = $pdo->prepare("SELECT codigo FROM products WHERE id = ?");
        $stmt->execute([$productId]);
        $product = $stmt->fetch(PDO::FETCH_ASSOC);
        if ($product) {
            $productCode = $product['codigo'];
        }
    } catch (Exception $e) {
        // Se não conseguir buscar o código, usa o ID
        $productCode = 'PROD_' . $productId;
    }
}

// Se não tiver código do produto, usa um padrão
if (empty($productCode)) {
    $productCode = 'PROD_' . $productId;
}

$uploadDir = __DIR__ . '/uploads/products/';
$uploadUrl = '/uploads/products/';

if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0777, true);
}

$uploadedCount = 0;

// Log para debug do product_id recebido
file_put_contents('C:\\temp\\upload_debug.log', "=== NOVO UPLOAD ===\n", FILE_APPEND);
file_put_contents('C:\\temp\\upload_debug.log', "POST: " . print_r($_POST, true), FILE_APPEND);
file_put_contents('C:\\temp\\upload_debug.log', "FILES: " . print_r($_FILES, true), FILE_APPEND);
file_put_contents('C:\\temp\\upload_debug.log', "Product ID recebido: " . (isset($_POST['product_id']) ? $_POST['product_id'] : 'NÃO ENVIADO') . "\n", FILE_APPEND);
file_put_contents('C:\\temp\\upload_debug.log', "Código do produto: " . $productCode . "\n", FILE_APPEND);

for ($i = 0; $i < count($files['name']); $i++) {
    $originalName = basename($files['name'][$i]);
    $ext = pathinfo($originalName, PATHINFO_EXTENSION);
    
    // Contar quantas imagens já existem para este produto
    $imageCount = 0;
    try {
        $stmt = $pdo->prepare("SELECT COUNT(*) as count FROM product_images WHERE product_id = ?");
        $stmt->execute([$productId]);
        $result = $stmt->fetch(PDO::FETCH_ASSOC);
        $imageCount = $result['count'];
    } catch (Exception $e) {
        $imageCount = 0;
    }
    
    // Gerar nome único baseado no código do produto + sufixo numérico
    $suffix = $imageCount + 1;
    $uniqueName = $productCode . '_' . $suffix . '.' . $ext;
    
    // Verificar se o arquivo já existe e incrementar o sufixo se necessário
    $counter = 1;
    while (file_exists($uploadDir . $uniqueName)) {
        $uniqueName = $productCode . '_' . ($suffix + $counter) . '.' . $ext;
        $counter++;
    }
    
    $filePath = $uploadDir . $uniqueName;
    $webPath = $uploadUrl . $uniqueName;

    if (move_uploaded_file($files['tmp_name'][$i], $filePath)) {
        $stmt = $pdo->prepare("INSERT INTO product_images (
            product_id, filename, original_name, file_path, file_size, mime_type, is_primary, alt_text, ordem, ativo, created_at, updated_at
        ) VALUES (
            :product_id, :filename, :original_name, :file_path, :file_size, :mime_type, 0, NULL, :ordem, 1, NOW(), NOW()
        )");

        $stmt->execute([
            ':product_id'     => $productId,
            ':filename'       => $uniqueName,
            ':original_name'  => $originalName,
            ':file_path'      => $webPath,
            ':file_size'      => $files['size'][$i],
            ':mime_type'      => $files['type'][$i],
            ':ordem'          => $imageCount + 1
        ]);

        // Atualizar a imagem principal do produto (apenas se for a primeira imagem)
        if ($imageCount == 0) {
            $updateStmt = $pdo->prepare("UPDATE products SET imagem_url = :imagem_url, tem_imagens = 1 WHERE id = :product_id");
            $updateStmt->execute([
                ':imagem_url' => $webPath,
                ':product_id' => $productId,
            ]);
            if ($updateStmt->errorCode() !== '00000') {
                file_put_contents('C:\\temp\\upload_debug.log', "Erro SQL UPDATE: " . print_r($updateStmt->errorInfo(), true), FILE_APPEND);
            }
        }

        $response['files'][] = [
            'original_name' => $originalName,
            'saved_name'    => $uniqueName,
            'size'          => $files['size'][$i],
            'type'          => $files['type'][$i],
            'url'           => $webPath,
            'full_url'      => $_SERVER['REQUEST_SCHEME'] . '://' . $_SERVER['HTTP_HOST'] . $webPath
        ];

        $uploadedCount++;
    }
}

if ($uploadedCount > 0) {
    $response['success'] = true;
    $response['message'] = "$uploadedCount arquivo(s) enviado(s) com sucesso";
    $response['count'] = $uploadedCount;
} else {
    $response['message'] = 'Nenhum arquivo foi salvo.';
}

echo json_encode($response);
