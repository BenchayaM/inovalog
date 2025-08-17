# 🚀 Configuração do Servidor Reselhost - INOVA-LOG

## 📋 Informações da Hospedagem
- **Domínio**: inova-log.com
- **Servidor**: ATLAS-INTEL (74.50.73.10)
- **Plano**: NodeJS Master
- **Painel**: cPanel
- **FTP**: inova-log.com
- **Login**: inovalog

---

## 🔧 PASSO A PASSO COMPLETO

### **1️⃣ PASSO 1: Acessar o cPanel**

1. **Abra o navegador** e acesse:
   ```
   http://www.inova-log.com/cpanel
   ```

2. **Faça login** com:
   - **Usuário**: inovalog
   - **Senha**: [sua senha da Reselhost]

3. **Verifique se está no cPanel** - você deve ver o painel de controle

---

### **2️⃣ PASSO 2: Configurar Banco de Dados MySQL**

#### 2.1 Criar Banco de Dados
1. No cPanel, procure por **"MySQL Databases"**
2. Clique em **"MySQL Databases"**
3. Na seção **"Create New Database"**:
   - **Database Name**: `inovalog_db`
   - Clique em **"Create Database"**

#### 2.2 Criar Usuário do Banco
1. Na seção **"Add New User"**:
   - **Username**: `inovalog_user`
   - **Password**: [crie uma senha forte]
   - Clique em **"Create User"**

#### 2.3 Associar Usuário ao Banco
1. Na seção **"Add User To Database"**:
   - **User**: `inovalog_user`
   - **Database**: `inovalog_db`
   - Clique em **"Add"**
2. Selecione **"ALL PRIVILEGES"**
3. Clique em **"Make Changes"**

#### 2.4 Importar Estrutura do Banco
1. No cPanel, procure por **"phpMyAdmin"**
2. Clique em **"phpMyAdmin"**
3. Selecione o banco `inovalog_db`
4. Clique na aba **"Import"**
5. Clique em **"Choose File"**
6. Selecione o arquivo `database-setup.sql` (que criamos)
7. Clique em **"Go"** para importar

---

### **3️⃣ PASSO 3: Configurar Email**

#### 3.1 Criar Conta de Email
1. No cPanel, procure por **"Email Accounts"**
2. Clique em **"Email Accounts"**
3. Na seção **"Create Email Account"**:
   - **Email**: `admin@inova-log.com`
   - **Password**: [crie uma senha forte]
   - **Mailbox Quota**: 250 MB
4. Clique em **"Create Account"**

#### 3.2 Configurações de Email
- **IMAP**: mail.inova-log.com - Porta: 993 (SSL)
- **POP3**: mail.inova-log.com - Porta: 995 (SSL)
- **SMTP**: mail.inova-log.com - Porta: 587

---

### **4️⃣ PASSO 4: Configurar SSL**

1. No cPanel, procure por **"SSL/TLS"**
2. Clique em **"SSL/TLS"**
3. Na seção **"Install SSL Certificate"**:
   - Selecione **"Let's Encrypt"** (gratuito)
   - Clique em **"Install"**
4. Aguarde a instalação

---

### **5️⃣ PASSO 5: Preparar Arquivos Localmente**

#### 5.1 Build da Aplicação
```bash
# No seu computador, na pasta do projeto
npm run build
```

#### 5.2 Criar Pasta de Deploy
```bash
# Criar pasta deploy
mkdir deploy

# Copiar arquivos necessários
cp -r .next deploy/
cp -r public deploy/
cp package.json deploy/
cp next.config.js deploy/
cp ecosystem.config.js deploy/
cp .htaccess deploy/
```

#### 5.3 Criar Arquivo .env
Crie um arquivo `.env` na pasta `deploy/` com:

```env
# Configurações de Produção
NODE_ENV=production

# Configurações do Banco de Dados
DB_HOST=localhost
DB_USER=inovalog_user
DB_PASSWORD=sua_senha_mysql_criada
DB_NAME=inovalog_db
DB_PORT=3306

# Configurações da Aplicação
NEXTAUTH_URL=https://inova-log.com
NEXTAUTH_SECRET=seu_secret_muito_seguro_aqui

# Configurações de Email
SMTP_HOST=mail.inova-log.com
SMTP_PORT=587
SMTP_USER=admin@inova-log.com
SMTP_PASS=sua_senha_email_criada
```

---

### **6️⃣ PASSO 6: Upload dos Arquivos**

#### 6.1 Conectar via FTP
1. **Software FTP**: Use FileZilla, WinSCP ou similar
2. **Host**: inova-log.com
3. **Usuário**: inovalog
4. **Senha**: [sua senha da Reselhost]
5. **Porta**: 21

#### 6.2 Upload dos Arquivos
1. Navegue até `/public_html`
2. Faça upload de **TODOS** os arquivos da pasta `deploy/`
3. Aguarde o upload completar

---

### **7️⃣ PASSO 7: Configurar Node.js no Servidor**

#### 7.1 Acessar SSH (se disponível)
1. No cPanel, procure por **"SSH Access"**
2. Se disponível, use um cliente SSH
3. Conecte com:
   - **Host**: 74.50.73.10
   - **Usuário**: inovalog
   - **Senha**: [sua senha]

#### 7.2 Instalar Dependências
```bash
cd /home/inovalog/public_html
npm install
```

#### 7.3 Instalar PM2
```bash
npm install -g pm2
```

#### 7.4 Iniciar Aplicação
```bash
pm2 start ecosystem.config.js
pm2 save
pm2 startup
```

---

### **8️⃣ PASSO 8: Verificação Final**

#### 8.1 Testar Aplicação
1. Acesse: `https://inova-log.com`
2. Teste o login
3. Verifique todas as funcionalidades

#### 8.2 Verificar Logs
```bash
pm2 logs inova-log
```

#### 8.3 Comandos Úteis
```bash
# Ver status da aplicação
pm2 status

# Reiniciar aplicação
pm2 restart inova-log

# Parar aplicação
pm2 stop inova-log

# Ver logs em tempo real
pm2 logs inova-log --lines 100
```

---

## 🔧 SOLUÇÃO DE PROBLEMAS

### **Problema 1: Aplicação não inicia**
- Verifique se o Node.js está instalado
- Verifique as variáveis de ambiente no `.env`
- Verifique os logs: `pm2 logs inova-log`

### **Problema 2: Erro de conexão com banco**
- Verifique as credenciais no `.env`
- Verifique se o banco foi criado corretamente
- Teste a conexão via phpMyAdmin

### **Problema 3: SSL não funciona**
- Aguarde a propagação do DNS (até 72h)
- Verifique se o certificado foi instalado
- Force HTTPS no `.htaccess`

### **Problema 4: Email não funciona**
- Verifique as configurações SMTP
- Teste via webmail: `https://inova-log.com/webmail`

---

## 📞 SUPORTE

- **Reselhost**: https://www.reselhost.com.br/panel/
- **Documentação**: Base de Conhecimento Reselhost
- **Ticket de Suporte**: Via painel da Reselhost

---

## ✅ CHECKLIST FINAL

- [ ] cPanel acessado
- [ ] Banco de dados criado
- [ ] Usuário do banco criado
- [ ] Estrutura do banco importada
- [ ] Email configurado
- [ ] SSL instalado
- [ ] Arquivos enviados via FTP
- [ ] Dependências instaladas
- [ ] PM2 instalado
- [ ] Aplicação iniciada
- [ ] Site funcionando
- [ ] Login testado
- [ ] Funcionalidades testadas

**🎉 Parabéns! Seu site está no ar em https://inova-log.com**
