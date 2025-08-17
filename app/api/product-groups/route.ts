import { NextResponse } from "next/server";
import { query } from "@/lib/database";

// GET: Buscar grupos com base na categoria
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const categoria_id = searchParams.get("categoria_id");

    let sql = `
      SELECT 
        g.id,
        g.nome,
        g.descricao,
        g.codigo,
        g.categoria_id,
        c.nome as categoria_nome
      FROM product_groups g
      LEFT JOIN product_categories c ON g.categoria_id = c.id
    `;

    const params: any[] = [];

    if (categoria_id) {
      sql += ` WHERE g.categoria_id = ?`;
      params.push(categoria_id);
    }

    sql += ` ORDER BY g.nome`;

    const groups = await query(sql, params);

    return NextResponse.json({
      success: true,
      data: groups,
      count: (groups as any[]).length,
    });
  } catch (error) {
    console.error("Erro ao buscar grupos:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao buscar grupos",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 }
    );
  }
}

// POST: Criar novo grupo
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { nome, descricao, codigo, categoria_id } = body;

    if (!nome || !categoria_id) {
      return NextResponse.json(
        { success: false, error: "Nome e categoria são obrigatórios" },
        { status: 400 }
      );
    }

    // Verifica se a categoria existe
    const categoriaExiste = await query(
      "SELECT id FROM product_categories WHERE id = ?",
      [categoria_id]
    );

    if ((categoriaExiste as any[]).length === 0) {
      return NextResponse.json(
        { success: false, error: "Categoria não encontrada" },
        { status: 400 }
      );
    }

    const result = await query(
      `
        INSERT INTO product_groups (nome, descricao, codigo, categoria_id, ativo)
        VALUES (?, ?, ?, ?, 1)
      `,
      [nome, descricao || null, codigo || null, categoria_id]
    );

    return NextResponse.json(
      {
        success: true,
        message: "Grupo criado com sucesso!",
        id: (result as any).insertId,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Erro ao criar grupo:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao criar grupo",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 }
    );
  }
}
