# 🧪 Guia de Teste - Sistema de Pagamentos

## 📋 Visão Geral

Este guia explica como testar o sistema de pagamentos da área do administrador no Inovalog.

## 🚀 Como Testar

### 1. Acessar a Área de Pagamentos

1. Faça login como administrador
2. Navegue para: `Admin > Pagamentos`
3. Você verá a lista de todos os pagamentos pendentes

### 2. Registrar um Pagamento

#### Passo a Passo:

1. **Localizar um Pedido Pendente**
   - Na lista de pagamentos, procure por um pedido com status "pendente" ou "parcial"
   - Clique no botão "Registrar Pagamento" ao lado do pedido

2. **Preencher o Formulário**
   - **Valor**: Digite o valor do pagamento
   - **Data**: Selecione a data do pagamento (padrão: hoje)
   - **Método**: Escolha o método de pagamento (transferência, dinheiro, etc.)
   - **Tipo**: Selecione o tipo (PI, Serviço, Repasse)
   - **Observações**: Adicione observações opcionais
   - **Permitir Pagamento Excedente**: Marque se o valor for maior que o restante

3. **Confirmar Pagamento**
   - Clique em "Salvar Pagamento"
   - O sistema validará os dados e registrará o pagamento

### 3. Verificar o Resultado

#### O que acontece após registrar:

1. **Atualização Automática**: A lista de pagamentos será atualizada
2. **Status Atualizado**: O status do pedido mudará para "pago" ou "parcial"
3. **Crédito do Cliente**: Se houver pagamento excedente, será adicionado ao crédito do cliente
4. **Histórico**: O pagamento aparecerá no histórico de movimentações

### 4. Funcionalidades Adicionais

#### Transferência de Crédito
- Se um cliente tem crédito disponível, você pode transferir para outro pagamento
- Clique em "Transferir Crédito" ao lado do cliente
- Selecione o pagamento de destino e o valor

#### Filtros e Busca
- Use os filtros para encontrar pagamentos específicos
- Busque por número do pedido, cliente ou referência
- Filtre por status: pendente, pago, parcial, vencido

## 🔧 Teste Técnico

### Via API (para desenvolvedores)

```bash
# 1. Buscar clientes
curl "http://localhost:3000/api/customers?limit=5"

# 2. Buscar pedidos de um cliente
curl "http://localhost:3000/api/orders?customer_id=1&limit=5"

# 3. Registrar pagamento
curl -X POST "http://localhost:3000/api/admin/payments" \
  -H "Content-Type: application/json" \
  -d '{
    "customerId": 1,
    "orderId": 1,
    "valorPago": 100.00,
    "origem": "transferencia",
    "observacao": "Pagamento de teste"
  }'

# 4. Verificar pagamentos
curl "http://localhost:3000/api/admin/payments?customerId=1"
```

### Via Script Node.js

```bash
# Executar o script de teste
node scripts/test-payment-registration.js
```

## 📊 Estrutura dos Dados

### Tabela `customer_payments`
```sql
CREATE TABLE customer_payments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  order_id INT,
  proforma_id INT,
  valor_pago DECIMAL(15,2) NOT NULL,
  data_pagamento DATETIME DEFAULT CURRENT_TIMESTAMP,
  origem ENUM('dinheiro','transferencia','credito_cliente','outro') DEFAULT 'outro',
  observacao VARCHAR(255),
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (order_id) REFERENCES orders(id),
  FOREIGN KEY (proforma_id) REFERENCES proforma_invoices(id)
);
```

### Tabela `customer_credits`
```sql
CREATE TABLE customer_credits (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  valor DECIMAL(15,2) NOT NULL,
  descricao VARCHAR(255),
  data_credito DATETIME DEFAULT CURRENT_TIMESTAMP,
  usado_em_pagamento_id INT DEFAULT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (usado_em_pagamento_id) REFERENCES customer_payments(id)
);
```

## 🎯 Cenários de Teste

### Cenário 1: Pagamento Normal
1. Pedido: $1,000.00
2. Pagamento: $1,000.00
3. Resultado: Status "pago"

### Cenário 2: Pagamento Parcial
1. Pedido: $1,000.00
2. Pagamento: $500.00
3. Resultado: Status "parcial", restante $500.00

### Cenário 3: Pagamento Excedente
1. Pedido: $1,000.00
2. Pagamento: $1,200.00
3. Resultado: Status "pago", crédito $200.00

### Cenário 4: Transferência de Crédito
1. Cliente A tem crédito de $300.00
2. Transferir $200.00 para pedido do Cliente B
3. Resultado: Cliente A crédito $100.00, pedido B pago parcialmente

## ⚠️ Validações do Sistema

### Validações de Entrada
- ✅ Valor do pagamento é obrigatório
- ✅ Cliente deve existir no sistema
- ✅ Pedido deve existir (se fornecido)
- ✅ Proforma deve existir (se fornecida)

### Validações de Negócio
- ✅ Pagamento excedente só é permitido se marcado
- ✅ Transferência de crédito só se houver saldo disponível
- ✅ Data de pagamento não pode ser futura (opcional)

## 🐛 Troubleshooting

### Problemas Comuns

1. **"Cliente não encontrado"**
   - Verifique se o cliente existe na base de dados
   - Confirme se o nome está correto

2. **"Pedido não encontrado"**
   - Verifique se o pedido existe
   - Confirme se o ID do pedido está correto

3. **"Erro ao registrar pagamento"**
   - Verifique a conexão com o banco de dados
   - Confirme se todas as tabelas existem
   - Verifique os logs do servidor

### Logs Úteis

```bash
# Ver logs do Next.js
npm run dev

# Ver logs do banco de dados
tail -f /var/log/mysql/error.log
```

## 📈 Métricas de Sucesso

- ✅ Pagamento registrado com sucesso
- ✅ Status do pedido atualizado
- ✅ Lista de pagamentos atualizada
- ✅ Crédito do cliente atualizado (se aplicável)
- ✅ Histórico de movimentações atualizado

## 🔄 Próximos Passos

1. **Testar todos os cenários** listados acima
2. **Verificar integração** com outras partes do sistema
3. **Testar performance** com muitos pagamentos
4. **Implementar relatórios** de pagamentos
5. **Adicionar notificações** por email

---

**🎉 Sistema de Pagamentos Pronto para Teste!**

Para começar, acesse a área de pagamentos e registre seu primeiro pagamento de teste. 