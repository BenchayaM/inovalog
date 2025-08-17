import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function GET() {
  try {
    const paymentTypes = await executeQuery(`
      SELECT * FROM payment_types 
      ORDER BY nome
    `)

    return NextResponse.json({
      success: true,
      data: paymentTypes,
    })
  } catch (error) {
    console.error("Erro ao buscar tipos de pagamento:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao buscar tipos de pagamento",
      },
      { status: 500 },
    )
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, ativo } = await request.json()
    
    if (id === undefined || ativo === undefined) {
      return NextResponse.json(
        {
          success: false,
          error: "ID e status são obrigatórios",
        },
        { status: 400 },
      )
    }

    await executeQuery(`
      UPDATE payment_types 
      SET ativo = ? 
      WHERE id = ?
    `, [ativo ? 1 : 0, id])

    return NextResponse.json({
      success: true,
      message: `Tipo de pagamento ${ativo ? 'ativado' : 'desativado'} com sucesso`,
    })
  } catch (error) {
    console.error("Erro ao atualizar status do tipo de pagamento:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao atualizar status do tipo de pagamento",
      },
      { status: 500 },
    )
  }
}
