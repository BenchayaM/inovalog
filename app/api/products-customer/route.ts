import { type NextRequest, NextResponse } from "next/server"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "20")
    const search = searchParams.get("search") || ""
    const category = searchParams.get("category") || "all"
    const customerId = searchParams.get("customerId") || ""
    const productId = searchParams.get("productId") || ""

    console.log("📡 API products-customer chamada:", { page, limit, search, category, customerId, productId })

    if (!customerId) {
      return NextResponse.json(
        {
          success: false,
          error: "ID do cliente é obrigatório",
          products: [],
          categories: [{ id: "all", name: "Todas as Categorias" }],
          pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
        },
        { status: 400 }
      )
    }

    let products = []
    let categories = [{ id: "all", name: "Todas as Categorias" }]

    try {
      const { executeQuery } = await import("@/lib/database")

      // Primeiro, buscar as regras de desconto do cliente
      const rulesQuery = `
        SELECT categoria, tipo, percentual 
        FROM customer_discount_rules 
        WHERE customer_id = ? AND ativo = 1
      `
      const rules = await executeQuery(rulesQuery, [customerId])
      console.log("🔍 Regras de desconto do cliente:", rules)

      // Função para calcular preço personalizado
      const calculatePersonalizedPrice = (basePrice: number, categoryName: string) => {
        let totalPercentage = 0
        
        for (const rule of rules) {
          if (rule.categoria === categoryName || rule.categoria === 'Todos os Produtos') {
            if (rule.tipo === 'desconto') {
              totalPercentage -= rule.percentual
            } else {
              totalPercentage += rule.percentual
            }
          }
        }
        
        const finalPrice = basePrice * (1 + totalPercentage / 100)
        return Math.max(0, finalPrice) // Garantir que não seja negativo
      }

      // Query para buscar produtos
      let query = `
        SELECT 
          p.id,
          p.codigo,
          p.nome,
          p.descricao,
          p.preco_base as preco_original,
          p.ativo,
          p.imagem_principal,
          p.imagem_url,
          p.marca,
          p.modelo,
          c.nome as categoria_nome,
          c.codigo as categoria_codigo,
          g.nome as grupo_nome,
          s.nome as subgrupo_nome
        FROM products p
        LEFT JOIN product_categories c ON p.categoria_id = c.id
        LEFT JOIN product_groups g ON p.grupo_id = g.id
        LEFT JOIN product_subgroups s ON p.subgrupo_id = s.id
        WHERE p.ativo = 1
      `

      // Se productId for fornecido, buscar produto específico
      if (productId) {
        query += ` AND p.id = ${productId}`
      } else {
        // Adicionar filtros apenas se não for busca de produto específico
        if (search) {
          const searchEscaped = search.replace(/'/g, "''")
          query += ` AND (p.nome LIKE '%${searchEscaped}%' OR p.descricao LIKE '%${searchEscaped}%' OR p.codigo LIKE '%${searchEscaped}%')`
        }

        if (category !== "all") {
          const categoryEscaped = category.replace(/'/g, "''")
          query += ` AND (c.codigo = '${categoryEscaped}' OR c.id = '${categoryEscaped}')`
        }

        // Ordenação e paginação apenas para listagem
        const offset = (page - 1) * limit
        query += ` ORDER BY p.nome ASC LIMIT ${limit} OFFSET ${offset}`
      }

      console.log("🔍 Query para buscar produtos:", query)

      const rawProducts = await executeQuery(query, [])
      console.log("✅ Produtos encontrados:", rawProducts.length)

      // Aplicar cálculo de preço personalizado
      products = rawProducts.map((product: any) => {
        const basePrice = Number.parseFloat(product.preco_original) || 0
        const categoryName = product.categoria_nome || 'Sem Categoria'
        const personalizedPrice = calculatePersonalizedPrice(basePrice, categoryName)
        
        console.log(`💰 Produto: ${product.nome}, Categoria: ${categoryName}, Preço Original: ${basePrice}, Preço Personalizado: ${personalizedPrice}`)
        
        return {
          ...product,
          preco_personalizado: personalizedPrice
        }
      })

      // Buscar categorias
      const categoriesQuery = `SELECT id, codigo, nome FROM product_categories WHERE ativo = 1 ORDER BY nome`
      const dbCategories = await executeQuery(categoriesQuery, [])

      if (dbCategories.length > 0) {
        categories = [
          { id: "all", name: "Todas as Categorias" },
          ...dbCategories.map((cat: any) => ({
            id: cat.codigo || cat.id.toString(),
            name: cat.nome,
          })),
        ]
      }

    } catch (dbError) {
      console.error("⚠️ Erro ao buscar do banco:", dbError)
      return NextResponse.json(
        {
          success: false,
          error: `Erro no banco de dados: ${dbError.message}`,
          products: [],
          categories: [{ id: "all", name: "Todas as Categorias" }],
          pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
        },
        { status: 500 }
      )
    }

    const response = {
      success: true,
      products: products.map((product: any) => ({
        id: product.id,
        nome: product.nome,
        descricao: product.descricao || "Produto de qualidade profissional",
        preco: Number.parseFloat(product.preco_personalizado) || Number.parseFloat(product.preco_original) || 0,
        preco_original: Number.parseFloat(product.preco_original) || 0,
        categoria: product.categoria_codigo || "SEM_CATEGORIA",
        imagem: product.imagem_url
          ? product.imagem_url
          : product.imagem_principal
          ? `/product_images/${product.imagem_principal}`
          : `/placeholder.svg?height=300&width=300&text=${encodeURIComponent(product.nome)}`,
        disponivel: true,
        rating: 4.5,
        reviews: 100,
        desconto: 0,
        frete_gratis: true,
        marca: product.marca,
        modelo: product.modelo,
        categoria_nome: product.categoria_nome,
        grupo_nome: product.grupo_nome,
        subgrupo_nome: product.subgrupo_nome,
      })),
      pagination: {
        page,
        limit,
        total: products.length,
        totalPages: Math.ceil(products.length / limit),
      },
      categories,
    }

    console.log("📦 Resposta final com preços personalizados")

    return NextResponse.json(response)
  } catch (error) {
    console.error("❌ Erro na API products-customer:", error)
    return NextResponse.json(
      {
        success: false,
        error: error.message,
        products: [],
        categories: [{ id: "all", name: "Todas as Categorias" }],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
      },
      { status: 500 }
    )
  }
} 