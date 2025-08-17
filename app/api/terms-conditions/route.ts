import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function GET() {
  try {
    const terms = await executeQuery(`
      SELECT * FROM terms_templates 
      ORDER BY ativo DESC, nome ASC
    `)

    return NextResponse.json({
      success: true,
      data: terms,
    })
  } catch (error) {
    console.error("Erro ao buscar termos e condições:", error)
    return NextResponse.json(
      { success: false, error: "Erro ao buscar termos e condições" },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
  try {
    const { nome, categoria, conteudo_en, conteudo_pt } = await request.json()

    if (!nome || !categoria || !conteudo_en) {
      return NextResponse.json(
        { error: "Nome, categoria e conteúdo em inglês são obrigatórios" },
        { status: 400 },
      )
    }

    const result: any = await executeQuery(
      `INSERT INTO terms_templates (nome, categoria, conteudo_en, conteudo_pt, ativo) 
       VALUES (?, ?, ?, ?, 1)`,
      [nome, categoria, conteudo_en, conteudo_pt || ""],
    )

    return NextResponse.json({
      success: true,
      id: result.insertId,
      message: "Termo criado com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao criar termo:", error)
    return NextResponse.json({ error: "Erro ao criar termo" }, { status: 500 })
  }
} 