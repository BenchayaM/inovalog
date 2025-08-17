import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function PUT(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const { id } = params
    const { codigo, nome, descricao } = await request.json()
    if (!codigo || !nome) {
      return NextResponse.json(
        { error: "Código e nome são obrigatórios" },
        { status: 400 },
      )
    }

    await executeQuery(
      "UPDATE packaging_types SET codigo = ?, nome = ?, descricao = ? WHERE id = ?",
      [codigo, nome, descricao || "", id],
    )

    return NextResponse.json({
      success: true,
      message: "Tipo de embalagem atualizado com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao atualizar tipo de embalagem:", error)
    return NextResponse.json(
      { error: "Erro ao atualizar tipo de embalagem" },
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
    await executeQuery("DELETE FROM packaging_types WHERE id = ?", [id])
    return NextResponse.json({
      success: true,
      message: "Tipo de embalagem deletado com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao deletar tipo de embalagem:", error)
    return NextResponse.json(
      { error: "Erro ao deletar tipo de embalagem" },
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

    await executeQuery("UPDATE packaging_types SET ativo = ? WHERE id = ?", [
      ativo,
      id,
    ])

    return NextResponse.json({
      success: true,
      message: "Status do tipo de embalagem atualizado com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao atualizar status:", error)
    return NextResponse.json({ error: "Erro ao atualizar status" }, { status: 500 })
  }
} 