import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function GET() {
  try {
    const conditions = await executeQuery(`
      SELECT * FROM delivery_conditions 
      ORDER BY ativo DESC, nome ASC
    `)

    return NextResponse.json({
      success: true,
      data: conditions,
    })
  } catch (error) {
    console.error("Erro ao buscar condições de entrega:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao buscar condições de entrega",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
  try {
    const { nome, dias_minimo, dias_maximo, descricao, observacoes } =
      await request.json()

    if (!nome || !dias_minimo || !dias_maximo) {
      return NextResponse.json(
        { error: "Nome, dias mínimo e dias máximo são obrigatórios" },
        { status: 400 },
      )
    }

    const result: any = await executeQuery(
      `INSERT INTO delivery_conditions (nome, dias_minimo, dias_maximo, descricao, observacoes, ativo) 
       VALUES (?, ?, ?, ?, ?, 1)`,
      [nome, dias_minimo, dias_maximo, descricao || "", observacoes || ""],
    )

    return NextResponse.json({
      success: true,
      id: result.insertId,
      message: "Condição de entrega criada com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao criar condição de entrega:", error)
    return NextResponse.json(
      { error: "Erro ao criar condição de entrega" },
      { status: 500 },
    )
  }
}
