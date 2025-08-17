import { NextRequest, NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params
    const { status } = await request.json()

    // Validar se o status é válido
    const validStatuses = [
      'congelado',
      'aguardando_analise', 
      'aguardando_proforma',
      'proforma_disponivel',
      'Producao',
      'carregamento',
      'Carregamento',
      'transporte',
      'Transporte',
      'finalizado'
    ]

    if (!validStatuses.includes(status)) {
      return NextResponse.json(
        { error: "Status inválido" },
        { status: 400 }
      )
    }

    // Atualizar o status do pedido
    const result = await executeQuery(`
      UPDATE orders 
      SET status_pedido = ?, 
          updated_at = NOW()
      WHERE id = ?
    `, [status, id]) as any[]

    // Verificar se o pedido foi atualizado
    const updatedOrder = await executeQuery(`
      SELECT id, status_pedido 
      FROM orders 
      WHERE id = ?
    `, [id]) as any[]

    if (updatedOrder.length === 0) {
      return NextResponse.json(
        { error: "Pedido não encontrado" },
        { status: 404 }
      )
    }

    return NextResponse.json({
      success: true,
      data: updatedOrder[0]
    })

  } catch (error) {
    console.error("Erro ao atualizar status do pedido:", error)
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    )
  }
}
