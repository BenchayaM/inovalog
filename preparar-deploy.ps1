# 🚀 Script de Preparação de Deploy - INOVA-LOG
# Autor: Sistema de Deploy Automatizado
# Data: $(Get-Date)

Write-Host "🚀 Preparando deploy do INOVA-LOG..." -ForegroundColor Green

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

# 2. Instalar dependências
Write-Log "📦 Instalando dependências..."
npm install

if ($LASTEXITCODE -ne 0) {
    Write-Log "Falha ao instalar dependências" "Red"
    exit 1
}

# 3. Build da aplicação
Write-Log "🔨 Fazendo build da aplicação..."
npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Log "Falha no build da aplicação" "Red"
    exit 1
}

# 4. Preparar arquivos para upload
Write-Log "📁 Preparando arquivos para upload..."

# Criar diretório de deploy
if (Test-Path "deploy") {
    Remove-Item "deploy" -Recurse -Force
}
New-Item -ItemType Directory -Name "deploy" | Out-Null

# Copiar arquivos necessários
Write-Log "📋 Copiando arquivos..."
Copy-Item -Path ".next" -Destination "deploy\" -Recurse -Force
Copy-Item -Path "public" -Destination "deploy\" -Recurse -Force
Copy-Item -Path "package.json" -Destination "deploy\" -Force
Copy-Item -Path "next.config.js" -Destination "deploy\" -Force
Copy-Item -Path "ecosystem.config.js" -Destination "deploy\" -Force
Copy-Item -Path ".htaccess" -Destination "deploy\" -Force
Copy-Item -Path "database-setup.sql" -Destination "deploy\" -Force

# Criar arquivo .env de exemplo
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

$envContent | Out-File -FilePath "deploy\.env.example" -Encoding UTF8

# Criar arquivo de instruções
$instructionsContent = @"
# 📋 Instruções de Deploy - INOVA-LOG

## 🚀 Passos para Deploy na Reselhost

### 1. Upload dos Arquivos
1. Conecte via FTP: inova-log.com
2. Login: inovalog
3. Navegue até /public_html
4. Faça upload de todos os arquivos da pasta deploy/

### 2. Configuração do Banco de Dados
1. Acesse: http://www.inova-log.com/cpanel
2. Vá em "MySQL Databases"
3. Crie banco: inovalog_db
4. Crie usuário: inovalog_user
5. Associe usuário ao banco
6. Importe o arquivo database-setup.sql

### 3. Configuração da Aplicação
1. Renomeie .env.example para .env
2. Edite .env com suas credenciais
3. Acesse via SSH e execute:
   ```bash
   cd /home/inovalog/public_html
   npm install
   npm install -g pm2
   pm2 start ecosystem.config.js
   pm2 save
   pm2 startup
   ```

### 4. Configuração de SSL
1. No cPanel, vá em "SSL/TLS"
2. Instale certificado gratuito
3. Force HTTPS

### 5. Verificação
1. Acesse: https://inova-log.com
2. Teste login e funcionalidades
3. Verifique logs: pm2 logs inova-log

## 📞 Suporte
- Reselhost: https://www.reselhost.com.br/panel/
- Documentação: Base de Conhecimento Reselhost
"@

$instructionsContent | Out-File -FilePath "deploy\INSTRUCOES_DEPLOY.md" -Encoding UTF8

# 5. Criar backup do banco (se possível)
Write-Log "💾 Tentando criar backup do banco local..."
try {
    if (Get-Command "mysqldump" -ErrorAction SilentlyContinue) {
        $backupFile = "backup_$(Get-Date -Format 'yyyyMMdd_HHmmss').sql"
        mysqldump -u root -p inovalog > $backupFile
        Write-Log "✅ Backup criado: $backupFile"
    } else {
        Write-Log "mysqldump não encontrado. Faça backup manual do banco." "Yellow"
    }
} catch {
    Write-Log "Não foi possível criar backup automático" "Yellow"
}

# 6. Resumo final
Write-Log "🎉 Deploy preparado com sucesso!"
Write-Host ""
Write-Host "📁 Arquivos prontos em: ./deploy/" -ForegroundColor Cyan
Write-Host "📋 Instruções em: ./deploy/INSTRUCOES_DEPLOY.md" -ForegroundColor Cyan
Write-Host "🗄️ Banco de dados: ./deploy/database-setup.sql" -ForegroundColor Cyan
Write-Host ""
Write-Host "🚀 Próximos passos:" -ForegroundColor Yellow
Write-Host "1. Acesse o cPanel: http://www.inova-log.com/cpanel" -ForegroundColor White
Write-Host "2. Configure o banco de dados MySQL" -ForegroundColor White
Write-Host "3. Faça upload dos arquivos via FTP" -ForegroundColor White
Write-Host "4. Configure as variáveis de ambiente" -ForegroundColor White
Write-Host "5. Inicie a aplicação com PM2" -ForegroundColor White
Write-Host ""
Write-Host "🌐 URL final: https://inova-log.com" -ForegroundColor Green
Write-Host ""
Write-Host "Pressione qualquer tecla para abrir a pasta deploy..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

# Abrir pasta deploy
Start-Process "deploy"
