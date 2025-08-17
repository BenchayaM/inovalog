<?php
// Script para configurar o sistema de backup real
require_once '../api-bridge/dbconfig.php';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "<h2>🔧 Configurando Sistema de Backup Real</h2>";
    
    // 1. Criar tabela system_backups se não existir
    echo "<h3>1. Criando tabela system_backups:</h3>";
    $sql = "
    CREATE TABLE IF NOT EXISTS system_backups (
        id INT AUTO_INCREMENT PRIMARY KEY,
        backup_date DATE NOT NULL,
        backup_time TIME NOT NULL,
        backup_type ENUM('Manual', 'Automático') NOT NULL,
        status ENUM('success', 'error', 'pending') NOT NULL,
        file_size VARCHAR(20) DEFAULT NULL,
        duration VARCHAR(20) DEFAULT NULL,
        file_path VARCHAR(500) DEFAULT NULL,
        error_message TEXT DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    ";
    
    $pdo->exec($sql);
    echo "<p style='color: green;'>✅ Tabela system_backups criada/verificada</p>";
    
    // 2. Inserir configurações padrão de backup
    echo "<h3>2. Configurando configurações padrão:</h3>";
    
    $settings = [
        ['backup_auto', '1', 'boolean', 'backup', 'Backup automático ativo'],
        ['backup_frequency', 'daily', 'string', 'backup', 'Frequência do backup'],
        ['backup_time', '02:00', 'string', 'backup', 'Horário do backup automático'],
        ['backup_retention_days', '30', 'integer', 'backup', 'Dias de retenção dos backups'],
        ['backup_include_files', '1', 'boolean', 'backup', 'Incluir arquivos no backup'],
        ['backup_include_database', '1', 'boolean', 'backup', 'Incluir banco de dados no backup']
    ];
    
    foreach ($settings as $setting) {
        $stmt = $pdo->prepare("
            INSERT INTO system_settings (chave, valor, tipo, categoria, descricao, created_at, updated_at) 
            VALUES (?, ?, ?, ?, ?, NOW(), NOW()) 
            ON DUPLICATE KEY UPDATE 
            valor = VALUES(valor), 
            updated_at = NOW()
        ");
        $stmt->execute($setting);
    }
    
    echo "<p style='color: green;'>✅ Configurações padrão inseridas</p>";
    
    // 3. Criar diretório de backups
    echo "<h3>3. Criando diretório de backups:</h3>";
    $backupDir = __DIR__ . '/../backups';
    if (!is_dir($backupDir)) {
        mkdir($backupDir, 0755, true);
        echo "<p style='color: green;'>✅ Diretório de backups criado: {$backupDir}</p>";
    } else {
        echo "<p style='color: blue;'>ℹ️ Diretório de backups já existe</p>";
    }
    
    // 4. Inserir alguns backups de exemplo
    echo "<h3>4. Inserindo backups de exemplo:</h3>";
    
    $sampleBackups = [
        ['2024-01-15', '02:00', 'Automático', 'success', '245 MB', '3m 45s'],
        ['2024-01-14', '02:00', 'Automático', 'success', '243 MB', '3m 32s'],
        ['2024-01-13', '14:30', 'Manual', 'success', '241 MB', '3m 28s'],
        ['2024-01-13', '02:00', 'Automático', 'error', NULL, '1m 15s'],
        ['2024-01-12', '02:00', 'Automático', 'success', '239 MB', '3m 41s']
    ];
    
    foreach ($sampleBackups as $backup) {
        $stmt = $pdo->prepare("
            INSERT INTO system_backups (backup_date, backup_time, backup_type, status, file_size, duration, created_at) 
            VALUES (?, ?, ?, ?, ?, ?, NOW())
        ");
        $stmt->execute($backup);
    }
    
    echo "<p style='color: green;'>✅ Backups de exemplo inseridos</p>";
    
    // 5. Verificar estrutura final
    echo "<h3>5. Verificação final:</h3>";
    
    $stmt = $pdo->prepare("SELECT COUNT(*) as total FROM system_backups");
    $stmt->execute();
    $totalBackups = $stmt->fetch(PDO::FETCH_ASSOC);
    
    $stmt = $pdo->prepare("SELECT COUNT(*) as total FROM system_settings WHERE chave LIKE 'backup_%'");
    $stmt->execute();
    $totalSettings = $stmt->fetch(PDO::FETCH_ASSOC);
    
    echo "<ul>";
    echo "<li><strong>Backups registrados:</strong> {$totalBackups['total']}</li>";
    echo "<li><strong>Configurações de backup:</strong> {$totalSettings['total']}</li>";
    echo "<li><strong>Diretório de backups:</strong> " . (is_dir($backupDir) ? 'Criado' : 'Erro') . "</li>";
    echo "</ul>";
    
    echo "<h3>✅ Sistema de backup configurado com sucesso!</h3>";
    echo "<p>🎯 Agora o sistema de backup está pronto para funcionar com backups reais do banco de dados.</p>";
    
} catch (PDOException $e) {
    echo "<p style='color: red;'>❌ Erro: " . $e->getMessage() . "</p>";
}
?> 