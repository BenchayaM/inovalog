import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function GET() {
  try {
    const packagingTypes = await executeQuery(`
      SELECT * FROM packaging_types 
      ORDER BY ativo DESC, nome ASC
    `)

    return NextResponse.json({
      success: true,
      data: packagingTypes,
    })
  } catch (error) {
    console.error("Erro ao buscar tipos de embalagem:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao buscar tipos de embalagem",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
  try {
    const { codigo, nome, descricao } = await request.json()
    if (!codigo || !nome) {
      return NextResponse.json(
        { error: "Código e nome são obrigatórios" },
        { status: 400 },
      )
    }

    const result: any = await executeQuery(
      "INSERT INTO packaging_types (codigo, nome, descricao, ativo) VALUES (?, ?, ?, 1)",
      [codigo, nome, descricao || ""],
    )

    return NextResponse.json({
      success: true,
      id: result.insertId,
      message: "Tipo de embalagem criado com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao criar tipo de embalagem:", error)
    return NextResponse.json({ error: "Erro ao criar tipo de embalagem" }, { status: 500 })
  }
}
