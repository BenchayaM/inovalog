import { NextRequest, NextResponse } from "next/server"
import { query, transaction } from "@/lib/database"

export async function GET(request: NextRequest) {
  try {
    const data = await transaction(async (connection) => {
      console.log("🚀 [API/product-categories] Iniciando busca dentro de uma transação...");

      const execute = (sql: string, params?: any[]) => connection.execute(sql, params).then(([rows]) => rows);

      // Buscar todas as categorias
      const categorias = await execute(`
        SELECT id, nome, descricao, codigo, categoria_pai_id, ativo, created_at
        FROM product_categories WHERE ativo = 1 ORDER BY nome
      `);
      console.log(`✅ [API/product-categories] Categorias buscadas: ${Array.isArray(categorias) ? categorias.length : 0}`);

      // Buscar todos os grupos
      const grupos = await execute(`
        SELECT id, nome, descricao, codigo, categoria_id, ativo, created_at
        FROM product_groups WHERE ativo = 1 ORDER BY nome
      `);
      console.log(`✅ [API/product-categories] Grupos buscados: ${Array.isArray(grupos) ? grupos.length : 0}`);

      // Buscar todos os subgrupos
      const subgrupos = await execute(`
        SELECT id, nome, descricao, codigo, grupo_id, ativo, created_at
        FROM product_subgroups WHERE ativo = 1 ORDER BY nome
      `);
      console.log(`✅ [API/product-categories] Subgrupos buscados: ${Array.isArray(subgrupos) ? subgrupos.length : 0}`);

      // Contagens
      const produtosPorCategoria = await execute(`SELECT categoria_id, COUNT(*) as total FROM products WHERE categoria_id IS NOT NULL GROUP BY categoria_id`);
      const produtosPorGrupo = await execute(`SELECT grupo_id, COUNT(*) as total FROM products WHERE grupo_id IS NOT NULL GROUP BY grupo_id`);
      const produtosPorSubgrupo = await execute(`SELECT subgrupo_id, COUNT(*) as total FROM products WHERE subgrupo_id IS NOT NULL GROUP BY subgrupo_id`);
      
      console.log("⚙️ [API/product-categories] Montando estrutura de hierarquia...");
      const categoriasComGrupos = (categorias as any[]).map((cat) => {
        const gruposDaCategoria = (grupos as any[]).filter((g) => g.categoria_id === cat.id).map((g) => {
          const subgruposDoGrupo = (subgrupos as any[]).filter((sg) => sg.grupo_id === g.id).map((sg) => ({
            ...sg,
            produtos: (produtosPorSubgrupo as any[]).find((p) => p.subgrupo_id === sg.id)?.total || 0,
          }));
          return {
            ...g,
            produtos: (produtosPorGrupo as any[]).find((p) => p.grupo_id === g.id)?.total || 0,
            subgrupos: subgruposDoGrupo,
          };
        });
        return {
          ...cat,
          produtos: (produtosPorCategoria as any[]).find((p) => p.categoria_id === cat.id)?.total || 0,
          grupos: gruposDaCategoria,
        };
      });
      console.log("🎉 [API/product-categories] Estrutura montada com sucesso.");

      return categoriasComGrupos;
    });

    return NextResponse.json({
      success: true,
      data: data,
      count: data.length,
    });
  } catch (error) {
    console.error("❌ [API/product-categories] Erro fatal:", error);
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao buscar hierarquia de categorias",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { nome, descricao, codigo, categoria_pai_id } = body

    // Validar campos obrigatórios
    if (!nome) {
      return NextResponse.json(
        {
          success: false,
          error: "Nome é obrigatório",
        },
        { status: 400 },
      )
    }

    const result = await query(
      `INSERT INTO product_categories (nome, descricao, codigo, categoria_pai_id, ativo)
       VALUES (?, ?, ?, ?, 1)`,
      [nome, descricao || null, codigo || null, categoria_pai_id || null],
    )

    return NextResponse.json({
      success: true,
      message: "Categoria criada com sucesso!",
      id: (result as any).insertId,
    })
  } catch (error) {
    console.error("Erro ao criar categoria:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao criar categoria",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 },
    )
  }
}
