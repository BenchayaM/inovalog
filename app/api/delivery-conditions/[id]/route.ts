import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function PUT(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const { id } = params
    const { nome, dias_minimo, dias_maximo, descricao, observacoes } =
      await request.json()
    if (!nome || !dias_minimo || !dias_maximo) {
      return NextResponse.json(
        { error: "Nome, dias mínimo e dias máximo são obrigatórios" },
        { status: 400 },
      )
    }

    await executeQuery(
      `UPDATE delivery_conditions 
       SET nome = ?, dias_minimo = ?, dias_maximo = ?, descricao = ?, observacoes = ? 
       WHERE id = ?`,
      [nome, dias_minimo, dias_maximo, descricao || "", observacoes || "", id],
    )

    return NextResponse.json({
      success: true,
      message: "Condição de entrega atualizada com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao atualizar condição de entrega:", error)
    return NextResponse.json(
      { error: "Erro ao atualizar condição de entrega" },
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
    await executeQuery("DELETE FROM delivery_conditions WHERE id = ?", [id])
    return NextResponse.json({
      success: true,
      message: "Condição de entrega deletada com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao deletar condição de entrega:", error)
    return NextResponse.json(
      { error: "Erro ao deletar condição de entrega" },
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

    await executeQuery("UPDATE delivery_conditions SET ativo = ? WHERE id = ?", [
      ativo,
      id,
    ])

    return NextResponse.json({
      success: true,
      message: "Status da condição de entrega atualizado com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao atualizar status:", error)
    return NextResponse.json({ error: "Erro ao atualizar status" }, { status: 500 })
  }
} 