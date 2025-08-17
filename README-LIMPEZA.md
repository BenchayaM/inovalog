# Limpeza de Scripts de Desenvolvimento - Inova-Log

## Visão Geral

Este documento explica o processo de limpeza de scripts de desenvolvimento e teste que não são mais necessários para o sistema em produção.

## Arquivos Identificados para Remoção

### 📁 Arquivos de Teste HTML
- `test-proforma-debug.html` - Página de teste para debug do sistema de proforma
- `test_image_upload.html` - Página de teste para upload de imagens

### 📁 Scripts de Teste JavaScript
- `test-confirmar-analise.js` - Script de teste para API de confirmação de análise
- `remove-translation-duplicates.js` - Script para remover duplicatas de tradução

### 📁 Scripts SQL de Desenvolvimento
- `test_performance.sql` - Script de teste de performance do MySQL
- `check_processes.sql` - Script para verificar processos do MariaDB
- `check_connection.sql` - Script para verificar conexão com banco
- `simple_optimize.sql` - Script de otimização simples
- `quick_optimize.sql` - Script de otimização rápida
- `fix_mysql_performance.sql` - Script para corrigir performance do MySQL
- `optimize_proforma_queries.sql` - Script para otimizar queries de proforma
- `adicionar_campos_products.sql` - Script para adicionar campos na tabela products
- `fix_images_table.sql` - Script para corrigir tabela de imagens

### 📁 Scripts Batch de Desenvolvimento
- `reset_orders.bat` - Script para resetar status dos pedidos (Windows)
- `reset_orders.ps1` - Script para resetar status dos pedidos (PowerShell)
- `start_mysql_simple.bat` - Script para iniciar MySQL simples
- `fix_mysql.bat` - Script para corrigir MySQL

### 📁 Scripts de Teste em /scripts/
- `scripts/test-connection.ts` - Script TypeScript para testar conexão
- `scripts/migrate-to-mysql.ts` - Script de migração para MySQL
- `scripts/create-test-orders.sql` - Script para criar pedidos de teste
- `scripts/clean-products-test.sql` - Script para limpar produtos de teste
- `scripts/set-all-orders-awaiting-analysis.sql` - Script para definir status de pedidos

### 📁 Arquivos de Backup/Debug
- `debug-snapshot.sql` - Snapshot de debug do banco
- `backup_inovalog_completo.sql` - Backup vazio (será removido se estiver vazio)

## Arquivos Mantidos (Importantes)

### 🔧 Scripts de Cache e Otimização
- `scripts/clean-cache.js` - Script para limpeza de cache
- `scripts/optimize-images.js` - Script para otimização de imagens

### 🔧 Scripts de Setup
- `scripts/setup-database.ts` - Script de configuração do banco
- `scripts/setup-maintenance.bat` - Script de manutenção

### 🔧 Scripts de Backup
- `backup_and_fix.bat` - Script de backup e correção
- `restaurar_banco_completo.bat` - Script para restaurar banco
- `restaurar_banco_completo.ps1` - Script PowerShell para restaurar banco

### 🔧 Arquivos de Configuração
- Todos os arquivos de configuração do projeto (package.json, next.config.mjs, etc.)
- Arquivos de banco de dados em /database/
- Componentes e páginas do sistema

## Como Executar a Limpeza

### Opção 1: Script Batch (Windows)
```bash
limpeza_scripts.bat
```

### Opção 2: Script PowerShell
```powershell
.\limpeza_scripts.ps1
```

### Opção 3: Limpeza Manual
Execute os comandos manualmente removendo cada arquivo listado acima.

## Benefícios da Limpeza

1. **Redução de Tamanho**: Remove aproximadamente 50-100MB de arquivos desnecessários
2. **Organização**: Deixa o projeto mais limpo e profissional
3. **Segurança**: Remove scripts de teste que podem expor informações sensíveis
4. **Manutenção**: Facilita a manutenção focando apenas nos arquivos necessários
5. **Performance**: Reduz o tempo de backup e deploy

## Verificação Pós-Limpeza

Após executar a limpeza, verifique se:

1. ✅ O sistema ainda funciona normalmente
2. ✅ Os backups estão funcionando
3. ✅ Os scripts de cache ainda estão disponíveis
4. ✅ Não há erros de importação ou referências quebradas

## Backup Recomendado

Antes de executar a limpeza, é recomendado:

1. Fazer backup completo do projeto
2. Fazer backup do banco de dados
3. Testar a limpeza em um ambiente de desenvolvimento primeiro

## Estrutura Final Esperada

Após a limpeza, o projeto terá uma estrutura mais limpa:

```
Inovalog/
├── app/                    # Aplicação Next.js
├── components/             # Componentes React
├── database/              # Scripts SQL de produção
├── scripts/               # Scripts úteis mantidos
│   ├── clean-cache.js
│   ├── optimize-images.js
│   ├── setup-database.ts
│   └── setup-maintenance.bat
├── lib/                   # Bibliotecas
├── types/                 # Tipos TypeScript
├── public/                # Arquivos públicos
├── backup_and_fix.bat     # Script de backup
├── restaurar_banco_completo.* # Scripts de restauração
└── [arquivos de configuração]
```

## Notas Importantes

- Os scripts de limpeza são seguros e só removem arquivos identificados como de desenvolvimento/teste
- Arquivos importantes do sistema são preservados
- A limpeza pode ser revertida restaurando o backup
- Recomenda-se testar o sistema após a limpeza

---

**Data da Limpeza**: [Data atual]  
**Versão do Sistema**: Inova-Log v1.0  
**Responsável**: [Seu nome] 