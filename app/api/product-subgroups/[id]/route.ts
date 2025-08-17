import { NextResponse } from "next/server"
import { query } from "@/lib/database"

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const subgroups = await query(
      `SELECT 
        s.*,
        g.nome as grupo_nome,
        c.nome as categoria_nome
      FROM product_subgroups s
      LEFT JOIN product_groups g ON s.grupo_id = g.id
      LEFT JOIN product_categories c ON g.categoria_id = c.id
      WHERE s.id = ?`,
      [params.id],
    )

    if ((subgroups as any[]).length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Subgrupo não encontrado",
        },
        { status: 404 },
      )
    }

    return NextResponse.json({
      success: true,
      data: (subgroups as any[])[0],
    })
  } catch (error) {
    console.error("Erro ao buscar subgrupo:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao buscar subgrupo",
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const body = await request.json()
    const { nome, descricao, codigo, grupo_id, ativo } = body

    // Validar campos obrigatórios
    if (!nome || !grupo_id) {
      return NextResponse.json(
        {
          success: false,
          error: "Nome e grupo são obrigatórios",
        },
        { status: 400 },
      )
    }

    // Verificar se o grupo existe
    const group = await query("SELECT * FROM product_groups WHERE id = ?", [grupo_id])

    if ((group as any[]).length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Grupo não encontrado",
        },
        { status: 400 },
      )
    }

    await query(
      `UPDATE product_subgroups 
       SET nome = ?, descricao = ?, codigo = ?, grupo_id = ?, ativo = ?
       WHERE id = ?`,
      [nome, descricao || null, codigo || null, grupo_id, ativo ? 1 : 0, params.id],
    )

    return NextResponse.json({
      success: true,
      message: "Subgrupo atualizado com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao atualizar subgrupo:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao atualizar subgrupo",
      },
      { status: 500 },
    )
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    // Verificar se há produtos associados
    const products = await query("SELECT COUNT(*) as count FROM products WHERE subgrupo_id = ?", [params.id])

    if ((products as any[])[0].count > 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Não é possível excluir um subgrupo que possui produtos associados",
        },
        { status: 400 },
      )
    }

    await query("DELETE FROM product_subgroups WHERE id = ?", [params.id])

    return NextResponse.json({
      success: true,
      message: "Subgrupo removido com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao remover subgrupo:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao remover subgrupo",
      },
      { status: 500 },
    )
  }
}
