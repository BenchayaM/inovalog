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
    console.log("=== API: Listar pedidos do cliente ===")

    // 1. Verificar autenticação
    const sessionToken = getSessionToken(request)
    if (!sessionToken) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 })
    }

    const session = await validateSession(sessionToken)
    if (!session) {
      return NextResponse.json({ error: "Sessão inválida" }, { status: 401 })
    }

    console.log("Cliente autenticado:", session.user_id)

    // 2. Extrair parâmetros da URL
    const { searchParams } = new URL(request.url)
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "10")
    const status = searchParams.get("status")
    const search = searchParams.get("search")

    const offset = (page - 1) * limit

    console.log("Parâmetros:", { page, limit, status, search, offset })

    // 3. Construir query
    let whereClause = "WHERE o.customer_id = ?"
    const params: any[] = [session.user_id]

    if (status && status !== "all" && status !== "") {
      whereClause += " AND o.status_pedido = ?"
      params.push(status)
    }

    if (search && search.trim() !== "") {
      whereClause += " AND o.numero LIKE ?"
      params.push(`%${search.trim()}%`)
    }

    console.log("Query WHERE:", whereClause)
    console.log("Parâmetros:", params)

    // 4. Contar total
    const countQuery = `SELECT COUNT(*) as total FROM orders o ${whereClause}`
    const countResult = await executeQuery(countQuery, params) as any[]
    const total = countResult.length > 0 ? countResult[0].total : 0

    console.log("Total encontrado:", total)

    // 5. Buscar pedidos
    const ordersQuery = `
      SELECT 
        o.id,
        o.numero,
        o.data_pedido,
        o.status,
        o.status_proforma,
        o.valor_total,
        o.moeda,
        o.observacoes,
        o.created_at
      FROM orders o
      ${whereClause}
      ORDER BY o.created_at DESC
      LIMIT ${limit} OFFSET ${offset}
    `

    console.log("Orders Query:", ordersQuery)

    const orders = await executeQuery(ordersQuery, params) as any[]
    console.log(`Encontrados ${orders.length} pedidos`)

    // 6. Para cada pedido, buscar os itens
    const ordersWithItems: any[] = []
    for (const order of orders) {
      console.log(`Buscando itens para pedido ${order.id}`)

      const itemsQuery = `
        SELECT 
          oi.id,
          oi.quantidade,
          oi.unidade,
          oi.preco_unitario,
          oi.valor_total,
          oi.descricao,
          p.nome as produto_nome,
          p.codigo as produto_codigo
        FROM order_items oi
        LEFT JOIN products p ON oi.product_id = p.id
        WHERE oi.order_id = ?
        ORDER BY oi.ordem, oi.id
      `

      const items = await executeQuery(itemsQuery, [order.id]) as any[]
      console.log(`Encontrados ${items.length} itens para pedido ${order.id}`)

      ordersWithItems.push({
        ...order,
        items: items,
        total_items: items.length,
        can_edit: order.status_proforma === "pendente",
        can_delete: order.status_proforma === "pendente",
      })
    }

    return NextResponse.json({
      success: true,
      data: ordersWithItems,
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
    console.error("Erro ao listar pedidos:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Falha ao carregar pedidos",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 },
    )
  }
}
