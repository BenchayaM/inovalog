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

    // 1. Verificar autenticação do admin
    const sessionToken = getSessionToken(request)
    
    if (!sessionToken) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 })
    }

    const session = await validateSession(sessionToken)
    
    if (!session) {
      return NextResponse.json({ error: "Sessão inválida" }, { status: 401 })
    }

    // Verificar se é admin (user_id = 1)
    const userId = (session as any).user_id
    
    if (userId !== 1) {
      return NextResponse.json({ error: "Acesso negado - Apenas administradores" }, { status: 403 })
    }

    // 2. Buscar cotação (sem restrição de customer_id para admin)
    const quoteResult = await executeQuery(`
      SELECT 
        q.*,
        c.nome as cliente_nome,
        c.endereco as cliente_endereco,
        c.telefone as cliente_telefone,
        c.email as cliente_email
      FROM quotes q
      LEFT JOIN customers c ON q.customer_id = c.id
      WHERE q.id = ?
    `, [quoteId]) as any[]

    if (quoteResult.length === 0) {
      return NextResponse.json({ 
        success: false,
        error: "Cotação não encontrada" 
      }, { status: 404 })
    }

    const quote = quoteResult[0]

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

    // 4. Buscar imagens da cotação (simplificado)
    let imagesResult: any[] = []
    try {
      imagesResult = await executeQuery(`
        SELECT *
        FROM quote_images
        WHERE quote_id = ?
        ORDER BY ordem, id
      `, [quoteId]) as any[]
    } catch (error) {
      // Ignorar erro se tabela não existir
    }

    // 5. Buscar mensagens não lidas do cliente (simplificado)
    let unreadClientMessages = 0
    try {
      const unreadMessagesResult = await executeQuery(`
        SELECT COUNT(*) as count
        FROM quote_messages
        WHERE quote_id = ? AND sender_type = 'client' AND read = 0
      `, [quoteId]) as any[]
      unreadClientMessages = unreadMessagesResult[0]?.count || 0
    } catch (error) {
      // Ignorar erro se tabela não existir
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
      unread_client_messages: unreadClientMessages
    }



    return NextResponse.json({
      success: true,
      data: quoteWithDetails
    })

  } catch (error) {
    console.error("Erro ao buscar detalhes da cotação (ADMIN):", error)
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

// Atualizar status e/ou resposta de uma cotação (ADMIN)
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
    console.error(`Erro ao atualizar cotação ${params.id} (ADMIN):`, error)
    return NextResponse.json(
      { success: false, error: "Erro ao atualizar cotação" },
      { status: 500 },
    )
  }
} 