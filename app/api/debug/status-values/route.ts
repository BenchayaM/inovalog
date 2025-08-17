import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function GET() {
  try {
    // Buscar todos os valores únicos de status_pedido
    const result = await executeQuery(`
      SELECT DISTINCT status_pedido, COUNT(*) as count
      FROM orders 
      WHERE status_pedido IS NOT NULL
      GROUP BY status_pedido
      ORDER BY status_pedido
    `) as any[]

    return NextResponse.json({
      success: true,
      data: result
    })

  } catch (error) {
    console.error("Erro ao buscar valores de status:", error)
    return NextResponse.json(
      { error: "Erro interno do servidor" },
      { status: 500 }
    )
  }
}
