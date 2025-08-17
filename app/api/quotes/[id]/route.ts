import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"
import { validateSession } from "@/lib/auth-utils"

// Função para extrair session token
function getSessionToken(request: Request): string | null {
  const cookies = request.headers.get("cookie") || ""
  const sessionTokenMatch = cookies.match(/session-token=([^;]+)/)
  return sessionTokenMatch?.[1] || null
}

export async function GET(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params
    const quoteId = id

    console.log("=== API: Buscar detalhes da cotação ===", quoteId)

    // 1. Verificar autenticação
    const sessionToken = getSessionToken(request)
    console.log("Debug: Session token encontrado:", sessionToken ? "SIM" : "NÃO")
    
    if (!sessionToken) {
      console.log("Debug: Token não encontrado")
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 })
    }

    const session = await validateSession(sessionToken)
    console.log("Debug: Sessão válida:", session ? "SIM" : "NÃO")
    
    if (!session) {
      console.log("Debug: Sessão inválida")
      return NextResponse.json({ error: "Sessão inválida" }, { status: 401 })
    }

    const customerId = (session as any).user_id
    console.log("Cliente autenticado:", customerId)

    // 2. Buscar cotação
    const quoteResult = await executeQuery(`
      SELECT 
        q.*,
        c.nome as cliente_nome,
        c.endereco as cliente_endereco,
        c.telefone as cliente_telefone,
        c.email as cliente_email
      FROM quotes q
      LEFT JOIN customers c ON q.customer_id = c.id
      WHERE q.id = ? AND q.customer_id = ?
    `, [quoteId, customerId]) as any[]

    console.log("Debug: Resultado da busca da cotação:", quoteResult.length)

    if (quoteResult.length === 0) {
      console.log("Debug: Cotação não encontrada para customer_id:", customerId)
      return NextResponse.json({ error: "Cotação não encontrada" }, { status: 404 })
    }

    const quote = quoteResult[0]
    console.log("Cotação encontrada:", quote.numero)

    // 3. Buscar itens da cotação
    const itemsResult = await executeQuery(`
      SELECT 
        qi.*,
        COALESCE(p.nome, qi.descricao) as produto_nome,
        COALESCE(p.codigo, 'N/A') as produto_codigo,
        COALESCE(p.preco_base, 0) as produto_preco_base,
        COALESCE(p.moeda, 'USD') as produto_moeda
      FROM quote_items qi
      LEFT JOIN products p ON qi.product_id = p.id
      WHERE qi.quote_id = ?
      ORDER BY qi.ordem, qi.id
    `, [quoteId]) as any[]

    console.log(`Encontrados ${itemsResult.length} itens`)

    // 4. Buscar imagens da cotação
    let imagesResult: any[] = []
    try {
      imagesResult = await executeQuery(`
        SELECT *
        FROM quote_images
        WHERE quote_id = ?
        ORDER BY ordem, id
      `, [quoteId]) as any[]
    } catch (error) {
      console.log("Tabela quote_images não encontrada ou erro:", error)
    }

    console.log(`Encontradas ${imagesResult.length} imagens`)

    // 5. Buscar mensagens não lidas do admin
    let unreadAdminMessages = 0
    try {
      const unreadResult = await executeQuery(`
        SELECT COUNT(*) as count
        FROM quote_messages
        WHERE quote_id = ? AND sender_type = 'admin' AND read_at IS NULL
      `, [quoteId]) as any[]
      unreadAdminMessages = unreadResult[0]?.count || 0
    } catch (error) {
      console.log("Erro ao buscar mensagens não lidas:", error)
    }

    // 6. Calcular totais
    const totalItems = itemsResult.length
    const valorTotal = itemsResult.reduce((sum, item) => sum + (Number(item.valor_total) || 0), 0)

    const quoteWithDetails = {
      ...quote,
      items: itemsResult,
      images: imagesResult,
      total_items: totalItems,
      valor_total: valorTotal,
      unread_admin_messages: unreadAdminMessages
    }

    return NextResponse.json({
      success: true,
      data: quoteWithDetails
    })

  } catch (error) {
    console.error("Erro ao buscar detalhes da cotação:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao buscar detalhes da cotação",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 }
    )
  }
}

// Atualizar status e/ou resposta de uma cotação
export async function PATCH(
  request: Request,
  { params }: { params: { id: string } },
) {
  try {
    const { id } = params
    const { status, resposta_admin, respondida_por } = await request.json()

    if (!status && !resposta_admin) {
      return NextResponse.json(
        { success: false, error: "Pelo menos um campo (status ou resposta) deve ser fornecido." },
        { status: 400 },
      )
    }

    const setClauses: string[] = []
    const values: (string | number)[] = []

    if (status) {
      setClauses.push("status = ?")
      values.push(status)
    }

    if (resposta_admin) {
      setClauses.push("resposta_admin = ?")
      values.push(resposta_admin)
      // Se estamos respondendo, atualizamos a data e quem respondeu
      setClauses.push("respondida_em = CURRENT_TIMESTAMP")
      if (respondida_por) {
        setClauses.push("respondida_por = ?")
        values.push(respondida_por)
      }
    }

    values.push(id) // Adiciona o ID para a cláusula WHERE

    const query = `UPDATE quotes SET ${setClauses.join(", ")} WHERE id = ?`

    await executeQuery(query, values)

    return NextResponse.json({
      success: true,
      message: "Cotação atualizada com sucesso!",
    })
  } catch (error) {
    console.error(`Erro ao atualizar cotação ${params.id}:`, error)
    return NextResponse.json(
      { success: false, error: "Erro ao atualizar cotação" },
      { status: 500 },
    )
  }
} 