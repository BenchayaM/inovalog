#!/bin/bash

# 🚀 Script de Deploy - INOVA-LOG
# Autor: Sistema de Deploy Automatizado
# Data: $(date)

echo "🚀 Iniciando deploy do INOVA-LOG..."

# Cores para output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Função para log
log() {
    echo -e "${GREEN}[$(date +'%Y-%m-%d %H:%M:%S')] $1${NC}"
}

error() {
    echo -e "${RED}[ERRO] $1${NC}"
}

warning() {
    echo -e "${YELLOW}[AVISO] $1${NC}"
}

# 1. Verificar se estamos no diretório correto
if [ ! -f "package.json" ]; then
    error "Execute este script na raiz do projeto!"
    exit 1
fi

log "✅ Diretório correto detectado"

# 2. Instalar dependências
log "📦 Instalando dependências..."
npm install

if [ $? -ne 0 ]; then
    error "Falha ao instalar dependências"
    exit 1
fi

# 3. Build da aplicação
log "🔨 Fazendo build da aplicação..."
npm run build

if [ $? -ne 0 ]; then
    error "Falha no build da aplicação"
    exit 1
fi

# 4. Teste local
log "🧪 Testando aplicação localmente..."
timeout 10s npm start &
PID=$!

sleep 5

if kill -0 $PID 2>/dev/null; then
    log "✅ Aplicação iniciada com sucesso"
    kill $PID
else
    error "Falha ao iniciar aplicação"
    exit 1
fi

# 5. Preparar arquivos para upload
log "📁 Preparando arquivos para upload..."

# Criar diretório de deploy
mkdir -p deploy

# Copiar arquivos necessários
cp -r .next deploy/
cp -r public deploy/
cp package.json deploy/
cp next.config.js deploy/
cp ecosystem.config.js deploy/
cp .htaccess deploy/

# Criar arquivo .env de exemplo
cat > deploy/.env.example << EOF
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
EOF

# 6. Criar arquivo de instruções
cat > deploy/INSTRUCOES_DEPLOY.md << EOF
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

### 3. Configuração da Aplicação
1. Renomeie .env.example para .env
2. Edite .env com suas credenciais
3. Acesse via SSH e execute:
   \`\`\`bash
   cd /home/inovalog/public_html
   npm install
   npm install -g pm2
   pm2 start ecosystem.config.js
   pm2 save
   pm2 startup
   \`\`\`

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
EOF

log "✅ Arquivos preparados na pasta deploy/"

# 7. Criar backup do banco
log "💾 Criando backup do banco local..."
if command -v mysqldump &> /dev/null; then
    mysqldump -u root -p inovalog > backup_$(date +%Y%m%d_%H%M%S).sql
    log "✅ Backup criado: backup_$(date +%Y%m%d_%H%M%S).sql"
else
    warning "mysqldump não encontrado. Faça backup manual do banco."
fi

# 8. Resumo final
log "🎉 Deploy preparado com sucesso!"
echo ""
echo "📁 Arquivos prontos em: ./deploy/"
echo "📋 Instruções em: ./deploy/INSTRUCOES_DEPLOY.md"
echo "💾 Backup do banco: backup_*.sql"
echo ""
echo "🚀 Próximos passos:"
echo "1. Faça upload dos arquivos via FTP"
echo "2. Configure o banco de dados no cPanel"
echo "3. Configure as variáveis de ambiente"
echo "4. Inicie a aplicação com PM2"
echo ""
echo "🌐 URL final: https://inova-log.com"
