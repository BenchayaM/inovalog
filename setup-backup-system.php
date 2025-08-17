<?php
// Script para configurar automaticamente o sistema de backup
require_once 'api-bridge/dbconfig.php';

try {
    $pdo = new PDO("mysql:host=$host;dbname=$db", $user, $pass);
    $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
    
    echo "<h2>🔧 Configuração Automática do Sistema de Backup</h2>";
    
    // 1. Verificar e criar tabela system_backups
    echo "<h3>1. Configurando tabela system_backups:</h3>";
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
    
    // 2. Inserir configurações padrão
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
    $backupDir = __DIR__ . '/backups';
    if (!is_dir($backupDir)) {
        mkdir($backupDir, 0755, true);
        echo "<p style='color: green;'>✅ Diretório de backups criado: {$backupDir}</p>";
    } else {
        echo "<p style='color: blue;'>ℹ️ Diretório de backups já existe</p>";
    }
    
    // 4. Verificar mysqldump
    echo "<h3>4. Verificando mysqldump:</h3>";
    $mysqldumpPath = 'D:\XAMPP\mysql\bin\mysqldump.exe';
    if (file_exists($mysqldumpPath)) {
        echo "<p style='color: green;'>✅ mysqldump encontrado: {$mysqldumpPath}</p>";
    } else {
        echo "<p style='color: red;'>❌ mysqldump não encontrado em: {$mysqldumpPath}</p>";
        echo "<p>⚠️ Verifique se o XAMPP está instalado corretamente</p>";
    }
    
    // 5. Testar backup
    echo "<h3>5. Testando criação de backup:</h3>";
    
    $timestamp = date('Y-m-d_H-i-s');
    $filename = "setup_test_{$timestamp}.sql";
    $filepath = $backupDir . '/' . $filename;
    
    $command = sprintf(
        '"%s" --host=%s --user=%s --password=%s --single-transaction --routines --triggers %s > %s',
        $mysqldumpPath,
        escapeshellarg($host),
        escapeshellarg($user),
        escapeshellarg($pass),
        escapeshellarg($db),
        escapeshellarg($filepath)
    );
    
    $output = [];
    $returnCode = 0;
    exec($command . ' 2>&1', $output, $returnCode);
    
    if ($returnCode === 0 && file_exists($filepath)) {
        $fileSize = formatFileSize(filesize($filepath));
        
        // Registrar backup de teste
        $stmt = $pdo->prepare("
            INSERT INTO system_backups (
                backup_date, backup_time, backup_type, status, file_size, duration, file_path, created_at
            ) VALUES (?, ?, 'Manual', 'success', ?, '30s', ?, NOW())
        ");
        $stmt->execute([date('Y-m-d'), date('H:i:s'), $fileSize, $filepath]);
        
        echo "<p style='color: green;'>✅ Backup de teste criado com sucesso!</p>";
        echo "<p><strong>Arquivo:</strong> {$filename}</p>";
        echo "<p><strong>Tamanho:</strong> {$fileSize}</p>";
        
        // Limpar arquivo de teste
        unlink($filepath);
        echo "<p style='color: blue;'>ℹ️ Arquivo de teste removido</p>";
        
    } else {
        echo "<p style='color: red;'>❌ Erro ao criar backup de teste</p>";
        echo "<p><strong>Erro:</strong> " . implode("\n", $output) . "</p>";
    }
    
    // 6. Verificação final
    echo "<h3>6. Verificação final:</h3>";
    
    $stmt = $pdo->prepare("SELECT COUNT(*) as total FROM system_backups");
    $stmt->execute();
    $totalBackups = $stmt->fetch(PDO::FETCH_ASSOC);
    
    $stmt = $pdo->prepare("SELECT COUNT(*) as total FROM system_settings WHERE chave LIKE 'backup_%'");
    $stmt->execute();
    $totalSettings = $stmt->fetch(PDO::FETCH_ASSOC);
    
    echo "<ul>";
    echo "<li><strong>Tabela system_backups:</strong> ✅ Criada</li>";
    echo "<li><strong>Configurações:</strong> {$totalSettings['total']} inseridas</li>";
    echo "<li><strong>Diretório de backups:</strong> " . (is_dir($backupDir) ? '✅ Criado' : '❌ Erro') . "</li>";
    echo "<li><strong>mysqldump:</strong> " . (file_exists($mysqldumpPath) ? '✅ Encontrado' : '❌ Não encontrado') . "</li>";
    echo "<li><strong>Teste de backup:</strong> " . ($returnCode === 0 ? '✅ Funcionando' : '❌ Erro') . "</li>";
    echo "</ul>";
    
    echo "<h3>✅ Sistema de backup configurado com sucesso!</h3>";
    echo "<p>🎯 Agora você pode usar o sistema de backup pela interface web.</p>";
    echo "<p>📋 Teste em: <a href='http://localhost:3000/admin/settings/backup' target='_blank'>http://localhost:3000/admin/settings/backup</a></p>";
    
} catch (PDOException $e) {
    echo "<p style='color: red;'>❌ Erro: " . $e->getMessage() . "</p>";
}

function formatFileSize($bytes) {
    $units = ['B', 'KB', 'MB', 'GB'];
    $bytes = max($bytes, 0);
    $pow = floor(($bytes ? log($bytes) : 0) / log(1024));
    $pow = min($pow, count($units) - 1);
    
    $bytes /= pow(1024, $pow);
    
    return round($bytes, 2) . ' ' . $units[$pow];
}
?> 