import { type NextRequest, NextResponse } from "next/server"

// Função para calcular preço com reajuste por cliente
async function calculateCustomerPrice(executeQuery: any, customerId: number, categoria: string, precoBase: number) {
  try {
    console.log(`🔍 Calculando preço para cliente ${customerId}, categoria: ${categoria}, preço base: ${precoBase}`)
    
    // Buscar regras de desconto/acréscimo para o cliente
    // Primeiro, buscar o nome da categoria pelo código
    let categoriaNome = categoria
    if (categoria && categoria !== "SEM_CATEGORIA") {
      try {
        const categoriaQuery = `SELECT nome FROM product_categories WHERE codigo = ? OR id = ?`
        const categoriaResult = await executeQuery(categoriaQuery, [categoria, categoria]) as any[]
        if (categoriaResult.length > 0) {
          categoriaNome = categoriaResult[0].nome
          console.log(`🔍 Categoria encontrada: ${categoria} → ${categoriaNome}`)
        }
      } catch (error) {
        console.log(`⚠️ Erro ao buscar nome da categoria: ${error}`)
      }
    }
    
    const rulesQuery = `
      SELECT tipo, percentual 
      FROM customer_discount_rules 
      WHERE customer_id = ? 
      AND (categoria = ? OR categoria = ? OR categoria = 'Todos os Produtos')
      AND ativo = 1
      ORDER BY CASE WHEN categoria = ? THEN 1 WHEN categoria = ? THEN 2 ELSE 3 END
    `
    
    console.log(`🔍 Query das regras: ${rulesQuery}`)
    console.log(`🔍 Parâmetros: [${customerId}, ${categoria}, ${categoriaNome}, ${categoria}, ${categoriaNome}]`)
    
    const rules = await executeQuery(rulesQuery, [customerId, categoria, categoriaNome, categoria, categoriaNome]) as any[]
    
    console.log(`🔍 Regras encontradas: ${rules.length}`)
    rules.forEach((rule: any, index: number) => {
      console.log(`   - Regra ${index + 1}: ${rule.tipo} ${rule.percentual}%`)
    })
    
    if (rules.length === 0) {
      console.log(`💰 Sem regras encontradas, retornando preço base: ${precoBase}`)
      return precoBase // Sem regras, retorna preço base
    }
    
    // Calcular percentual total
    let percentualTotal = 0
    rules.forEach((rule: any) => {
      if (rule.tipo === 'desconto') {
        percentualTotal -= rule.percentual
      } else if (rule.tipo === 'acrescimo') {
        percentualTotal += rule.percentual
      }
    })
    
    console.log(`💰 Percentual total calculado: ${percentualTotal}%`)
    
    // Aplicar o percentual total
    const precoFinal = precoBase * (1 + percentualTotal / 100)
    
    console.log(`💰 Preço final calculado: ${precoBase} * (1 + ${percentualTotal}/100) = ${precoFinal}`)
    
    // Garantir que o preço não seja negativo
    const precoFinalAjustado = Math.max(0, precoFinal)
    console.log(`💰 Preço final ajustado: ${precoFinalAjustado}`)
    
    return precoFinalAjustado
    
  } catch (error) {
    console.error("Erro ao calcular preço do cliente:", error)
    return precoBase // Em caso de erro, retorna preço base
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "20")
    const search = searchParams.get("search") || ""
    const category = searchParams.get("category") || "all"
    const customerId = searchParams.get("customer_id") // Novo parâmetro para ID do cliente

    console.log("📡 API products-catalog chamada:", { page, limit, search, category, customerId })

    let products = []
    let categories = [{ id: "all", name: "Todas as Categorias" }]

    try {
      const { executeQuery } = await import("@/lib/database")

      // Query sem parâmetros preparados para evitar o erro
      let query = `
        SELECT 
          p.id,
          p.codigo,
          p.nome,
          p.descricao,
          p.preco_base as preco,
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

      // Adicionar filtros sem parâmetros preparados
      if (search) {
        const searchEscaped = search.replace(/'/g, "''") // Escape simples
        query += ` AND (p.nome LIKE '%${searchEscaped}%' OR p.descricao LIKE '%${searchEscaped}%' OR p.codigo LIKE '%${searchEscaped}%')`
      }

      if (category !== "all") {
        const categoryEscaped = category.replace(/'/g, "''")
        query += ` AND (c.codigo = '${categoryEscaped}' OR c.id = '${categoryEscaped}')`
      }

      // Ordenação e paginação
      const offset = (page - 1) * limit
      query += ` ORDER BY p.nome ASC LIMIT ${limit} OFFSET ${offset}`

      console.log("🔍 Query final:", query)

      products = await executeQuery(query, [])
      console.log("✅ Produtos encontrados:", products.length)

      // Aplicar reajustes de preço por cliente se customerId for fornecido
      if (customerId && !isNaN(Number(customerId))) {
        console.log("💰 Aplicando reajustes de preço para cliente ID:", customerId)
        
        for (let i = 0; i < products.length; i++) {
          const product = products[i]
          const categoria = product.categoria_codigo || product.categoria_nome || "SEM_CATEGORIA"
          const precoBase = Number.parseFloat(product.preco) || 0
          
          console.log(`🔍 Debug produto ${product.nome}:`)
          console.log(`   - Categoria Código: ${product.categoria_codigo}`)
          console.log(`   - Categoria Nome: ${product.categoria_nome}`)
          console.log(`   - Categoria Final: ${categoria}`)
          console.log(`   - Preço Base: ${precoBase}`)
          
          const precoComReajuste = await calculateCustomerPrice(executeQuery, Number(customerId), categoria, precoBase)
          products[i].preco = precoComReajuste
          
          console.log(`💰 Produto ${product.nome}: Base $${precoBase} → Final $${precoComReajuste} (Categoria: ${categoria})`)
        }
      }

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
      console.log("✅ Categorias encontradas:", dbCategories.length)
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
        { status: 500 },
      )
    }

    const response = {
      success: true,
      products: products.map((product: any) => ({
        id: product.id,
        codigo: product.codigo,
        nome: product.nome,
        descricao: product.descricao || "Produto de qualidade profissional",
        preco: Number.parseFloat(product.preco) || 0,
        categoria: product.categoria_codigo || "SEM_CATEGORIA",
        imagem: product.imagem_url
          ? product.imagem_url
          : product.imagem_principal
            ? `/uploads/products/${product.imagem_principal}`
            : `/placeholder.svg?height=300&width=300&text=${encodeURIComponent(product.nome)}`,
        disponivel: product.ativo === 1,
        rating: 4.0 + Math.random() * 1,
        reviews: Math.floor(Math.random() * 200) + 10,
        desconto: Math.random() > 0.7 ? Math.floor(Math.random() * 30) + 5 : 0,
        frete_gratis: Math.random() > 0.5,
        marca: product.marca,
        modelo: product.modelo,
      })),
      pagination: {
        page,
        limit,
        total: products.length,
        totalPages: Math.ceil(products.length / limit),
      },
      categories,
    }

    console.log("📦 Resposta final:", {
      produtos: response.products.length,
      categorias: response.categories.length,
    })

    return NextResponse.json(response)
  } catch (error) {
    console.error("❌ Erro geral na API:", error)
    return NextResponse.json(
      {
        success: false,
        error: `Erro interno: ${error.message}`,
        products: [],
        categories: [{ id: "all", name: "Todas as Categorias" }],
        pagination: { page: 1, limit: 20, total: 0, totalPages: 0 },
      },
      { status: 500 },
    )
  }
}
