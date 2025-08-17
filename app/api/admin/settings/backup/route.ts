import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/database';

export async function GET() {
  try {
    // Buscar configurações de backup
    const backupSettings = await executeQuery(
      `SELECT chave, valor FROM system_settings 
       WHERE chave LIKE 'backup_%'`
    ) as any[];

    // Buscar histórico de backups
    const backupHistory = await executeQuery(
      `SELECT 
        id, 
        backup_date, 
        backup_time, 
        backup_type, 
        status, 
        file_size, 
        duration,
        created_at
       FROM system_backups 
       ORDER BY created_at DESC 
       LIMIT 50`
    ) as any[];

    // Converter configurações para objeto
    const settings: any = {};
    backupSettings.forEach(setting => {
      const key = setting.chave.replace('backup_', '');
      settings[key] = setting.valor;
    });

    return NextResponse.json({
      success: true,
      data: {
        settings,
        history: backupHistory
      }
    });

  } catch (error) {
    console.error('Erro ao buscar configurações de backup:', error);
    return NextResponse.json({
      success: false,
      error: 'Erro interno do servidor'
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { action, settings } = body;

    if (action === 'update_settings') {
      // Atualizar configurações de backup
      const { autoBackup, frequency } = settings;

      await executeQuery(
        `INSERT INTO system_settings (chave, valor, tipo, categoria, descricao, updated_at) 
         VALUES ('backup_auto', ?, 'boolean', 'backup', 'Backup automático ativo', NOW()) 
         ON DUPLICATE KEY UPDATE valor = VALUES(valor), updated_at = NOW()`,
        [autoBackup ? '1' : '0']
      );

      await executeQuery(
        `INSERT INTO system_settings (chave, valor, tipo, categoria, descricao, updated_at) 
         VALUES ('backup_frequency', ?, 'string', 'backup', 'Frequência do backup', NOW()) 
         ON DUPLICATE KEY UPDATE valor = VALUES(valor), updated_at = NOW()`,
        [frequency || 'daily']
      );

      return NextResponse.json({
        success: true,
        message: 'Configurações de backup atualizadas com sucesso'
      });

    } else if (action === 'create_backup') {
      // Criar backup real do banco de dados
      const { exec } = require('child_process');
      const { promisify } = require('util');
      const execAsync = promisify(exec);
      
      const backupDate = new Date().toISOString().split('T')[0];
      const backupTime = new Date().toTimeString().split(' ')[0];
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-').split('T')[0] + '_' + new Date().toTimeString().split(' ')[0].replace(/:/g, '-');
      
      // Configurações do banco (você pode ajustar conforme necessário)
      const dbConfig = {
        host: 'localhost',
        user: 'root',
        password: '',
        database: 'inovalog_db'
      };
      
      const backupDir = process.cwd() + '/backups';
      const filename = `backup_${dbConfig.database}_${timestamp}.sql`;
      const filepath = `${backupDir}/${filename}`;
      
      try {
        // Criar diretório se não existir
        const fs = require('fs');
        if (!fs.existsSync(backupDir)) {
          fs.mkdirSync(backupDir, { recursive: true });
        }
        
        // Comando mysqldump com caminho completo do XAMPP
        const mysqldumpPath = 'D:\\XAMPP\\mysql\\bin\\mysqldump.exe';
        const command = `"${mysqldumpPath}" --host=${dbConfig.host} --user=${dbConfig.user} --password=${dbConfig.password} --single-transaction --routines --triggers ${dbConfig.database} > ${filepath}`;
        
        const startTime = Date.now();
        await execAsync(command);
        const duration = Math.round((Date.now() - startTime) / 1000);
        
        // Verificar se arquivo foi criado
        if (!fs.existsSync(filepath)) {
          throw new Error('Arquivo de backup não foi criado');
        }
        
        // Calcular tamanho do arquivo
        const stats = fs.statSync(filepath);
        const fileSize = formatFileSize(stats.size);
        const durationFormatted = formatDuration(duration);
        
        // Registrar no banco de dados
        const result = await executeQuery(
          `INSERT INTO system_backups (
            backup_date, backup_time, backup_type, status, file_size, duration, file_path, created_at
          ) VALUES (?, ?, 'Manual', 'success', ?, ?, ?, NOW())`,
          [backupDate, backupTime, fileSize, durationFormatted, filepath]
        ) as any;

        return NextResponse.json({
          success: true,
          message: 'Backup criado com sucesso',
          data: { 
            id: result.insertId,
            filename,
            size: fileSize,
            duration: durationFormatted
          }
        });

      } catch (error) {
        console.error('Erro ao criar backup:', error);
        
        const errorMessage = error instanceof Error ? error.message : 'Erro desconhecido';
        
        // Registrar erro no banco
        await executeQuery(
          `INSERT INTO system_backups (
            backup_date, backup_time, backup_type, status, duration, error_message, created_at
          ) VALUES (?, ?, 'Manual', 'error', '0s', ?, NOW())`,
          [backupDate, backupTime, errorMessage]
        );

        return NextResponse.json({
          success: false,
          error: 'Erro ao criar backup: ' + errorMessage
        }, { status: 500 });
      }

    } else {
      return NextResponse.json({
        success: false,
        error: 'Ação inválida'
      }, { status: 400 });
    }

  } catch (error) {
    console.error('Erro ao processar backup:', error);
    return NextResponse.json({
      success: false,
      error: 'Erro interno do servidor'
    }, { status: 500 });
  }
}

function formatFileSize(bytes: number): string {
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let unitIndex = 0;
  
  while (size >= 1024 && unitIndex < units.length - 1) {
    size /= 1024;
    unitIndex++;
  }
  
  return `${size.toFixed(1)} ${units[unitIndex]}`;
}

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  
  if (minutes > 0) {
    return `${minutes}m ${remainingSeconds}s`;
  } else {
    return `${remainingSeconds}s`;
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({
        success: false,
        error: 'ID do backup é obrigatório'
      }, { status: 400 });
    }

    // Verificar se backup existe
    const existingBackup = await executeQuery(
      'SELECT id FROM system_backups WHERE id = ?',
      [id]
    ) as any[];

    if (existingBackup.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'Backup não encontrado'
      }, { status: 404 });
    }

    // Deletar backup
    await executeQuery('DELETE FROM system_backups WHERE id = ?', [id]);

    return NextResponse.json({
      success: true,
      message: 'Backup deletado com sucesso'
    });

  } catch (error) {
    console.error('Erro ao deletar backup:', error);
    return NextResponse.json({
      success: false,
      error: 'Erro interno do servidor'
    }, { status: 500 });
  }
} 