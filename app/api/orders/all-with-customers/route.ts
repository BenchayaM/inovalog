import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function GET() {
  try {
    console.log("=== API: Buscar todos os pedidos com clientes ===")

    // Buscar todos os pedidos com dados do cliente (sem reajuste inicialmente)
    const ordersQuery = `
      SELECT 
        o.id,
        o.numero,
        o.customer_id,
        o.data_pedido,
        o.status_pedido,
        o.valor_total,
        o.moeda,
        o.observacoes,
        o.status_proforma,
        c.nome as customer_nome,
        (
          COALESCE((SELECT SUM(oi.valor_total) FROM order_items oi WHERE oi.order_id = o.id), 0) +
          COALESCE((SELECT SUM(os.valor * os.quantidade) FROM order_services os WHERE os.order_id = o.id), 0)
        ) as valor_total_calculado,
        COALESCE(SUM(cp.valor_pago), 0) AS valor_pago,
        p.id as proforma_id,
        p.numero as proforma_numero,
        (
          COALESCE((SELECT SUM(pi.valor_total) FROM proforma_items pi WHERE pi.proforma_id = p.id), 0) +
          COALESCE((SELECT SUM(ps.valor_total) FROM proforma_services ps WHERE ps.proforma_id = p.id), 0)
        ) as valor_proforma
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      LEFT JOIN customer_payments cp ON cp.order_id = o.id
      LEFT JOIN proforma_invoices p ON p.order_id = o.id
      GROUP BY o.id
      ORDER BY o.id DESC
    `

    const orders = await executeQuery(ordersQuery) as any[]
    console.log(`Encontrados ${orders.length} pedidos`)

    // Calcular valores sempre baseados nos valores gravados do pedido (não da proforma)
    const ordersWithPersonalizedValues = await Promise.all(orders.map(async (order) => {
      // Sempre usar os valores gravados do pedido (order_items + order_services)
      const itemsResult = await executeQuery(`SELECT COALESCE(SUM(valor_total),0) AS total_itens FROM order_items WHERE order_id = ?`, [order.id]) as any[]
      const servicesResult = await executeQuery(`SELECT COALESCE(SUM(valor*quantidade),0) AS total_servicos FROM order_services WHERE order_id = ?`, [order.id]) as any[]
      const valorComReajuste = Number(itemsResult[0]?.total_itens || 0) + Number(servicesResult[0]?.total_servicos || 0)

      // Calcular valor restante com reajuste
      const valorRestanteComReajuste = valorComReajuste - order.valor_pago;

      return {
        ...order,
        valor_com_reajuste: valorComReajuste,
        valor_restante_com_reajuste: valorRestanteComReajuste
      };
    }));

    return NextResponse.json({
      success: true,
      data: ordersWithPersonalizedValues,
      message: "Pedidos carregados com sucesso"
    })

  } catch (error) {
    console.error("Erro ao buscar pedidos:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Falha ao buscar pedidos",
        details: error instanceof Error ? error.message : "Erro desconhecido"
      },
      { status: 500 }
    )
  }
} 