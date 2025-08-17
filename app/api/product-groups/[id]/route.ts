import { NextResponse } from "next/server"
import { query } from "@/lib/database"

export async function GET(request: Request, { params }: { params: { id: string } }) {
  try {
    const groups = await query(
      `SELECT 
        g.*,
        c.nome as categoria_nome
      FROM product_groups g
      LEFT JOIN product_categories c ON g.categoria_id = c.id
      WHERE g.id = ?`,
      [params.id],
    )

    if ((groups as any[]).length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Grupo não encontrado",
        },
        { status: 404 },
      )
    }

    return NextResponse.json({
      success: true,
      data: (groups as any[])[0],
    })
  } catch (error) {
    console.error("Erro ao buscar grupo:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao buscar grupo",
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: Request, { params }: { params: { id: string } }) {
  try {
    const body = await request.json()
    const { nome, descricao, codigo, categoria_id, ativo } = body

    // Validar campos obrigatórios
    if (!nome || !categoria_id) {
      return NextResponse.json(
        {
          success: false,
          error: "Nome e categoria são obrigatórios",
        },
        { status: 400 },
      )
    }

    // Verificar se a categoria existe
    const category = await query("SELECT * FROM product_categories WHERE id = ?", [categoria_id])

    if ((category as any[]).length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Categoria não encontrada",
        },
        { status: 400 },
      )
    }

    await query(
      `UPDATE product_groups 
       SET nome = ?, descricao = ?, codigo = ?, categoria_id = ?, ativo = ?
       WHERE id = ?`,
      [nome, descricao || null, codigo || null, categoria_id, ativo ? 1 : 0, params.id],
    )

    return NextResponse.json({
      success: true,
      message: "Grupo atualizado com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao atualizar grupo:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao atualizar grupo",
      },
      { status: 500 },
    )
  }
}

export async function DELETE(request: Request, { params }: { params: { id: string } }) {
  try {
    // Verificar se há subgrupos
    const subgroups = await query("SELECT COUNT(*) as count FROM product_subgroups WHERE grupo_id = ?", [params.id])

    if ((subgroups as any[])[0].count > 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Não é possível excluir um grupo que possui subgrupos",
        },
        { status: 400 },
      )
    }

    // Verificar se há produtos associados
    const products = await query("SELECT COUNT(*) as count FROM products WHERE grupo_id = ?", [params.id])

    if ((products as any[])[0].count > 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Não é possível excluir um grupo que possui produtos associados",
        },
        { status: 400 },
      )
    }

    await query("DELETE FROM product_groups WHERE id = ?", [params.id])

    return NextResponse.json({
      success: true,
      message: "Grupo removido com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao remover grupo:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao remover grupo",
      },
      { status: 500 },
    )
  }
}
