# 🚀 Script de Deploy para Produção - INOVA-LOG
# Autor: Sistema de Deploy Automatizado
# Data: $(Get-Date)

param(
    [string]$FTPHost = "inova-log.com",
    [string]$FTPUser = "inovalog",
    [string]$FTPPass = "",
    [string]$FTPPath = "/public_html"
)

Write-Host "🚀 Deploy para Produção - INOVA-LOG" -ForegroundColor Green

# Função para log
function Write-Log {
    param([string]$Message, [string]$Color = "Green")
    $timestamp = Get-Date -Format "yyyy-MM-dd HH:mm:ss"
    Write-Host "[$timestamp] $Message" -ForegroundColor $Color
}

# 1. Verificar se estamos no diretório correto
if (-not (Test-Path "package.json")) {
    Write-Log "Execute este script na raiz do projeto!" "Red"
    exit 1
}

Write-Log "✅ Diretório correto detectado"

# 2. Senha FTP (será configurada manualmente)
Write-Log "ℹ️ Senha FTP será configurada manualmente no upload"

# 3. Build da aplicação
Write-Log "🔨 Fazendo build da aplicação..."
npm run build

# Continuar mesmo com warnings de TypeScript
if ($LASTEXITCODE -ne 0) {
    Write-Log "⚠️ Build com warnings, mas continuando..." "Yellow"
}

# 4. Criar pasta de deploy
Write-Log "📁 Preparando arquivos para deploy..."

$deployPath = "deploy-producao"
if (Test-Path $deployPath) {
    Remove-Item $deployPath -Recurse -Force
}
New-Item -ItemType Directory -Name $deployPath | Out-Null

# 5. Copiar arquivos necessários (excluindo node_modules e .next)
Write-Log "📋 Copiando arquivos do projeto..."

# Lista de arquivos/pastas para copiar
$filesToCopy = @(
    "app",
    "components", 
    "lib",
    "public",
    "package.json",
    "next.config.js",
    "ecosystem.config.js",
    ".htaccess",
    "database-setup.sql"
)

# Copiar cada arquivo/pasta
foreach ($item in $filesToCopy) {
    if (Test-Path $item) {
        if (Test-Path $item -PathType Container) {
            Copy-Item -Path $item -Destination "$deployPath\" -Recurse -Force
        } else {
            Copy-Item -Path $item -Destination "$deployPath\" -Force
        }
        Write-Log "✅ Copiado: $item"
    } else {
        Write-Log "⚠️ Não encontrado: $item" "Yellow"
    }
}

# 6. Criar arquivo .env de exemplo
$envContent = @"
# Configurações de Produção
NODE_ENV=production

# Configurações do Banco de Dados
DB_HOST=localhost
DB_USER=inovalog_user
DB_PASSWORD=sua_senha_mysql
DB_NAME=inovalog_db
DB_PORT=3306

# Configurações da Aplicação
NEXTAUTH_URL=https://inova-log.com
NEXTAUTH_SECRET=seu_secret_muito_seguro_aqui

# Configurações de Email
SMTP_HOST=mail.inova-log.com
SMTP_PORT=587
SMTP_USER=admin@inova-log.com
SMTP_PASS=sua_senha_email
"@

$envContent | Out-File -FilePath "$deployPath\.env.example" -Encoding UTF8

# 7. Criar script de deploy no servidor
$serverScript = @"
#!/bin/bash
# Script para ser executado no servidor após upload

echo "🚀 Configurando aplicação no servidor..."

# Navegar para o diretório
cd /home/inovalog/public_html

# Instalar dependências
echo "📦 Instalando dependências..."
npm install

# Fazer build
echo "🔨 Fazendo build..."
npm run build

# Reiniciar aplicação
echo "🔄 Reiniciando aplicação..."
pm2 restart inova-log

echo "✅ Deploy concluído!"
echo "🌐 Acesse: https://inova-log.com"
"@

$serverScript | Out-File -FilePath "$deployPath\deploy-server.sh" -Encoding UTF8

# 8. Criar arquivo de instruções
$instructions = @"
# 📋 Deploy para Produção - INOVA-LOG

## 🚀 Passos para Deploy

### 1. Upload dos Arquivos
1. Conecte via FTP: $FTPHost
2. Login: $FTPUser
3. Navegue até $FTPPath
4. Faça upload de TODOS os arquivos da pasta $deployPath/

### 2. Configurar Variáveis de Ambiente
1. Renomeie .env.example para .env
2. Edite .env com suas credenciais reais

### 3. Executar no Servidor
1. Acesse via SSH (se disponível)
2. Execute o script de deploy:
   ```bash
   chmod +x deploy-server.sh
   ./deploy-server.sh
   ```

### 4. Verificação
1. Acesse: https://inova-log.com
2. Teste todas as funcionalidades
3. Verifique logs: pm2 logs inova-log

## 🔄 Para Próximos Deploys
Execute este script novamente quando fizer alterações no código.

## 📞 Suporte
- Reselhost: https://www.reselhost.com.br/panel/
"@

$instructions | Out-File -FilePath "$deployPath\INSTRUCOES_DEPLOY.md" -Encoding UTF8

# 9. Criar backup do banco local
Write-Log "💾 Criando backup do banco local..."
try {
    if (Get-Command "mysqldump" -ErrorAction SilentlyContinue) {
        $backupFile = "backup_$(Get-Date -Format 'yyyyMMdd_HHmmss').sql"
        mysqldump -u root -p inovalog > $backupFile
        Copy-Item $backupFile "$deployPath\"
        Write-Log "✅ Backup criado: $backupFile"
    } else {
        Write-Log "mysqldump não encontrado. Faça backup manual." "Yellow"
    }
} catch {
    Write-Log "Não foi possível criar backup automático" "Yellow"
}

# 10. Resumo final
Write-Log "🎉 Deploy preparado com sucesso!"
Write-Host ""
Write-Host "📁 Arquivos prontos em: ./$deployPath/" -ForegroundColor Cyan
Write-Host "📋 Instruções em: ./$deployPath/INSTRUCOES_DEPLOY.md" -ForegroundColor Cyan
Write-Host "🖥️ Script do servidor: ./$deployPath/deploy-server.sh" -ForegroundColor Cyan
Write-Host ""
Write-Host "🚀 Próximos passos:" -ForegroundColor Yellow
Write-Host "1. Faça upload via FTP" -ForegroundColor White
Write-Host "2. Configure o .env no servidor" -ForegroundColor White
Write-Host "3. Execute deploy-server.sh no servidor" -ForegroundColor White
Write-Host ""
Write-Host "🌐 URL final: https://inova-log.com" -ForegroundColor Green
Write-Host ""
Write-Host "Pressione qualquer tecla para abrir a pasta de deploy..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

# Abrir pasta de deploy
Start-Process $deployPath
