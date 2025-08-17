import { NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/database"

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const orderId = id
    const body = await request.json()
    const { itemIds } = body // Array com os IDs dos itens na nova ordem

    if (!Array.isArray(itemIds) || itemIds.length === 0) {
      return NextResponse.json(
        { success: false, error: "Lista de IDs dos itens é obrigatória" },
        { status: 400 }
      )
    }

    // Atualizar a ordem dos itens
    for (let i = 0; i < itemIds.length; i++) {
      await query(
        "UPDATE order_items SET ordem = ? WHERE id = ? AND order_id = ?",
        [i, itemIds[i], orderId]
      )
    }

    // Buscar os itens atualizados
    const items = await query(`
      SELECT oi.id, oi.descricao, oi.quantidade, oi.unidade, oi.preco_unitario, oi.valor_total, oi.valor_proforma, oi.ncm, oi.observacoes, oi.incluir_na_proforma, p.nome as produto_nome, p.codigo as produto_codigo, (
        SELECT pi.file_path FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.id ASC LIMIT 1
      ) as file_path
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
      ORDER BY oi.ordem, oi.id
    `, [orderId]) as any[]

    // Mapear itens para o formato esperado pelo frontend
    const mappedItems = (items ?? []).map(item => ({
      id: item.id,
      code: item.produto_codigo || "",
      name: item.produto_nome || item.descricao || "",
      quantity: item.quantidade || 0,
      unit: item.unidade || "",
      unitPrice: item.preco_unitario || 0,
      totalPrice: item.valor_total || 0,
      valorProforma: item.valor_proforma || null,
      ncm: item.ncm || "",
      notes: item.observacoes || "",
      incluir_na_proforma: item.incluir_na_proforma !== undefined ? item.incluir_na_proforma : 1,
      imageUrl: item.file_path || "/placeholder.svg",
    }))

    return NextResponse.json({
      success: true,
      data: {
        items: mappedItems,
        message: "Ordem dos itens atualizada com sucesso"
      }
    })
  } catch (error) {
    console.error("Erro ao reordenar itens:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Falha ao reordenar itens",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 }
    )
  }
} 