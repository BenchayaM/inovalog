import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"
import { validateSession } from "@/lib/auth-utils"

// Função para extrair session token
function getSessionToken(request: Request): string | null {
  const cookies = request.headers.get("cookie") || ""
  const sessionTokenMatch = cookies.match(/session-token=([^;]+)/)
  return sessionTokenMatch?.[1] || null
}

export async function GET(request: Request) {
  try {
    console.log("=== API: Listar cotações do cliente ===")

    // 1. Verificar autenticação
    const sessionToken = getSessionToken(request)
    if (!sessionToken) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 })
    }

    const session = await validateSession(sessionToken)
    if (!session) {
      return NextResponse.json({ error: "Sessão inválida" }, { status: 401 })
    }

    const customerId = (session as any).user_id
    console.log("Cliente autenticado:", customerId)

    // 2. Extrair parâmetros da URL
    const { searchParams } = new URL(request.url)
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "10")
    const status = searchParams.get("status")
    const search = searchParams.get("search")
    const tipo = searchParams.get("tipo") || "enviadas" // enviadas ou recebidas

    const offset = (page - 1) * limit

    console.log("Parâmetros:", { page, limit, status, search, tipo, offset })

    // 3. Construir query
    let whereClause = "WHERE q.customer_id = ?"
    const params: any[] = [customerId]

    // Filtrar por tipo (enviadas ou recebidas)
    if (tipo === "enviadas") {
      // Cotações enviadas pelo cliente (todas)
      // Não adicionar filtro adicional
    } else if (tipo === "recebidas") {
      // Cotações respondidas pelo admin
      whereClause += " AND q.status IN ('respondida', 'aprovada', 'rejeitada')"
    }

    if (status && status !== "all" && status !== "") {
      whereClause += " AND q.status = ?"
      params.push(status)
    }

    if (search && search.trim() !== "") {
      whereClause += " AND (q.numero LIKE ? OR qi.descricao LIKE ?)"
      params.push(`%${search.trim()}%`, `%${search.trim()}%`)
    }

    console.log("Query WHERE:", whereClause)
    console.log("Parâmetros:", params)

    // 4. Contar total
    const countQuery = `
      SELECT COUNT(DISTINCT q.id) as total 
      FROM quotes q
      LEFT JOIN quote_items qi ON q.id = qi.quote_id
      ${whereClause}
    `
    const countResult = await executeQuery(countQuery, params) as any[]
    const total = countResult.length > 0 ? countResult[0].total : 0

    console.log("Total encontrado:", total)

    // 5. Buscar cotações
    const quotesQuery = `
      SELECT 
        q.id,
        q.numero,
        q.data_solicitacao,
        q.data_validade,
        q.status,
        q.valor_total,
        q.moeda,
        q.observacoes,
        q.resposta_admin,
        q.created_at,
        COUNT(qi.id) as total_items,
        (
          SELECT COUNT(*)
          FROM quote_messages qm
          WHERE qm.quote_id = q.id 
          AND qm.sender_type = 'admin'
          AND (q.last_read_at IS NULL OR qm.created_at > q.last_read_at)
        ) as unread_admin_messages
      FROM quotes q
      LEFT JOIN quote_items qi ON q.id = qi.quote_id
      ${whereClause}
      GROUP BY q.id
      ORDER BY q.created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `

    console.log("Quotes Query:", quotesQuery)

    const quotes = await executeQuery(quotesQuery, params) as any[]
    console.log(`Encontradas ${quotes.length} cotações`)

    // 6. Para cada cotação, buscar os itens
    const quotesWithItems: any[] = []
    for (const quote of quotes) {
      console.log(`Buscando itens para cotação ${quote.id}`)

      const itemsQuery = `
        SELECT 
          qi.id,
          qi.descricao,
          qi.quantidade,
          qi.unidade,
          qi.preco_unitario,
          qi.valor_total,
          qi.observacoes,
          p.nome as produto_nome,
          p.codigo as produto_codigo
        FROM quote_items qi
        LEFT JOIN products p ON qi.product_id = p.id
        WHERE qi.quote_id = ?
        ORDER BY qi.ordem, qi.id
      `

      const items = await executeQuery(itemsQuery, [quote.id]) as any[]
      console.log(`Encontrados ${items.length} itens para cotação ${quote.id}`)

      quotesWithItems.push({
        ...quote,
        items: items,
        total_items: items.length,
      })
    }

    return NextResponse.json({
      success: true,
      data: quotesWithItems,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
      filters: {
        status,
        search,
      },
    })

  } catch (error) {
    console.error("Erro ao buscar cotações:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao buscar cotações",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 }
    )
  }
} 