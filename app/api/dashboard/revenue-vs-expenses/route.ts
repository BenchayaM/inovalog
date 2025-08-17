import { NextResponse } from "next/server"
import { query } from "@/lib/database"

export async function GET() {
  try {
    console.log("=== API: Revenue vs Expenses ===")

    // 1. Buscar receita total
    const revenueQuery = `
      SELECT 
        COALESCE(SUM(valor_total), 0) as total_revenue,
        COUNT(*) as total_orders
      FROM orders
    `
    const revenueResult = await query(revenueQuery) as any[]
    const revenue = revenueResult[0] || { total_revenue: 0, total_orders: 0 }

    // 2. Calcular despesas estimadas baseadas em percentuais da indústria
    const totalRevenue = revenue.total_revenue || 0
    
    // Percentuais estimados baseados na indústria de exportação
    const expensePercentages = {
      costOfGoods: 0.65,      // 65% - Custo das mercadorias vendidas
      operationalCosts: 0.15,  // 15% - Custos operacionais (frete, logística)
      administrativeCosts: 0.10, // 10% - Custos administrativos
      marketingCosts: 0.05,    // 5% - Marketing e vendas
      financialCosts: 0.03,    // 3% - Custos financeiros
      taxesAndFees: 0.02      // 2% - Impostos e taxas
    }

    const expenses = {
      costOfGoods: totalRevenue * expensePercentages.costOfGoods,
      operationalCosts: totalRevenue * expensePercentages.operationalCosts,
      administrativeCosts: totalRevenue * expensePercentages.administrativeCosts,
      marketingCosts: totalRevenue * expensePercentages.marketingCosts,
      financialCosts: totalRevenue * expensePercentages.financialCosts,
      taxesAndFees: totalRevenue * expensePercentages.taxesAndFees
    }

    const totalExpenses = Object.values(expenses).reduce((sum, value) => sum + value, 0)
    const netProfit = totalRevenue - totalExpenses
    const profitMargin = totalRevenue > 0 ? (netProfit / totalRevenue) * 100 : 0

    // 3. Buscar dados dos últimos 6 meses para tendências
    const monthlyDataQuery = `
      SELECT 
        DATE_FORMAT(created_at, '%Y-%m') as month,
        COUNT(*) as orders_count,
        COALESCE(SUM(valor_total), 0) as monthly_revenue
      FROM orders 
      WHERE created_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
      GROUP BY DATE_FORMAT(created_at, '%Y-%m')
      ORDER BY month DESC
    `
    const monthlyData = await query(monthlyDataQuery) as any[]

    // 4. Calcular dados mensais com despesas estimadas
    const monthlyRevenueVsExpenses = monthlyData.map((month: any) => {
      const monthlyRevenue = month.monthly_revenue || 0
      const monthlyExpenses = monthlyRevenue * 0.95 // 95% de despesas estimadas
      const monthlyProfit = monthlyRevenue - monthlyExpenses
      
      return {
        month: month.month,
        revenue: monthlyRevenue,
        expenses: monthlyExpenses,
        profit: monthlyProfit,
        ordersCount: month.orders_count
      }
    })

    return NextResponse.json({
      success: true,
      data: {
        summary: {
          totalRevenue: totalRevenue,
          totalExpenses: totalExpenses,
          netProfit: netProfit,
          profitMargin: profitMargin,
          totalOrders: revenue.total_orders
        },
        expenses: {
          costOfGoods: expenses.costOfGoods,
          operationalCosts: expenses.operationalCosts,
          administrativeCosts: expenses.administrativeCosts,
          marketingCosts: expenses.marketingCosts,
          financialCosts: expenses.financialCosts,
          taxesAndFees: expenses.taxesAndFees
        },
        monthlyData: monthlyRevenueVsExpenses,
        expensePercentages: expensePercentages
      }
    })

  } catch (error) {
    console.error("Erro ao calcular revenue vs expenses:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao calcular receita vs despesas",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 }
    )
  }
} 