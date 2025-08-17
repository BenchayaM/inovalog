import { NextRequest, NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"
import { validateSession } from "@/lib/auth-utils"

// Função para extrair session token dos cookies
function getSessionToken(request: Request): string | null {
  const cookies = request.headers.get("cookie") || ""
  const sessionTokenMatch = cookies.match(/session-token=([^;]+)/)
  return sessionTokenMatch?.[1] || null
}

// POST - Marcar mensagens como lidas
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const quoteId = params.id
    const sessionToken = getSessionToken(request)

    if (!sessionToken) {
      return NextResponse.json({ error: "Token de sessão não fornecido" }, { status: 401 })
    }

    const session = await validateSession(sessionToken)
    if (!session) {
      return NextResponse.json({ error: "Sessão inválida" }, { status: 401 })
    }

    // Verificar se a cotação existe e se o usuário tem acesso
    const quote = await executeQuery(
      "SELECT * FROM quotes WHERE id = ?",
      [quoteId]
    ) as any[]

    if (!quote || quote.length === 0) {
      return NextResponse.json({ error: "Cotação não encontrada" }, { status: 404 })
    }

    // Se for cliente, verificar se é o dono da cotação
    if (session.user_type === 'client') {
      const clientQuote = await executeQuery(
        "SELECT * FROM quotes WHERE id = ? AND customer_id = ?",
        [quoteId, session.user_id]
      ) as any[]

      if (!clientQuote || clientQuote.length === 0) {
        return NextResponse.json({ error: "Cotação não encontrada" }, { status: 404 })
      }
    }

    // Marcar mensagens do admin como lidas (atualizar timestamp de última leitura)
    await executeQuery(
      `UPDATE quotes 
       SET last_read_at = NOW() 
       WHERE id = ?`,
      [quoteId]
    )

    return NextResponse.json({
      success: true,
      message: "Mensagens marcadas como lidas"
    })

  } catch (error) {
    console.error("Erro ao marcar mensagens como lidas:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
} 