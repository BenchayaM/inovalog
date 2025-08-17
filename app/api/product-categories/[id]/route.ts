import { NextResponse } from "next/server"
import { query } from "@/lib/database"

export async function GET(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const category = await query(
      `SELECT 
        c.*,
        (SELECT COUNT(*) FROM product_groups g WHERE g.categoria_id = c.id) as group_count,
        (SELECT COUNT(*) FROM product_subgroups sg WHERE sg.categoria_id = c.id) as subgroup_count,
        (SELECT COUNT(*) FROM products p WHERE p.categoria_id = c.id) as product_count
      FROM product_categories c 
      WHERE c.id = ?`,
      [params.id],
    )

    if ((category as any[]).length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Categoria não encontrada",
        },
        { status: 404 },
      )
    }

    return NextResponse.json({
      success: true,
      data: (category as any[])[0],
    })
  } catch (error) {
    console.error("Erro ao buscar categoria:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao buscar categoria",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 },
    )
  }
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } },
) {
  const { id } = params
  try {
    const { nome, descricao, codigo, ativo } = await request.json()

    if (!nome) {
      return NextResponse.json({ success: false, error: "O campo 'nome' é obrigatório." }, { status: 400 });
    }

    await query(
      "UPDATE product_categories SET nome = ?, descricao = ?, codigo = ?, ativo = ? WHERE id = ?",
      [nome, descricao, codigo, typeof ativo !== 'undefined' ? ativo : 1, id]
    );
    
    return NextResponse.json({
      success: true,
      message: "Categoria atualizada com sucesso!"
    });

  } catch (error) {
    console.error(`Erro ao atualizar categoria ${id}:`, error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao atualizar a categoria",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 },
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } },
) {
  const { id } = params;

  try {
    // 1. Verificar se existem grupos ou produtos associados a esta categoria
    const groups = await query("SELECT id FROM product_groups WHERE categoria_id = ?", [id]) as any[];
    if (groups.length > 0) {
      return NextResponse.json({ 
        success: false, 
        message: "Não é possível apagar a categoria pois ela contém grupos. Apague os grupos primeiro." 
      }, { status: 400 });
    }

    const products = await query("SELECT id FROM products WHERE categoria_id = ?", [id]) as any[];
    if (products.length > 0) {
      return NextResponse.json({ 
        success: false, 
        message: "Não é possível apagar a categoria pois ela contém produtos." 
      }, { status: 400 });
    }

    // 2. Se não houver, apagar a categoria
    const result = await query("DELETE FROM product_categories WHERE id = ?", [id]) as any;

    if (result.affectedRows === 0) {
      return NextResponse.json({ success: false, message: "Categoria não encontrada." }, { status: 404 });
    }
    
    return NextResponse.json({
      success: true,
      message: "Categoria apagada com sucesso!"
    });

  } catch (error) {
    console.error(`Erro ao apagar categoria ${id}:`, error);
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao apagar a categoria",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 },
    );
  }
}
