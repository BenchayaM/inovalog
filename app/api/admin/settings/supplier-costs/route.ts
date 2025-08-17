import { NextResponse } from "next/server"
import { query } from "@/lib/database"

export async function GET() {
  try {
    console.log('💰 Debug: Calculando custos totais dos fornecedores...')
    
    // Buscar todos os itens dos pedidos com custos de aquisição dos produtos
    const supplierCosts = await query(
      `SELECT 
        oi.id as order_item_id,
        oi.order_id,
        oi.product_id,
        oi.quantidade,
        oi.valor_total as sale_value,
        p.preco_aquisicao as cost_price,
        p.nome as product_name,
        s.id as supplier_id,
        s.nome_empresa as supplier_name,
        (oi.quantidade * p.preco_aquisicao) as total_cost
       FROM order_items oi
       JOIN products p ON oi.product_id = p.id
       JOIN suppliers s ON p.supplier_id = s.id
       JOIN orders o ON oi.order_id = o.id
       WHERE o.status_pedido IN ('aprovado', 'em_producao', 'enviado', 'entregue', 'aguardando_proforma', 'proforma_disponivel')
         AND p.preco_aquisicao > 0
       ORDER BY s.nome_empresa, p.nome`
    ) as any[]
    
    console.log('💰 Debug: Itens encontrados:', supplierCosts.length)
    
    // Calcular custo total
    const totalCosts = supplierCosts.reduce((sum, item) => {
      return sum + Number(item.total_cost || 0)
    }, 0)
    
    // Agrupar por fornecedor
    const costsBySupplier = supplierCosts.reduce((acc, item) => {
      const supplierId = item.supplier_id
      if (!acc[supplierId]) {
        acc[supplierId] = {
          supplier_id: supplierId,
          supplier_name: item.supplier_name,
          total_cost: 0,
          items: []
        }
      }
      acc[supplierId].total_cost += Number(item.total_cost || 0)
      acc[supplierId].items.push({
        order_item_id: item.order_item_id,
        order_id: item.order_id,
        product_id: item.product_id,
        product_name: item.product_name,
        quantidade: item.quantidade,
        cost_price: Number(item.cost_price || 0),
        total_cost: Number(item.total_cost || 0)
      })
      return acc
    }, {} as any)
    
    console.log('💰 Debug: Custos por fornecedor:')
    Object.values(costsBySupplier).forEach((supplier: any) => {
      console.log(`   - ${supplier.supplier_name}: $${supplier.total_cost.toFixed(2)}`)
    })
    console.log('💰 Debug: Custo total geral: $', totalCosts.toFixed(2))
    
    const responseData = {
      success: true,
      totalCosts: totalCosts,
      costsBySupplier: Object.values(costsBySupplier),
      itemCount: supplierCosts.length,
      supplierCount: Object.keys(costsBySupplier).length
    }
    
    return NextResponse.json(responseData)
  } catch (error) {
    console.error('❌ Erro ao calcular custos dos fornecedores:', error)
    return NextResponse.json(
      { 
        success: false,
        error: 'Erro interno do servidor',
        totalCosts: 0,
        costsBySupplier: [],
        itemCount: 0,
        supplierCount: 0
      },
      { status: 500 }
    )
  }
}
