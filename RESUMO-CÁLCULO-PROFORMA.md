# RESUMO DO CÁLCULO DE PAGAMENTO DE PROFORMA

## 📊 Dados do Pedido Atual (PED-2025-0001)

### Valores Exibidos na Interface:
- **Valor do Pedido**: $1.200,00
- **Valor da PI (Proforma)**: $2.000,00  
- **Valor Pago**: $0,00
- **Restante**: $1.200,00
- **Status**: "Proforma Disponível"

## 🔍 Análise do Cálculo Correto

### 1. **VALOR DO PEDIDO** ($1.200,00)
```
Valor do Pedido = Soma dos Itens + Soma dos Serviços
```

**Como é calculado:**
```sql
-- Itens do pedido
SELECT SUM(valor_total) FROM order_items WHERE order_id = ?

-- Serviços do pedido  
SELECT SUM(valor * quantidade) FROM order_services WHERE order_id = ?

-- Total do pedido
Valor do Pedido = Total Itens + Total Serviços
```

### 2. **VALOR DA PROFORMA** ($2.000,00)
```
Valor da Proforma = Soma dos Itens da Proforma + Soma dos Serviços da Proforma
```

**Como é calculado:**
```sql
-- Itens da proforma
SELECT SUM(valor_total) FROM proforma_items WHERE proforma_id = ?

-- Serviços da proforma
SELECT SUM(valor_total) FROM proforma_services WHERE proforma_id = ?

-- Total da proforma
Valor da Proforma = Total Itens Proforma + Total Serviços Proforma
```

### 3. **VALOR PAGO** ($0,00)
```
Valor Pago = Soma de todos os pagamentos registrados para este pedido
```

**Como é calculado:**
```sql
SELECT SUM(valor_pago) FROM customer_payments WHERE order_id = ?
```

### 4. **VALOR RESTANTE** ($1.200,00)
```
Valor Restante = Valor do Pedido - Valor Pago
```

**Fórmula:**
```sql
Valor Restante = (
  COALESCE((SELECT SUM(valor_total) FROM order_items WHERE order_id = ?), 0) +
  COALESCE((SELECT SUM(valor * quantidade) FROM order_services WHERE order_id = ?), 0)
) - COALESCE(SUM(valor_pago), 0)
```

## 💰 CENÁRIO DE PAGAMENTO

### Quando o cliente pagar $2.000,00 (valor da proforma):

**ANTES do pagamento:**
- Valor do Pedido: $1.200,00
- Valor da Proforma: $2.000,00
- Valor Pago: $0,00
- Restante: $1.200,00

**DEPOIS do pagamento de $2.000,00:**
- Valor do Pedido: $1.200,00
- Valor da Proforma: $2.000,00
- Valor Pago: $2.000,00
- Restante: $0,00
- **Crédito Gerado**: $800,00 ($2.000,00 - $1.200,00)

## 🎯 CÁLCULO DO CRÉDITO

### Fórmula do Crédito:
```
Crédito = Valor Pago - Valor do Pedido
Crédito = $2.000,00 - $1.200,00 = $800,00
```

### Por que usar o Valor do Pedido e não o Valor da Proforma?
1. **Valor do Pedido** = Valor real que o cliente deve pagar
2. **Valor da Proforma** = Valor comercial (pode incluir margens, taxas, etc.)
3. **Crédito** = Excesso pago sobre o valor real do pedido

## 📋 RESUMO EXECUTIVO

### Para o Pagamento de $2.000,00:

| Item | Valor | Observação |
|------|-------|------------|
| **Valor do Pedido** | $1.200,00 | Valor real dos itens + serviços |
| **Valor da Proforma** | $2.000,00 | Valor comercial da proforma |
| **Valor Pago** | $2.000,00 | Pagamento do cliente |
| **Valor Restante** | $0,00 | Pedido quitado |
| **Crédito Gerado** | $800,00 | Excesso para futuras compras |

### Status após pagamento:
- ✅ **Pedido**: Pago (restante = $0,00)
- ✅ **Proforma**: Paga (valor pago = valor proforma)
- ✅ **Cliente**: Tem $800,00 de crédito disponível

## 🔧 IMPLEMENTAÇÃO NO SISTEMA

### API de Pagamentos (`app/api/admin/payments/route.ts`):
```typescript
// Calcular valor real do pedido
const orderItemsResult = await executeQuery(
  `SELECT COALESCE(SUM(valor_total), 0) as total_itens FROM order_items WHERE order_id = ?`,
  [orderId]
)
const orderServicesResult = await executeQuery(
  `SELECT COALESCE(SUM(valor * quantidade), 0) as total_servicos FROM order_services WHERE order_id = ?`,
  [orderId]
)

const calculatedOrderValue = itemsTotal + servicesTotal

// Calcular crédito
const overpayment = Math.max(0, valorPago - calculatedOrderValue)
```

### API de Extrato Financeiro (`app/api/customers/[id]/financial-statement/route.ts`):
```typescript
// Calcular crédito disponível
const clientCredit = creditos.reduce((acc, c) => acc + Number(c.valor), 0)
```

## ✅ CONCLUSÃO

O sistema está **CORRETO** para novos pagamentos. Quando o cliente pagar $2.000,00:

1. **Pedido será quitado** (restante = $0,00)
2. **Crédito de $800,00 será criado** automaticamente
3. **Cliente poderá usar o crédito** em futuras compras

O cálculo está baseado no **valor real do pedido** ($1.200,00), não no valor da proforma ($2.000,00), garantindo que o crédito seja justo e preciso. 