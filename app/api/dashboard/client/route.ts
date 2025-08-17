import { NextResponse } from "next/server"
import { query } from "@/lib/database"
import { validateSession } from "@/lib/auth-utils"

// Função para extrair session token
function getSessionToken(request: Request): string | null {
  const cookies = request.headers.get("cookie") || ""
  const sessionTokenMatch = cookies.match(/session-token=([^;]+)/)
  return sessionTokenMatch?.[1] || null
}

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || 'month'
    
    console.log("=== API: Dashboard do Cliente ===")
    console.log("Período selecionado:", period)

    // 1. Verificar autenticação
    const sessionToken = getSessionToken(request)
    if (!sessionToken) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 })
    }

    const session = await validateSession(sessionToken)
    if (!session) {
      return NextResponse.json({ error: "Sessão inválida" }, { status: 401 })
    }

    const customerId = (session as any).user_id
    console.log("Cliente autenticado:", customerId)
    
    // Calcular datas baseadas no período
    const now = new Date()
    let startDate: Date
    let previousStartDate: Date
    
    switch (period) {
      case 'week':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        previousStartDate = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000)
        break
      case 'quarter':
        startDate = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1)
        previousStartDate = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3 - 3, 1)
        break
      case 'year':
        startDate = new Date(now.getFullYear(), 0, 1)
        previousStartDate = new Date(now.getFullYear() - 1, 0, 1)
        break
      default: // month
        startDate = new Date(now.getFullYear(), now.getMonth(), 1)
        previousStartDate = new Date(now.getFullYear(), now.getMonth() - 1, 1)
        break
    }
    
    const startDateStr = startDate.toISOString().split('T')[0]
    const previousStartDateStr = previousStartDate.toISOString().split('T')[0]

    // 2. Buscar métricas do cliente com filtro de período
    const metricsQuery = `
      SELECT 
        (SELECT COUNT(*) FROM quotes WHERE customer_id = ? AND status IN ('pendente', 'em_analise', 'respondida') AND created_at >= ?) as active_quotes,
        (SELECT COUNT(*) FROM orders WHERE customer_id = ? AND status_pedido IN ('Producao', 'Carregamento', 'Transporte', 'aguardando_proforma', 'aguardando_analise', 'proforma_disponivel') AND created_at >= ?) as active_orders,
        (SELECT COUNT(*) FROM quotes WHERE customer_id = ? AND status = 'aprovada' AND created_at >= ?) as approved_quotes_period,
        (SELECT COUNT(*) FROM orders WHERE customer_id = ? AND status_pedido = 'Transporte' AND created_at >= ?) as pending_deliveries
    `
    const metricsResult = await query(metricsQuery, [
      customerId, startDateStr, customerId, startDateStr, customerId, startDateStr, customerId, startDateStr
    ])
    const metrics = (metricsResult as any[])[0] || {
      active_quotes: 0,
      active_orders: 0,
      approved_quotes_30d: 0,
      pending_deliveries: 0
    }

    // 3. Buscar cotações recentes do período
    const recentQuotesQuery = `
      SELECT 
        q.id,
        q.numero,
        q.data_solicitacao,
        q.status,
        q.valor_total,
        COUNT(qi.id) as total_items
      FROM quotes q
      LEFT JOIN quote_items qi ON q.id = qi.quote_id
      WHERE q.customer_id = ? AND q.created_at >= ?
      GROUP BY q.id
      ORDER BY q.created_at DESC
      LIMIT 5
    `
    const recentQuotes = await query(recentQuotesQuery, [customerId, startDateStr])

    // 4. Buscar pedidos recentes do período
    const recentOrdersQuery = `
      SELECT 
        o.id,
        o.numero,
        o.data_pedido,
        o.status_pedido,
        o.moeda,
        COUNT(oi.id) as total_items,
        (
          COALESCE((SELECT SUM(oi2.valor_total) FROM order_items oi2 WHERE oi2.order_id = o.id), 0) +
          COALESCE((SELECT SUM(os.valor * os.quantidade) FROM order_services os WHERE os.order_id = o.id), 0)
        ) as valor_total
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE o.customer_id = ? AND o.created_at >= ?
      GROUP BY o.id
      ORDER BY o.created_at DESC
      LIMIT 5
    `
    const recentOrders = await query(recentOrdersQuery, [customerId, startDateStr])

    // 5. Buscar pedidos em rastreamento do período (sem tracking_number e tracking_carrier)
    const trackingOrdersQuery = `
      SELECT 
        o.id,
        o.numero,
        o.status_pedido
      FROM orders o
      WHERE o.customer_id = ? 
        AND o.status_pedido = 'Transporte'
        AND o.created_at >= ?
      ORDER BY o.created_at DESC
      LIMIT 3
    `
    const trackingOrders = await query(trackingOrdersQuery, [customerId, startDateStr])

    // 6. Calcular tendências do período (comparação com período anterior)
    const trendsQuery = `
      SELECT 
        (SELECT COUNT(*) FROM quotes WHERE customer_id = ? AND created_at >= ?) as quotes_current_period,
        (SELECT COUNT(*) FROM quotes WHERE customer_id = ? AND created_at >= ? AND created_at < ?) as quotes_previous_period,
        (SELECT COUNT(*) FROM orders WHERE customer_id = ? AND created_at >= ?) as orders_current_period,
        (SELECT COUNT(*) FROM orders WHERE customer_id = ? AND created_at >= ? AND created_at < ?) as orders_previous_period
    `
    const trendsResult = await query(trendsQuery, [
      customerId, startDateStr, customerId, previousStartDateStr, startDateStr,
      customerId, startDateStr, customerId, previousStartDateStr, startDateStr
    ])
    const trends = (trendsResult as any[])[0] || {
      quotes_current_period: 0,
      quotes_previous_period: 0,
      orders_current_period: 0,
      orders_previous_period: 0
    }

    // Calcular mudanças percentuais
    const quotesChange = trends.quotes_previous_period > 0 
      ? ((trends.quotes_current_period - trends.quotes_previous_period) / trends.quotes_previous_period * 100).toFixed(1)
      : trends.quotes_current_period > 0 ? "100" : "0"
    
    const ordersChange = trends.orders_previous_period > 0
      ? ((trends.orders_current_period - trends.orders_previous_period) / trends.orders_previous_period * 100).toFixed(1)
      : trends.orders_current_period > 0 ? "100" : "0"

    return NextResponse.json({
      success: true,
      data: {
        metrics: {
          activeQuotes: metrics.active_quotes,
          activeOrders: metrics.active_orders,
          approvedQuotes: metrics.approved_quotes_period,
          pendingDeliveries: metrics.pending_deliveries,
          quotesChange: quotesChange,
          ordersChange: ordersChange
        },
        recentQuotes: Array.isArray(recentQuotes) ? recentQuotes : [],
        recentOrders: Array.isArray(recentOrders) ? recentOrders : [],
        trackingOrders: Array.isArray(trackingOrders) ? trackingOrders : []
      }
    })

  } catch (error) {
    console.error("Erro ao buscar dados do dashboard:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao buscar dados do dashboard",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 }
    )
  }
} 