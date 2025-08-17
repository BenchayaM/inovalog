import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    console.log("📡 API products-catalog-simple chamada")

    const { executeQuery } = await import("@/lib/database")

    // Query mais simples possível
    const query = `
      SELECT 
        p.id,
        p.codigo,
        p.nome,
        p.descricao,
        p.preco_base as preco,
        p.ativo,
        p.imagem_principal,
        p.marca,
        p.modelo
      FROM products p
      WHERE p.ativo = 1
      ORDER BY p.nome ASC
      LIMIT 20
    `

    console.log("🔍 Query simples:", query)

    const products = await executeQuery(query, [])
    console.log("✅ Produtos encontrados:", products.length)

    const response = {
      success: true,
      products: products.map((product: any) => ({
        id: product.id,
        nome: product.nome,
        descricao: product.descricao || "Produto de qualidade profissional",
        preco: Number.parseFloat(product.preco) || 0,
        categoria: "GERAL",
        imagem: product.imagem_principal
          ? `/product_images/${product.imagem_principal}`
          : `/placeholder.svg?height=300&width=300&text=${encodeURIComponent(product.nome)}`,
        disponivel: true,
        rating: 4.5,
        reviews: 100,
        desconto: 0,
        frete_gratis: true,
        marca: product.marca,
        modelo: product.modelo,
      })),
      pagination: {
        page: 1,
        limit: 20,
        total: products.length,
        totalPages: 1,
      },
      categories: [{ id: "all", name: "Todas as Categorias" }],
    }

    console.log("📦 Resposta final:", response)

    return NextResponse.json(response)
  } catch (error) {
    console.error("❌ Erro na API simples:", error)
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        products: [],
        categories: [{ id: "all", name: "Todas as Categorias" }],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
      },
      { status: 500 },
    )
  }
}
