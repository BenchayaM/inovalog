import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/database"

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const orderId = params.id

    // Buscar itens do pedido com detalhes do produto
    const itemsQuery = `
      SELECT 
        oi.id,
        oi.order_id,
        oi.product_id,
        oi.quantidade,
        oi.preco_unitario,
        oi.valor_total,
        p.nome as produto_nome,
        p.codigo as produto_codigo,
        p.descricao as produto_descricao,
        p.unidade
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
      ORDER BY oi.ordem, oi.id
    `

    const items = await query(itemsQuery, [orderId])

    return NextResponse.json({
      success: true,
      data: items,
      message: "Itens do pedido carregados com sucesso",
    })
  } catch (error) {
    console.error("Erro ao buscar itens do pedido:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Falha ao carregar itens do pedido",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 },
    )
  }
}
