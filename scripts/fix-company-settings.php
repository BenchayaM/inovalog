<?php
// Script para corrigir configurações da empresa
require_once 'api-bridge/dbconfig.php';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "🔧 Corrigindo Configurações da Empresa\n";
    echo "=====================================\n\n";
    
    // Verificar configurações existentes
    $stmt = $pdo->prepare("SELECT * FROM system_settings WHERE chave LIKE 'company_%' ORDER BY chave");
    $stmt->execute();
    $existingSettings = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    echo "📋 Configurações existentes:\n";
    foreach ($existingSettings as $setting) {
        echo "   - {$setting['chave']}: {$setting['valor']}\n";
    }
    
    // Verificar se há duplicatas com company_company_
    $stmt = $pdo->prepare("SELECT * FROM system_settings WHERE chave LIKE 'company_company_%'");
    $stmt->execute();
    $duplicates = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    if (!empty($duplicates)) {
        echo "\n⚠️ Encontradas duplicatas com 'company_company_':\n";
        foreach ($duplicates as $dup) {
            echo "   - {$dup['chave']}: {$dup['valor']}\n";
            
            // Corrigir duplicatas - mover para chave correta
            $correctKey = str_replace('company_company_', 'company_', $dup['chave']);
            
            // Verificar se já existe a chave correta
            $stmt2 = $pdo->prepare("SELECT * FROM system_settings WHERE chave = ?");
            $stmt2->execute([$correctKey]);
            $existing = $stmt2->fetch();
            
            if (!$existing) {
                // Inserir com chave correta
                $stmt3 = $pdo->prepare("INSERT INTO system_settings (chave, valor, tipo, categoria, descricao, created_at, updated_at) VALUES (?, ?, 'string', 'company', ?, NOW(), NOW())");
                $stmt3->execute([$correctKey, $dup['valor'], "Configuração " . str_replace('company_', '', $correctKey)]);
                echo "   ✅ Corrigido: {$dup['chave']} -> {$correctKey}\n";
            } else {
                echo "   ⚠️ Chave correta já existe: {$correctKey}\n";
            }
            
            // Remover duplicata
            $stmt4 = $pdo->prepare("DELETE FROM system_settings WHERE chave = ?");
            $stmt4->execute([$dup['chave']]);
            echo "   🗑️ Removida duplicata: {$dup['chave']}\n";
        }
    }
    
    // Verificar configurações finais
    echo "\n📋 Configurações após correção:\n";
    $stmt = $pdo->prepare("SELECT * FROM system_settings WHERE chave LIKE 'company_%' ORDER BY chave");
    $stmt->execute();
    $finalSettings = $stmt->fetchAll(PDO::FETCH_ASSOC);
    
    foreach ($finalSettings as $setting) {
        echo "   - {$setting['chave']}: {$setting['valor']}\n";
    }
    
    echo "\n✅ Correção concluída!\n";
    
} catch (PDOException $e) {
    echo "❌ Erro: " . $e->getMessage() . "\n";
}
?> 