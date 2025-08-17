# 🚀 Guia de Deploy - INOVA-LOG para Reselhost

## 📋 Informações da Hospedagem
- **Domínio**: inova-log.com
- **Servidor**: ATLAS-INTEL (74.50.73.10)
- **Plano**: NodeJS Master
- **Painel**: cPanel
- **FTP**: inova-log.com

## 🔧 Passo a Passo do Deploy

### 1. Preparação Local

```bash
# 1. Build da aplicação
npm run build

# 2. Teste local
npm start
```

### 2. Configuração do Banco de Dados

#### 2.1 Acesse o cPanel
- URL: http://www.inova-log.com/cpanel
- Login: inovalog
- Senha: [sua senha]

#### 2.2 Criar Banco de Dados
1. Vá em "MySQL Databases"
2. Crie um novo banco de dados
3. Crie um usuário para o banco
4. Associe o usuário ao banco com privilégios completos

#### 2.3 Importar Dados
1. Vá em "phpMyAdmin"
2. Selecione seu banco
3. Vá em "Import"
4. Faça upload do arquivo SQL do seu banco local

### 3. Configuração da Aplicação

#### 3.1 Variáveis de Ambiente
Crie um arquivo `.env` no servidor com:

```env
# Configurações de Produção
NODE_ENV=production

# Configurações do Banco de Dados
DB_HOST=localhost
DB_USER=seu_usuario_mysql
DB_PASSWORD=sua_senha_mysql
DB_NAME=seu_nome_banco
DB_PORT=3306

# Configurações da Aplicação
NEXTAUTH_URL=https://inova-log.com
NEXTAUTH_SECRET=seu_secret_muito_seguro_aqui

# Configurações de Email
SMTP_HOST=mail.inova-log.com
SMTP_PORT=587
SMTP_USER=admin@inova-log.com
SMTP_PASS=sua_senha_email
```

#### 3.2 Upload dos Arquivos
1. Conecte via FTP
2. Navegue até `/public_html`
3. Faça upload dos arquivos da aplicação

### 4. Configuração do Node.js

#### 4.1 Arquivo package.json
Certifique-se que o package.json tenha:

```json
{
  "scripts": {
    "build": "next build",
    "start": "next start"
  },
  "engines": {
    "node": ">=18.0.0"
  }
}
```

#### 4.2 Arquivo .htaccess
Crie um arquivo `.htaccess` na raiz:

```apache
RewriteEngine On
RewriteRule ^$ http://127.0.0.1:3000/ [P,L]
RewriteCond %{REQUEST_FILENAME} !-f
RewriteCond %{REQUEST_FILENAME} !-d
RewriteRule ^(.*)$ http://127.0.0.1:3000/$1 [P,L]
```

### 5. Configuração do PM2

#### 5.1 Instalar PM2
```bash
npm install -g pm2
```

#### 5.2 Arquivo ecosystem.config.js
```javascript
module.exports = {
  apps: [{
    name: 'inova-log',
    script: 'npm',
    args: 'start',
    cwd: '/home/inovalog/public_html',
    env: {
      NODE_ENV: 'production',
      PORT: 3000
    }
  }]
}
```

#### 5.3 Iniciar Aplicação
```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

### 6. Configuração de SSL

1. No cPanel, vá em "SSL/TLS"
2. Instale certificado SSL gratuito
3. Force HTTPS no .htaccess

### 7. Configuração de Email

1. No cPanel, vá em "Email Accounts"
2. Crie conta admin@inova-log.com
3. Configure no .env da aplicação

## 🔍 Verificação

1. Acesse https://inova-log.com
2. Teste login e funcionalidades
3. Verifique logs em caso de erro

## 📞 Suporte

- **Reselhost**: https://www.reselhost.com.br/panel/
- **Documentação**: Base de Conhecimento Reselhost
