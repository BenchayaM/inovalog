# ⚡ Deploy Rápido - INOVA-LOG
# Para atualizações rápidas após modificações

Write-Host "⚡ Deploy Rápido - INOVA-LOG" -ForegroundColor Yellow

# Função para log
function Write-Log {
    param([string]$Message, [string]$Color = "Green")
    $timestamp = Get-Date -Format "HH:mm:ss"
    Write-Host "[$timestamp] $Message" -ForegroundColor $Color
}

# 1. Build rápido
Write-Log "🔨 Build rápido..."
npm run build

if ($LASTEXITCODE -ne 0) {
    Write-Log "❌ Build falhou!" "Red"
    exit 1
}

# 2. Criar pasta temporária
$tempPath = "deploy-temp"
if (Test-Path $tempPath) {
    Remove-Item $tempPath -Recurse -Force
}
New-Item -ItemType Directory -Name $tempPath | Out-Null

# 3. Copiar apenas arquivos modificados
Write-Log "📋 Copiando arquivos modificados..."

# Arquivos que podem ter sido modificados
$modifiedFiles = @(
    "app",
    "components",
    "lib",
    "package.json"
)

foreach ($item in $modifiedFiles) {
    if (Test-Path $item) {
        if (Test-Path $item -PathType Container) {
            Copy-Item -Path $item -Destination "$tempPath\" -Recurse -Force
        } else {
            Copy-Item -Path $item -Destination "$tempPath\" -Force
        }
        Write-Log "✅ $item"
    }
}

# 4. Criar script de atualização
$updateScript = @"
#!/bin/bash
echo "⚡ Atualização rápida..."

cd /home/inovalog/public_html

# Instalar dependências se necessário
if [ -f "package.json" ]; then
    npm install
fi

# Build
npm run build

# Reiniciar
pm2 restart inova-log

echo "✅ Atualização concluída!"
"@

$updateScript | Out-File -FilePath "$tempPath\update.sh" -Encoding UTF8

# 5. Resumo
Write-Log "🎉 Deploy rápido preparado!"
Write-Host ""
Write-Host "📁 Arquivos em: ./$tempPath/" -ForegroundColor Cyan
Write-Host "🔄 Script de atualização: ./$tempPath/update.sh" -ForegroundColor Cyan
Write-Host ""
Write-Host "📤 Faça upload via FTP e execute update.sh no servidor" -ForegroundColor Yellow

# Abrir pasta
Start-Process $tempPath
