import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

function getStatus(pedido: any, totalPago: number) {
  const hoje = new Date()
  // Não há data_vencimento, então só considera pago, parcial ou pendente
  if (totalPago >= pedido.valor_total) return { status: "paid", statusLabel: "Pago" }
  if (totalPago > 0 && totalPago < pedido.valor_total) return { status: "partial", statusLabel: "Parcial" }
  return { status: "pending", statusLabel: "Pendente" }
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const customerId = parseInt(id)
    if (!customerId) {
      return NextResponse.json({ success: false, error: "ID do cliente inválido" }, { status: 400 })
    }

    // Buscar pedidos do cliente (incluindo status_pedido) - ordenados do mais recente ao mais antigo
    const orders = await executeQuery(
      `SELECT 
        id, 
        numero, 
        moeda, 
        data_pedido, 
        status_pedido,
        status_finalizado
       FROM orders o 
       WHERE customer_id = ?
       ORDER BY o.id DESC`,
      [customerId]
    ) as any[]

    // Buscar regras de desconto do cliente
    const rulesQuery = `
      SELECT categoria, tipo, percentual, created_at 
      FROM customer_discount_rules 
      WHERE customer_id = ? AND ativo = 1
    `
    const allRules = await executeQuery(rulesQuery, [customerId]) as any[];
    console.log("🔍 Todas as regras de desconto do cliente:", allRules);

    // Função para calcular preço personalizado
    const calculatePersonalizedPrice = (basePrice: number, categoryName: string, validRules: any[]) => {
      let totalPercentage = 0
      
      for (const rule of validRules) {
        if (rule.categoria === categoryName || rule.categoria === 'Todos os Produtos') {
          if (rule.tipo === 'desconto') {
            totalPercentage -= rule.percentual
          } else {
            totalPercentage += rule.percentual
          }
        }
      }
      
      const finalPrice = basePrice * (1 + totalPercentage / 100)
      return Math.max(0, finalPrice) // Garantir que não seja negativo
    }

    // Congelar valores SEMPRE pelo que está gravado no pedido (NUNCA usar proforma para orderValue)
    const ordersWithPersonalizedValues = await Promise.all(orders.map(async (order) => {
      // SEMPRE usar valores gravados nos itens/serviços do pedido para orderValue
      const itemsResult = await executeQuery(`SELECT COALESCE(SUM(valor_total),0) AS total_itens FROM order_items WHERE order_id = ?`, [order.id]) as any[]
      const servicesResult = await executeQuery(`SELECT COALESCE(SUM(valor*quantidade),0) AS total_servicos FROM order_services WHERE order_id = ?`, [order.id]) as any[]
      const valorTotal = Number(itemsResult[0]?.total_itens || 0) + Number(servicesResult[0]?.total_servicos || 0)
      return { ...order, valor_total: valorTotal }
    }));

    // Buscar proformas vinculadas aos pedidos do cliente
    const proformas = await executeQuery(
      `SELECT p.id, p.numero, p.order_id, p.subtotal, p.moeda, p.data_emissao FROM proforma_invoices p
       JOIN orders o ON p.order_id = o.id WHERE o.customer_id = ?`,
      [customerId]
    ) as any[]

    // Buscar itens das proformas para calcular o valor total
    const proformaItems = await executeQuery(
      `SELECT pi.proforma_id, SUM(pi.valor_total) as total_itens 
       FROM proforma_items pi 
       JOIN proforma_invoices p ON pi.proforma_id = p.id 
       JOIN orders o ON p.order_id = o.id 
       WHERE o.customer_id = ? 
       GROUP BY pi.proforma_id`,
      [customerId]
    ) as any[]

    // Buscar serviços das proformas para calcular o valor total
    const proformaServices = await executeQuery(
      `SELECT ps.proforma_id, SUM(ps.valor_total) as total_servicos 
       FROM proforma_services ps 
       JOIN proforma_invoices p ON ps.proforma_id = p.id 
       JOIN orders o ON p.order_id = o.id 
       WHERE o.customer_id = ? 
       GROUP BY ps.proforma_id`,
      [customerId]
    ) as any[]

    // Buscar pagamentos realizados pelo cliente
    const pagamentos = await executeQuery(
      `SELECT * FROM customer_payments WHERE customer_id = ? ORDER BY data_pagamento DESC`,
      [customerId]
    ) as any[]

    // Buscar créditos do cliente (incluindo todos os tipos)
    const creditos = await executeQuery(
      `SELECT 
        id, 
        customer_id, 
        valor, 
        descricao, 
        data_credito, 
        usado_em_pagamento_id
       FROM customer_credits 
       WHERE customer_id = ? 
       ORDER BY data_credito DESC`,
      [customerId]
    ) as any[]

    // Calcular total pago
    const totalPaid = pagamentos.reduce((acc: number, p: any) => acc + Number(p.valor_pago), 0)
    
    // Calcular crédito disponível (soma de todos os créditos - positivos e negativos)
    const clientCredit = creditos.reduce((acc: number, c: any) => acc + Number(c.valor), 0)
    
        // Debug: Log dos créditos encontrados
    console.log('=== DEBUG CRÉDITOS ===')
    console.log('Cliente ID:', customerId)
    console.log('Query executada:', `SELECT * FROM customer_credits WHERE customer_id = ${customerId}`)
    console.log('Total de créditos encontrados:', creditos.length)
    console.log('Créditos detalhados:', creditos.map(c => ({ 
      id: c.id, 
      valor: c.valor, 
      descricao: c.descricao,
      data_credito: c.data_credito,
      usado_em_pagamento_id: c.usado_em_pagamento_id
    })))
    console.log('Total de créditos (soma):', clientCredit)
    console.log('Total pago:', totalPaid)
    console.log('ClientCredit calculado (disponível):', clientCredit)
    console.log('========================')

    // Montar lista de pagamentos para a tabela
    const payments = ordersWithPersonalizedValues.map((order, idx) => {
      // Proforma vinculada ao pedido (pode ser null)
      const proforma = proformas.find((p) => p.order_id === order.id)
      // Pagamentos vinculados ao pedido
      const pagos = pagamentos.filter((p) => p.order_id === order.id)
      const paidAmount = pagos.reduce((acc, p) => acc + Number(p.valor_pago), 0)
      
      // Calcular valor total da proforma (soma de itens + serviços como na área do administrador)
      let piValue = 0
      if (proforma) {
        // Buscar total dos itens da proforma
        const proformaItemsTotal = proformaItems.find(pi => pi.proforma_id === proforma.id)
        const totalItens = proformaItemsTotal ? Number(proformaItemsTotal.total_itens) : 0
        
        // Buscar total dos serviços da proforma
        const proformaServicesTotal = proformaServices.find(ps => ps.proforma_id === proforma.id)
        const totalServicos = proformaServicesTotal ? Number(proformaServicesTotal.total_servicos) : 0
        
        // Soma total (mesma lógica da área do administrador)
        piValue = totalItens + totalServicos
      }
      
      // Calcular valor restante - permite valores negativos para mostrar crédito
      const remaining = order.valor_total - paidAmount
      
      // Usar o status_pedido do banco de dados em vez do status calculado
      const status = order.status_pedido || 'aguardando_analise'
      const statusLabel = getStatusLabel(status)
      
      return {
        id: order.id,
        reference: `PAG-${order.data_pedido ? new Date(order.data_pedido).getFullYear() : '0000'}-${String(order.id).padStart(4, '0')}`,
        orderNumber: order.numero,
        proformaNumber: proforma ? proforma.numero : null, // Adicionar número da proforma
        dueDate: order.data_pedido
          ? (typeof order.data_pedido === 'string'
              ? order.data_pedido.slice(0, 10)
              : order.data_pedido instanceof Date
                ? order.data_pedido.toISOString().slice(0, 10)
                : String(order.data_pedido).slice(0, 10))
          : '', // Fallback para data_pedido
        orderValue: Number(order.valor_total),
        piValue,
        paidAmount,
        remaining,
        status,
        statusLabel,
        status_finalizado: order.status_finalizado || 'nao_finalizado',
      }
    })

    // Calcular dívida total (soma dos restantes POSITIVOS apenas)
    const totalDebt = payments.reduce((sum, p) => {
      // Só incluir valores positivos (dívidas reais)
      const debtAmount = p.remaining > 0 ? p.remaining : 0
      return sum + debtAmount
    }, 0)

    // Debug: Log da dívida total
    console.log('=== DEBUG DÍVIDA TOTAL ===')
    console.log('Cliente ID:', customerId)
    console.log('Total de pedidos:', ordersWithPersonalizedValues.length)
    console.log('Pedidos com detalhes:', payments.map(p => ({
      orderNumber: p.orderNumber,
      orderValue: p.orderValue,
      paidAmount: p.paidAmount,
      remaining: p.remaining,
      isDebt: p.remaining > 0
    })))
    console.log('Total Debt calculado (apenas valores positivos):', totalDebt)
    console.log('==========================')

    // Calcular total de compras (soma de todos os pedidos)
    const totalPurchases = ordersWithPersonalizedValues.reduce((sum, order) => sum + Number(order.valor_total), 0)

    // Total de pedidos
    const totalOrders = ordersWithPersonalizedValues.length

    console.log('=== RESPOSTA FINAL DA API ===')
    console.log('clientCredit sendo retornado:', clientCredit)
    console.log('totalPaid:', totalPaid)
    console.log('totalDebt:', totalDebt)
    console.log('=============================')
    
    return NextResponse.json({
      success: true,
      clientCredit,
      totalPaid,
      totalDebt,
      totalPurchases,
      totalOrders,
      payments,
    })
  } catch (error) {
    return NextResponse.json({ success: false, error: "Erro ao consultar extrato financeiro", details: error instanceof Error ? error.message : error }, { status: 500 })
  }
} 

// Função para mapear status_pedido para labels em português
function getStatusLabel(status: string): string {
  const statusMap: { [key: string]: string } = {
    'aguardando_analise': 'Aguardando Análise',
    'aguardando_proforma': 'Aguardando Proforma',
    'confirmado': 'Confirmado',
    'producao': 'Produção',
    'carregamento': 'Carregamento',
    'transporte': 'Transporte',
    'entregue': 'Entregue',
    'cancelado': 'Cancelado',
    'pendente': 'Pendente',
    'em_analise': 'Em Análise',
    'aprovado': 'Aprovado',
    'rejeitado': 'Rejeitado'
  }
  return statusMap[status] || status
} 