import { NextResponse } from "next/server";
import { query } from "@/lib/database";

// GET: Buscar subgrupos com ou sem grupo_id
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const grupo_id = searchParams.get("grupo_id");

    let sql = `
      SELECT 
        s.id,
        s.nome,
        s.codigo,
        s.descricao,
        s.grupo_id,
        s.ativo,
        g.nome as grupo_nome,
        c.nome as categoria_nome
      FROM product_subgroups s
      LEFT JOIN product_groups g ON s.grupo_id = g.id
      LEFT JOIN product_categories c ON g.categoria_id = c.id
      WHERE 1=1
    `;

    const params: any[] = [];

    if (grupo_id) {
      sql += ` AND s.grupo_id = ?`;
      params.push(grupo_id);
    }

    sql += ` ORDER BY s.nome`;

    const subgroups = await query(sql, params);

    return NextResponse.json({
      success: true,
      data: subgroups,
      count: (subgroups as any[]).length,
    });
  } catch (error) {
    console.error("❌ Erro ao buscar subgrupos:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao buscar subgrupos",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 }
    );
  }
}

// POST: Criar novo subgrupo
export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { nome, descricao, codigo, grupo_id } = body;

    if (!nome || !grupo_id) {
      return NextResponse.json(
        { success: false, error: "Nome e grupo são obrigatórios" },
        { status: 400 }
      );
    }

    const grupo = await query("SELECT * FROM product_groups WHERE id = ? AND ativo = 1", [grupo_id]);
    if ((grupo as any[]).length === 0) {
      return NextResponse.json(
        { success: false, error: "Grupo não encontrado ou inativo" },
        { status: 400 }
      );
    }

    if (codigo) {
      const existing = await query("SELECT id FROM product_subgroups WHERE codigo = ?", [codigo]);
      if ((existing as any[]).length > 0) {
        return NextResponse.json(
          { success: false, error: "Já existe um subgrupo com este código" },
          { status: 400 }
        );
      }
    }

    const insertSql = `
      INSERT INTO product_subgroups 
        (nome, descricao, codigo, grupo_id, ativo, created_at, updated_at)
      VALUES (?, ?, ?, ?, 1, NOW(), NOW())
    `;

    const result = await query(insertSql, [nome, descricao || null, codigo || null, grupo_id]);
    const insertId = (result as any).insertId;

    return NextResponse.json(
      {
        success: true,
        message: "Subgrupo criado com sucesso!",
        id: insertId,
        data: {
          id: insertId,
          nome,
          descricao,
          codigo,
          grupo_id,
          ativo: true,
        },
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("❌ Erro ao criar subgrupo:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao criar subgrupo",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 }
    );
  }
}
