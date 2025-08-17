<?php
// Teste da API de chat de pagamentos
$baseUrl = 'http://localhost:3000';

echo "=== TESTE API PAYMENT CHAT ===\n";

// Teste 1: Verificar se a API responde
echo "1. Testando GET /api/payments/1/chat\n";
$url = $baseUrl . '/api/payments/1/chat';

$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 10);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

echo "Status: $httpCode\n";
echo "Response: $response\n\n";

// Teste 2: Tentar enviar uma mensagem
echo "2. Testando POST /api/payments/1/chat\n";
$url = $baseUrl . '/api/payments/1/chat';

$postData = json_encode([
    'message' => 'Teste de mensagem via script PHP - ' . date('H:i:s')
]);

$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $url);
curl_setopt($ch, CURLOPT_POST, true);
curl_setopt($ch, CURLOPT_POSTFIELDS, $postData);
curl_setopt($ch, CURLOPT_HTTPHEADER, [
    'Content-Type: application/json',
    'Content-Length: ' . strlen($postData)
]);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 10);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

echo "Status: $httpCode\n";
echo "Response: $response\n\n";

// Teste 3: Verificar se a mensagem foi salva
echo "3. Verificando se a mensagem foi salva\n";
$url = $baseUrl . '/api/payments/1/chat';

$ch = curl_init();
curl_setopt($ch, CURLOPT_URL, $url);
curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
curl_setopt($ch, CURLOPT_TIMEOUT, 10);

$response = curl_exec($ch);
$httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
curl_close($ch);

echo "Status: $httpCode\n";
echo "Response: $response\n\n";

echo "=== FIM DO TESTE ===\n";
?>
