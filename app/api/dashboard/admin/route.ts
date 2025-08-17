import { NextResponse } from "next/server"
import { query } from "@/lib/database"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const period = searchParams.get('period') || 'month'
    
    console.log("=== API: Dashboard do Administrador ===")
    console.log("Período selecionado:", period)
    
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

    // 1. Buscar métricas gerais com filtro de período
    const metricsQuery = `
      SELECT 
        (SELECT COUNT(*) FROM orders WHERE created_at >= ?) as total_orders,
        (SELECT COUNT(*) FROM orders WHERE status_pedido IN ('aguardando_proforma', 'aguardando_analise', 'proforma_disponivel') AND created_at >= ?) as active_orders,
        (SELECT COUNT(*) FROM quotes WHERE status IN ('pendente', 'em_analise', 'respondida') AND created_at >= ?) as pending_quotes,
        (SELECT COUNT(*) FROM customers WHERE ativo = 1 AND created_at >= ?) as total_customers,
        (SELECT COUNT(*) FROM products WHERE ativo = 1) as total_products,
        (
          SELECT COALESCE(SUM(
            COALESCE((SELECT SUM(oi.valor_total) FROM order_items oi WHERE oi.order_id = o.id), 0) +
            COALESCE((SELECT SUM(os.valor * os.quantidade) FROM order_services os WHERE os.order_id = o.id), 0)
          ), 0) FROM orders o WHERE o.created_at >= ?
        ) as total_revenue,
        (
          SELECT COALESCE(SUM(
            COALESCE((SELECT SUM(oi.valor_total) FROM order_items oi WHERE oi.order_id = o.id), 0) +
            COALESCE((SELECT SUM(os.valor * os.quantidade) FROM order_services os WHERE os.order_id = o.id), 0)
          ), 0) FROM orders o WHERE o.status_pedido = 'delivered' AND o.created_at >= ?
        ) as revenue_current_period,
        (
          SELECT COALESCE(SUM(
            COALESCE((SELECT SUM(oi.valor_total) FROM order_items oi WHERE oi.order_id = o.id), 0) +
            COALESCE((SELECT SUM(os.valor * os.quantidade) FROM order_services os WHERE os.order_id = o.id), 0)
          ), 0) FROM orders o WHERE o.status_pedido = 'delivered' AND o.created_at >= ? AND o.created_at < ?
        ) as revenue_previous_period
    `
    const metricsResult = await query(metricsQuery, [
      startDateStr, startDateStr, startDateStr, startDateStr, startDateStr, startDateStr, 
      startDateStr, previousStartDateStr
    ]) as any[]
    const metrics = metricsResult[0] || {
      total_orders: 0,
      active_orders: 0,
      pending_quotes: 0,
      total_customers: 0,
      total_products: 0,
      total_revenue: 0,
      revenue_30d: 0,
      revenue_previous_30d: 0
    }

    // 2. Buscar pedidos recentes do período
    const recentOrdersQuery = `
      SELECT 
        o.id,
        o.numero,
        o.data_pedido,
        o.status_pedido,
        o.moeda,
        c.nome as cliente_nome,
        COUNT(oi.id) as total_items,
        (
          COALESCE((SELECT SUM(oi2.valor_total) FROM order_items oi2 WHERE oi2.order_id = o.id), 0) +
          COALESCE((SELECT SUM(os.valor * os.quantidade) FROM order_services os WHERE os.order_id = o.id), 0)
        ) as valor_total
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE o.created_at >= ?
      GROUP BY o.id
      ORDER BY o.created_at DESC
      LIMIT 10
    `
    const recentOrders = await query(recentOrdersQuery, [startDateStr]) as any[]

    // 3. Buscar estatísticas por status de pedidos do período
    const orderStatusStatsQuery = `
      SELECT 
        status_pedido,
        COUNT(*) as count
      FROM orders 
      WHERE status_pedido IS NOT NULL AND created_at >= ?
      GROUP BY status_pedido
      ORDER BY count DESC
    `
    const orderStatusStats = await query(orderStatusStatsQuery, [startDateStr]) as any[]

    // 4. Buscar estatísticas por status de cotações do período
    const quoteStatusStatsQuery = `
      SELECT 
        status,
        COUNT(*) as count
      FROM quotes 
      WHERE status IS NOT NULL AND created_at >= ?
      GROUP BY status
      ORDER BY count DESC
    `
    const quoteStatusStats = await query(quoteStatusStatsQuery, [startDateStr]) as any[]

    // 5. Calcular tendências do período
    const trendsQuery = `
      SELECT 
        (SELECT COUNT(*) FROM orders WHERE created_at >= ?) as orders_current_period,
        (SELECT COUNT(*) FROM orders WHERE created_at >= ? AND created_at < ?) as orders_previous_period,
        (SELECT COUNT(*) FROM quotes WHERE created_at >= ?) as quotes_current_period,
        (SELECT COUNT(*) FROM quotes WHERE created_at >= ? AND created_at < ?) as quotes_previous_period
    `
    const trendsResult = await query(trendsQuery, [
      startDateStr, previousStartDateStr, startDateStr, 
      startDateStr, previousStartDateStr, startDateStr
    ]) as any[]
    const trends = trendsResult[0] || {
      orders_current_period: 0,
      orders_previous_period: 0,
      quotes_current_period: 0,
      quotes_previous_period: 0
    }

    // Calcular mudanças percentuais
    const ordersChange = trends.orders_previous_period > 0 
      ? ((trends.orders_current_period - trends.orders_previous_period) / trends.orders_previous_period * 100).toFixed(1)
      : trends.orders_current_period > 0 ? "100" : "0"
    
    const quotesChange = trends.quotes_previous_period > 0
      ? ((trends.quotes_current_period - trends.quotes_previous_period) / trends.quotes_previous_period * 100).toFixed(1)
      : trends.quotes_current_period > 0 ? "100" : "0"

    const revenueChange = metrics.revenue_previous_period > 0
      ? ((metrics.revenue_current_period - metrics.revenue_previous_period) / metrics.revenue_previous_period * 100).toFixed(1)
      : metrics.revenue_current_period > 0 ? "100" : "0"

    return NextResponse.json({
      success: true,
      data: {
        metrics: {
          totalProducts: metrics.total_products,
          orders: metrics.total_orders,
          pendingQuotes: metrics.pending_quotes,
          newClients: metrics.total_customers,
          ordersChange: ordersChange,
          quotesChange: quotesChange,
          revenueChange: revenueChange
        },
        recentOrders: recentOrders,
        orderStatusStats: orderStatusStats,
        quoteStatusStats: quoteStatusStats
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