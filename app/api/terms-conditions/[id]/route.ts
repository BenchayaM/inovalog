import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function PUT(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const { id } = params
    const { nome, categoria, conteudo_en, conteudo_pt } = await request.json()

    if (!nome || !categoria || !conteudo_en) {
      return NextResponse.json(
        { error: "Nome, categoria e conteúdo em inglês são obrigatórios" },
        { status: 400 },
      )
    }

    await executeQuery(
      `UPDATE terms_templates 
       SET nome = ?, categoria = ?, conteudo_en = ?, conteudo_pt = ?
       WHERE id = ?`,
      [nome, categoria, conteudo_en, conteudo_pt || "", id],
    )

    return NextResponse.json({
      success: true,
      message: "Termo atualizado com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao atualizar termo:", error)
    return NextResponse.json(
      { error: "Erro ao atualizar termo" },
      { status: 500 },
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const { id } = params
    await executeQuery("DELETE FROM terms_templates WHERE id = ?", [id])
    return NextResponse.json({
      success: true,
      message: "Termo deletado com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao deletar termo:", error)
    return NextResponse.json(
      { error: "Erro ao deletar termo" },
      { status: 500 },
    )
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const { id } = params
    const { ativo } = await request.json()

    await executeQuery("UPDATE terms_templates SET ativo = ? WHERE id = ?", [
      ativo,
      id,
    ])

    return NextResponse.json({
      success: true,
      message: "Status do termo atualizado com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao atualizar status:", error)
    return NextResponse.json({ error: "Erro ao atualizar status" }, { status: 500 })
  }
} 