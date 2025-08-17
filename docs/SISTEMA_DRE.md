# Sistema DRE (Demonstração do Resultado do Exercício)

## Visão Geral

O sistema DRE permite gerenciar e gerar relatórios financeiros de Demonstração do Resultado do Exercício, fornecendo uma visão clara da performance financeira da empresa.

## Funcionalidades

### 📊 Relatórios DRE
- **Mensais**: Relatórios mensais de performance financeira
- **Trimestrais**: Relatórios trimestrais consolidados
- **Anuais**: Relatórios anuais completos

### 💰 Gestão Financeira
- Receita total por período
- Despesas detalhadas por categoria
- Cálculo automático de lucro e margem
- Análise de rentabilidade

### ⚙️ Configurações
- Geração automática de relatórios
- Configuração de categorias de despesas
- Personalização de percentuais padrão
- Histórico de alterações

## Estrutura do Banco de Dados

### Tabelas Principais

#### `dre_reports`
Armazena os relatórios DRE gerados.

```sql
CREATE TABLE dre_reports (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(255) NOT NULL,
    periodo VARCHAR(20) NOT NULL,
    tipo ENUM('monthly', 'quarterly', 'annual') NOT NULL,
    status ENUM('draft', 'in_progress', 'completed', 'archived') NOT NULL,
    
    -- Dados financeiros
    receita DECIMAL(15,2) DEFAULT 0.00,
    despesas DECIMAL(15,2) DEFAULT 0.00,
    lucro DECIMAL(15,2) DEFAULT 0.00,
    margem DECIMAL(5,2) DEFAULT 0.00,
    
    -- Detalhes das despesas
    custo_mercadorias_vendidas DECIMAL(15,2) DEFAULT 0.00,
    custos_operacionais DECIMAL(15,2) DEFAULT 0.00,
    custos_administrativos DECIMAL(15,2) DEFAULT 0.00,
    custos_marketing DECIMAL(15,2) DEFAULT 0.00,
    custos_financeiros DECIMAL(15,2) DEFAULT 0.00,
    impostos_taxas DECIMAL(15,2) DEFAULT 0.00,
    
    -- Metadados
    observacoes TEXT,
    arquivo_pdf_url VARCHAR(500),
    created_by INT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

#### `dre_expense_categories`
Categorias de despesas para organização dos custos.

```sql
CREATE TABLE dre_expense_categories (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nome VARCHAR(100) NOT NULL,
    descricao TEXT,
    tipo ENUM('fixed', 'variable', 'operational', 'administrative') NOT NULL,
    percentual_padrao DECIMAL(5,2) DEFAULT 0.00,
    ativo BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);
```

#### `dre_expense_items`
Itens detalhados de despesas por relatório.

```sql
CREATE TABLE dre_expense_items (
    id INT AUTO_INCREMENT PRIMARY KEY,
    dre_report_id INT NOT NULL,
    categoria_id INT,
    descricao VARCHAR(255) NOT NULL,
    valor DECIMAL(15,2) NOT NULL,
    percentual_receita DECIMAL(5,2) DEFAULT 0.00,
    observacoes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (dre_report_id) REFERENCES dre_reports(id) ON DELETE CASCADE,
    FOREIGN KEY (categoria_id) REFERENCES dre_expense_categories(id)
);
```

#### `dre_change_log`
Histórico de alterações nos relatórios DRE.

```sql
CREATE TABLE dre_change_log (
    id INT AUTO_INCREMENT PRIMARY KEY,
    dre_report_id INT NOT NULL,
    campo_alterado VARCHAR(100) NOT NULL,
    valor_anterior TEXT,
    valor_novo TEXT,
    alterado_por INT,
    data_alteracao TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    FOREIGN KEY (dre_report_id) REFERENCES dre_reports(id) ON DELETE CASCADE
);
```

## Configurações do Sistema

### Configurações Padrão
- `dre_auto_generate`: Geração automática de relatórios
- `dre_generation_frequency`: Frequência de geração (monthly/quarterly/annual)
- `dre_default_margin`: Margem padrão em percentual
- `dre_include_taxes`: Incluir impostos nos cálculos
- `dre_currency`: Moeda padrão dos relatórios
- `dre_decimal_places`: Casas decimais para valores monetários

### Categorias de Despesas Padrão
1. **Custo das Mercadorias Vendidas** (65%) - Custos diretos dos produtos
2. **Custos Operacionais** (15%) - Frete, logística e operação
3. **Custos Administrativos** (10%) - Despesas administrativas
4. **Marketing e Vendas** (5%) - Custos de marketing
5. **Custos Financeiros** (3%) - Juros e taxas bancárias
6. **Impostos e Taxas** (2%) - Encargos governamentais

## Funcionalidades Automáticas

### Cálculo de Margem
```sql
CREATE FUNCTION calcular_margem_lucro(receita DECIMAL(15,2), despesas DECIMAL(15,2))
RETURNS DECIMAL(5,2)
DETERMINISTIC
BEGIN
    IF receita = 0 THEN
        RETURN 0.00;
    ELSE
        RETURN ((receita - despesas) / receita) * 100;
    END IF;
END;
```

### Triggers Automáticos
- **calcular_margem_trigger**: Calcula margem automaticamente ao atualizar receita/despesas
- **dre_change_log_trigger**: Registra alterações no histórico

## API Endpoints

### GET `/api/admin/settings/dre`
Busca relatórios DRE e configurações.

**Resposta:**
```json
{
  "success": true,
  "data": {
    "reports": [...],
    "settings": [...],
    "stats": {
      "totalReports": 5,
      "completedReports": 4,
      "totalRevenue": 1250000.00,
      "totalProfit": 360000.00,
      "averageMargin": 28.8
    }
  }
}
```

### POST `/api/admin/settings/dre`
Gerencia relatórios DRE.

**Ações disponíveis:**
- `create_report`: Criar novo relatório
- `update_report`: Atualizar relatório existente
- `delete_report`: Excluir relatório
- `update_settings`: Atualizar configurações

## Interface do Usuário

### Página Principal (`/admin/settings/dre`)
- Cards de resumo financeiro
- Lista de relatórios com filtros
- Ações para gerenciar relatórios
- Configurações de geração automática

### Funcionalidades da Interface
- ✅ Visualização de relatórios
- ✅ Filtros por período e tipo
- ✅ Busca por nome ou período
- ✅ Ações de editar, excluir e baixar
- ✅ Configuração de geração automática
- ✅ Estatísticas em tempo real

## Instalação

### 1. Executar Migração
```bash
# Acessar o script de configuração
http://localhost/Inovalog/scripts/setup-dre-system.php
```

### 2. Verificar Configuração
- Acessar `/admin/settings`
- Verificar se o card DRE está visível
- Clicar em "Gerenciar" para acessar a página DRE

### 3. Configurar Dados Iniciais
- Definir categorias de despesas
- Configurar percentuais padrão
- Ativar geração automática se necessário

## Uso

### Criando um Relatório DRE
1. Acessar `/admin/settings/dre`
2. Clicar em "Novo Relatório"
3. Preencher dados financeiros
4. Salvar e gerar PDF

### Configurando Geração Automática
1. Ativar switch "Geração Automática"
2. Definir frequência (mensal/trimestral/anual)
3. Configurar percentuais padrão
4. Salvar configurações

### Visualizando Relatórios
1. Lista de relatórios na página principal
2. Filtros por período e tipo
3. Busca por nome ou período
4. Ações para editar, excluir ou baixar

## Manutenção

### Backup de Dados
```sql
-- Backup das tabelas DRE
mysqldump -u root -p inovalog dre_reports dre_expense_categories dre_expense_items dre_change_log > dre_backup.sql
```

### Limpeza de Dados Antigos
```sql
-- Remover relatórios arquivados antigos (mais de 5 anos)
DELETE FROM dre_reports WHERE status = 'archived' AND created_at < DATE_SUB(NOW(), INTERVAL 5 YEAR);
```

### Otimização de Performance
```sql
-- Índices para melhor performance
CREATE INDEX idx_dre_reports_periodo_tipo ON dre_reports(periodo, tipo);
CREATE INDEX idx_dre_reports_status_tipo ON dre_reports(status, tipo);
CREATE INDEX idx_dre_expense_items_valor ON dre_expense_items(valor);
```

## Troubleshooting

### Problemas Comuns

#### 1. Tabelas não criadas
**Solução:** Executar novamente o script de migração
```bash
http://localhost/Inovalog/scripts/setup-dre-system.php
```

#### 2. Erro de permissões
**Solução:** Verificar permissões do banco de dados
```sql
GRANT ALL PRIVILEGES ON inovalog.* TO 'root'@'localhost';
FLUSH PRIVILEGES;
```

#### 3. Triggers não funcionando
**Solução:** Verificar se as funções foram criadas
```sql
SHOW FUNCTION STATUS WHERE Name = 'calcular_margem_lucro';
SHOW TRIGGERS WHERE `Table` = 'dre_reports';
```

#### 4. Configurações não salvas
**Solução:** Verificar tabela system_settings
```sql
SELECT * FROM system_settings WHERE categoria = 'dre';
```

## Suporte

Para suporte técnico ou dúvidas sobre o sistema DRE:
- Verificar logs de erro no console do navegador
- Consultar logs do servidor
- Verificar conectividade com banco de dados
- Testar endpoints da API individualmente 