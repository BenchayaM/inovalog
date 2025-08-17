
<?php
// Ativar exibição e log de erros
ini_set('display_errors', 1);
ini_set('log_errors', 1);
ini_set('error_log', __DIR__ . '/php-error.log');
error_reporting(E_ALL);

// Cabeçalhos CORS e JSON
header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// Funções auxiliares
function getUploadDir() {
    return __DIR__ . '/uploads/products/';
}

function getUploadUrlPath() {
    return '/Inovalog/api-bridge/uploads/products/';
}

function sendResponse($data, $statusCode = 200) {
    http_response_code($statusCode);
    echo json_encode($data, JSON_PRETTY_PRINT);
    exit();
}

try {
    $action = $_GET['action'] ?? ($_POST['action'] ?? 'unknown');

    if ($action === 'upload') {
        if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
            sendResponse([
                "success" => false,
                "message" => "Apenas POST é permitido para upload",
                "files_received" => array_keys($_FILES ?? []),
                "post_data" => $_POST,
                "get_data" => $_GET,
            ], 405);
        }

        $uploadDir = getUploadDir();
        $uploadUrl = getUploadUrlPath();

        if (!is_dir($uploadDir)) {
            mkdir($uploadDir, 0755, true);
        }

        // Receber arquivos enviados como images[]
        $files = $_FILES['images'] ?? null;
        if (!$files) {
            sendResponse(["success" => false, "message" => "Nenhum arquivo enviado"]);
        }

        // Normalizar para múltiplos arquivos
        if (!is_array($files['name'])) {
            $files = [
                "name" => [$files['name']],
                "type" => [$files['type']],
                "tmp_name" => [$files['tmp_name']],
                "error" => [$files['error']],
                "size" => [$files['size']],
            ];
        }

        $uploaded = [];

        for ($i = 0; $i < count($files['name']); $i++) {
            $tmp = $files['tmp_name'][$i];
            $name = basename($files['name'][$i]);
            $error = $files['error'][$i];

            // Verificar erro de upload
            if ($error !== UPLOAD_ERR_OK) {
                error_log("❌ Erro no upload de $name - Código: $error");
                continue;
            }

            $ext = pathinfo($name, PATHINFO_EXTENSION);
            $newName = 'product_' . time() . '_' . uniqid() . '.' . $ext;
            $path = $uploadDir . $newName;

            // Salvar imagem
            if (move_uploaded_file($tmp, $path)) {
                $uploaded[] = [
                    'original_name' => $name,
                    'saved_name' => $newName,
                    'type' => mime_content_type($path),
                    'url' => $uploadUrl . $newName,
                    'full_url' => 'http://' . $_SERVER['HTTP_HOST'] . $uploadUrl . $newName
                ];
            } else {
                error_log("❌ Falha ao mover $name");
                error_log("→ TMP: $tmp");
                error_log("→ DESTINO: $path");
                error_log("→ Permissão da pasta: " . substr(sprintf('%o', fileperms(dirname($path))), -4));
            }
        }

        if (count($uploaded) === 0) {
            sendResponse(["success" => false, "message" => "Nenhum arquivo salvo"]);
        }

        sendResponse([
            "success" => true,
            "message" => "Upload concluído",
            "files" => $uploaded
        ]);
    }

    if ($action === 'status') {
        sendResponse([
            'success' => true,
            'message' => 'API funcionando!',
            'uploads_path' => getUploadDir(),
            'url_base' => getUploadUrlPath(),
        ]);
    }

    // Ação desconhecida
    sendResponse([
        'success' => false,
        'message' => "Ação não reconhecida: $action.",
        'available_actions' => ['status', 'upload'],
        'method' => $_SERVER['REQUEST_METHOD'],
        'get_params' => $_GET,
        'post_params' => $_POST
    ]);
} catch (Exception $e) {
    sendResponse([
        'success' => false,
        'message' => "Erro: " . $e->getMessage()
    ], 500);
}
