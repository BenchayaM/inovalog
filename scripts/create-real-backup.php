<?php
// Script para criar backup real do banco de dados
require_once '../api-bridge/dbconfig.php';

class DatabaseBackup {
    private $host;
    private $user;
    private $pass;
    private $db;
    private $backupDir;
    
    public function __construct($host, $user, $pass, $db) {
        $this->host = $host;
        $this->user = $user;
        $this->pass = $pass;
        $this->db = $db;
        $this->backupDir = __DIR__ . '/../backups';
        
        // Criar diretório se não existir
        if (!is_dir($this->backupDir)) {
            mkdir($this->backupDir, 0755, true);
        }
    }
    
    public function createBackup($type = 'Manual') {
        $startTime = microtime(true);
        $backupDate = date('Y-m-d');
        $backupTime = date('H:i:s');
        $timestamp = date('Y-m-d_H-i-s');
        $filename = "backup_{$this->db}_{$timestamp}.sql";
        $filepath = $this->backupDir . '/' . $filename;
        
        try {
                    // Comando mysqldump com caminho completo do XAMPP
        $mysqldumpPath = 'D:\XAMPP\mysql\bin\mysqldump.exe';
        $command = sprintf(
            '"%s" --host=%s --user=%s --password=%s --single-transaction --routines --triggers %s > %s',
            $mysqldumpPath,
            escapeshellarg($this->host),
            escapeshellarg($this->user),
            escapeshellarg($this->pass),
            escapeshellarg($this->db),
            escapeshellarg($filepath)
        );
            
            // Executar backup
            $output = [];
            $returnCode = 0;
            exec($command . ' 2>&1', $output, $returnCode);
            
            if ($returnCode !== 0) {
                throw new Exception('Erro ao executar mysqldump: ' . implode("\n", $output));
            }
            
            // Verificar se arquivo foi criado
            if (!file_exists($filepath)) {
                throw new Exception('Arquivo de backup não foi criado');
            }
            
            // Calcular tamanho e duração
            $fileSize = $this->formatFileSize(filesize($filepath));
            $duration = $this->formatDuration(microtime(true) - $startTime);
            
            // Registrar no banco de dados
            $this->registerBackup($backupDate, $backupTime, $type, 'success', $fileSize, $duration, $filepath);
            
            return [
                'success' => true,
                'filepath' => $filepath,
                'filename' => $filename,
                'size' => $fileSize,
                'duration' => $duration
            ];
            
        } catch (Exception $e) {
            $duration = $this->formatDuration(microtime(true) - $startTime);
            $this->registerBackup($backupDate, $backupTime, $type, 'error', null, $duration, null, $e->getMessage());
            
            return [
                'success' => false,
                'error' => $e->getMessage()
            ];
        }
    }
    
    private function registerBackup($date, $time, $type, $status, $fileSize, $duration, $filePath = null, $errorMessage = null) {
        try {
            $pdo = new PDO("mysql:host={$this->host};dbname={$this->db}", $this->user, $this->pass);
            $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            
            $stmt = $pdo->prepare("
                INSERT INTO system_backups (
                    backup_date, backup_time, backup_type, status, file_size, duration, file_path, error_message, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
            ");
            
            $stmt->execute([$date, $time, $type, $status, $fileSize, $duration, $filePath, $errorMessage]);
            
        } catch (Exception $e) {
            error_log("Erro ao registrar backup: " . $e->getMessage());
        }
    }
    
    private function formatFileSize($bytes) {
        $units = ['B', 'KB', 'MB', 'GB'];
        $bytes = max($bytes, 0);
        $pow = floor(($bytes ? log($bytes) : 0) / log(1024));
        $pow = min($pow, count($units) - 1);
        
        $bytes /= pow(1024, $pow);
        
        return round($bytes, 2) . ' ' . $units[$pow];
    }
    
    private function formatDuration($seconds) {
        $minutes = floor($seconds / 60);
        $seconds = $seconds % 60;
        
        if ($minutes > 0) {
            return "{$minutes}m {$seconds}s";
        } else {
            return "{$seconds}s";
        }
    }
    
    public function listBackups() {
        try {
            $pdo = new PDO("mysql:host={$this->host};dbname={$this->db}", $this->user, $this->pass);
            $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            
            $stmt = $pdo->prepare("
                SELECT * FROM system_backups 
                ORDER BY created_at DESC 
                LIMIT 10
            ");
            $stmt->execute();
            
            return $stmt->fetchAll(PDO::FETCH_ASSOC);
            
        } catch (Exception $e) {
            return [];
        }
    }
    
    public function cleanupOldBackups($days = 30) {
        try {
            $pdo = new PDO("mysql:host={$this->host};dbname={$this->db}", $this->user, $this->pass);
            $pdo->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
            
            // Buscar backups antigos
            $stmt = $pdo->prepare("
                SELECT id, file_path FROM system_backups 
                WHERE created_at < DATE_SUB(NOW(), INTERVAL ? DAY)
                AND file_path IS NOT NULL
            ");
            $stmt->execute([$days]);
            $oldBackups = $stmt->fetchAll(PDO::FETCH_ASSOC);
            
            $deletedCount = 0;
            foreach ($oldBackups as $backup) {
                // Deletar arquivo físico
                if (file_exists($backup['file_path'])) {
                    unlink($backup['file_path']);
                }
                
                // Deletar registro do banco
                $stmt = $pdo->prepare("DELETE FROM system_backups WHERE id = ?");
                $stmt->execute([$backup['id']]);
                $deletedCount++;
            }
            
            return $deletedCount;
            
        } catch (Exception $e) {
            error_log("Erro ao limpar backups antigos: " . $e->getMessage());
            return 0;
        }
    }
}

// Uso do script
if (php_sapi_name() === 'cli') {
    // Execução via linha de comando
    $backup = new DatabaseBackup($host, $user, $pass, $db);
    
    $type = isset($argv[1]) ? $argv[1] : 'Manual';
    $result = $backup->createBackup($type);
    
    if ($result['success']) {
        echo "✅ Backup criado com sucesso!\n";
        echo "📁 Arquivo: {$result['filename']}\n";
        echo "📏 Tamanho: {$result['size']}\n";
        echo "⏱️ Duração: {$result['duration']}\n";
    } else {
        echo "❌ Erro ao criar backup: {$result['error']}\n";
    }
    
    // Limpar backups antigos
    $deleted = $backup->cleanupOldBackups(30);
    if ($deleted > 0) {
        echo "🗑️ {$deleted} backups antigos removidos\n";
    }
    
} else {
    // Execução via web
    echo "<h2>🔧 Sistema de Backup Real</h2>";
    
    $backup = new DatabaseBackup($host, $user, $pass, $db);
    
    if (isset($_GET['action'])) {
        switch ($_GET['action']) {
            case 'create':
                $result = $backup->createBackup('Manual');
                if ($result['success']) {
                    echo "<p style='color: green;'>✅ Backup criado com sucesso!</p>";
                    echo "<p><strong>Arquivo:</strong> {$result['filename']}</p>";
                    echo "<p><strong>Tamanho:</strong> {$result['size']}</p>";
                    echo "<p><strong>Duração:</strong> {$result['duration']}</p>";
                } else {
                    echo "<p style='color: red;'>❌ Erro: {$result['error']}</p>";
                }
                break;
                
            case 'list':
                $backups = $backup->listBackups();
                echo "<h3>Backups Recentes:</h3>";
                echo "<table border='1' style='border-collapse: collapse;'>";
                echo "<tr><th>Data</th><th>Hora</th><th>Tipo</th><th>Status</th><th>Tamanho</th><th>Duração</th></tr>";
                foreach ($backups as $b) {
                    $statusColor = $b['status'] === 'success' ? 'green' : 'red';
                    echo "<tr>";
                    echo "<td>{$b['backup_date']}</td>";
                    echo "<td>{$b['backup_time']}</td>";
                    echo "<td>{$b['backup_type']}</td>";
                    echo "<td style='color: {$statusColor};'>{$b['status']}</td>";
                    echo "<td>{$b['file_size']}</td>";
                    echo "<td>{$b['duration']}</td>";
                    echo "</tr>";
                }
                echo "</table>";
                break;
                
            case 'cleanup':
                $deleted = $backup->cleanupOldBackups(30);
                echo "<p style='color: green;'>✅ {$deleted} backups antigos removidos</p>";
                break;
        }
    } else {
        echo "<p><a href='?action=create'>Criar Backup Manual</a></p>";
        echo "<p><a href='?action=list'>Listar Backups</a></p>";
        echo "<p><a href='?action=cleanup'>Limpar Backups Antigos</a></p>";
    }
}
?> 