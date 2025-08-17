import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function PUT(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const { id } = params
    const { codigo, nome, simbolo, taxa_cambio_usd, pais_origem } =
      await request.json()
    if (!codigo || !nome || !simbolo || !taxa_cambio_usd) {
      return NextResponse.json(
        { error: "Código, nome, símbolo e taxa de câmbio são obrigatórios" },
        { status: 400 },
      )
    }

    await executeQuery(
      `UPDATE currencies 
       SET codigo = ?, nome = ?, simbolo = ?, taxa_cambio_usd = ?, pais_origem = ?
       WHERE id = ?`,
      [codigo, nome, simbolo, taxa_cambio_usd, pais_origem || "", id],
    )

    return NextResponse.json({
      success: true,
      message: "Moeda atualizada com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao atualizar moeda:", error)
    return NextResponse.json(
      { error: "Erro ao atualizar moeda" },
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
    await executeQuery("DELETE FROM currencies WHERE id = ?", [id])
    return NextResponse.json({
      success: true,
      message: "Moeda deletada com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao deletar moeda:", error)
    return NextResponse.json(
      { error: "Erro ao deletar moeda" },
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

    await executeQuery("UPDATE currencies SET ativo = ? WHERE id = ?", [
      ativo,
      id,
    ])

    return NextResponse.json({
      success: true,
      message: "Status da moeda atualizado com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao atualizar status:", error)
    return NextResponse.json({ error: "Erro ao atualizar status" }, { status: 500 })
  }
} 