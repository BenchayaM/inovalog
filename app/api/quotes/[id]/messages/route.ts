import { NextRequest, NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"
import { validateSession } from "@/lib/auth-utils"
import { ResultSetHeader } from "mysql2"

// Função para extrair session token dos cookies
function getSessionToken(request: Request): string | null {
  const cookies = request.headers.get("cookie") || ""
  const sessionTokenMatch = cookies.match(/session-token=([^;]+)/)
  return sessionTokenMatch?.[1] || null
}

// GET - Buscar mensagens de uma cotação
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const quoteId = params.id
    const sessionToken = getSessionToken(request)

    console.log("=== API: Buscar mensagens da cotação ===", quoteId)
    console.log("Debug: Session token recebido:", sessionToken ? "SIM" : "NÃO")

    if (!sessionToken) {
      console.log("Debug: Token não fornecido")
      return NextResponse.json({ error: "Token de sessão não fornecido" }, { status: 401 })
    }

    const session = await validateSession(sessionToken)
    console.log("Debug: Sessão válida:", session ? "SIM" : "NÃO")
    
    if (!session) {
      console.log("Debug: Sessão inválida")
      return NextResponse.json({ error: "Sessão inválida" }, { status: 401 })
    }

    // Verificar se a cotação existe
    const quote = await executeQuery(
      "SELECT * FROM quotes WHERE id = ?",
      [quoteId]
    ) as any[]

    console.log("Debug: Cotação existe:", quote.length > 0)

    if (!quote || quote.length === 0) {
      console.log("Debug: Cotação não encontrada")
      return NextResponse.json({ error: "Cotação não encontrada" }, { status: 404 })
    }

    // Se for cliente, verificar se tem acesso à cotação
    if (session.user_type !== 'admin') {
      const customerQuote = await executeQuery(
        "SELECT * FROM quotes WHERE id = ? AND customer_id = ?",
        [quoteId, session.user_id]
      ) as any[]

      console.log("Debug: Cliente tem acesso à cotação:", customerQuote.length > 0)

      if (!customerQuote || customerQuote.length === 0) {
        console.log("Debug: Acesso negado para cliente")
        return NextResponse.json({ error: "Acesso negado" }, { status: 403 })
      }
    }

    // Buscar mensagens ordenadas por data
    const messages = await executeQuery(
      `SELECT 
        qm.*,
        CASE 
          WHEN qm.sender_type = 'client' THEN c.nome
          WHEN qm.sender_type = 'admin' THEN 'Administrador'
        END as sender_name
      FROM quote_messages qm
      LEFT JOIN customers c ON qm.sender_type = 'client' AND qm.sender_id = c.id
      WHERE qm.quote_id = ?
      ORDER BY qm.created_at ASC`,
      [quoteId]
    ) as any[]

    console.log("Debug: Mensagens encontradas:", messages.length)

    return NextResponse.json({
      success: true,
      messages: messages
    })

  } catch (error) {
    console.error("Erro ao buscar mensagens:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}

// POST - Enviar nova mensagem
export async function POST(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const quoteId = params.id
    const sessionToken = getSessionToken(request)
    const body = await request.json()
    const { message, sender_type } = body

    console.log("=== API: Enviar mensagem da cotação ===", quoteId)
    console.log("Debug: Session token recebido:", sessionToken ? "SIM" : "NÃO")
    console.log("Debug: Dados recebidos:", { message, sender_type })

    if (!sessionToken) {
      console.log("Debug: Token não fornecido")
      return NextResponse.json({ error: "Token de sessão não fornecido" }, { status: 401 })
    }

    const session = await validateSession(sessionToken)
    console.log("Debug: Sessão válida:", session ? "SIM" : "NÃO")
    
    if (!session) {
      console.log("Debug: Sessão inválida")
      return NextResponse.json({ error: "Sessão inválida" }, { status: 401 })
    }

    if (!message || !message.trim()) {
      console.log("Debug: Mensagem vazia")
      return NextResponse.json({ error: "Mensagem é obrigatória" }, { status: 400 })
    }

    // Verificar se a cotação existe
    const quote = await executeQuery(
      "SELECT * FROM quotes WHERE id = ?",
      [quoteId]
    ) as any[]

    console.log("Debug: Cotação existe:", quote.length > 0)

    if (!quote || quote.length === 0) {
      console.log("Debug: Cotação não encontrada")
      return NextResponse.json({ error: "Cotação não encontrada" }, { status: 404 })
    }

    // Determinar o tipo de remetente baseado na sessão
    let finalSenderType = sender_type
    let senderId = session.user_id

    console.log("Debug: Tipo de usuário:", session.user_type)

    // Se for admin (user_type = 'admin'), forçar sender_type como 'admin'
    if (session.user_type === 'admin') {
      finalSenderType = 'admin'
      senderId = 1 // ID do admin
    } else {
      // Se for cliente, verificar se tem acesso à cotação
      const customerQuote = await executeQuery(
        "SELECT * FROM quotes WHERE id = ? AND customer_id = ?",
        [quoteId, session.user_id]
      ) as any[]

      console.log("Debug: Cliente tem acesso à cotação:", customerQuote.length > 0)

      if (!customerQuote || customerQuote.length === 0) {
        console.log("Debug: Acesso negado para cliente")
        return NextResponse.json({ error: "Acesso negado" }, { status: 403 })
      }
      finalSenderType = 'client'
    }

    console.log("Debug: Enviando mensagem como:", finalSenderType)

    // Inserir nova mensagem
    const result = await executeQuery(
      `INSERT INTO quote_messages (quote_id, sender_type, sender_id, message) 
       VALUES (?, ?, ?, ?)`,
      [quoteId, finalSenderType, senderId, message.trim()]
    ) as ResultSetHeader

    console.log("Debug: Mensagem inserida com ID:", result.insertId)

    if (result.insertId) {
      // Buscar a mensagem criada com informações do remetente
      const newMessage = await executeQuery(
        `SELECT 
          qm.*,
          CASE 
            WHEN qm.sender_type = 'client' THEN c.nome
            WHEN qm.sender_type = 'admin' THEN 'Administrador'
          END as sender_name
        FROM quote_messages qm
        LEFT JOIN customers c ON qm.sender_type = 'client' AND qm.sender_id = c.id
        WHERE qm.id = ?`,
        [result.insertId]
      ) as any[]

      console.log("Debug: Nova mensagem criada:", newMessage[0])

      // Notificação para o cliente se for admin respondendo
      if (finalSenderType === 'admin') {
        // Buscar o dono da cotação
        const quoteInfo = await executeQuery("SELECT customer_id FROM quotes WHERE id = ?", [quoteId]) as any[];
        const customerId = quoteInfo[0]?.customer_id;
        if (customerId) {
          try {
            await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/api/notifications`, {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                user_id: customerId,
                type: "mensagem",
                message: "Nova resposta do administrador na sua cotação.",
                related_id: quoteId
              })
            });
          } catch (e) {
            console.error("Erro ao criar notificação de resposta de cotação:", e);
          }
        }
      }

      // 4. Criar notificação para o destinatário
      const recipientType = finalSenderType === 'admin' ? 'client' : 'admin'
      const recipientId = finalSenderType === 'admin' ? quote[0].customer_id : 1 // Admin ID = 1
      
      let notificationMessage = ""
      if (finalSenderType === 'client') {
        notificationMessage = `Nova mensagem do cliente ${session.user_name || 'Cliente'} na cotação ${quote[0].numero}`
      } else {
        notificationMessage = `Nova mensagem do administrador na cotação ${quote[0].numero}`
      }

      console.log("Debug: Criando notificação...")
      console.log("Debug: Recipient ID:", recipientId)
      console.log("Debug: Notification Message:", notificationMessage)
      console.log("Debug: Quote ID:", quoteId)

      try {
        await executeQuery(
          `INSERT INTO notifications (user_id, type, message, related_id, created_at) 
           VALUES (?, 'chat_message', ?, ?, NOW())`,
          [recipientId, notificationMessage, quoteId]
        )
        console.log("Debug: Notificação criada com sucesso!")
      } catch (error) {
        console.error("Debug: Erro ao criar notificação:", error)
      }

      return NextResponse.json({
        success: true,
        message: newMessage[0]
      })
    }

    return NextResponse.json({ error: "Erro ao enviar mensagem" }, { status: 500 })

  } catch (error) {
    console.error("Erro ao enviar mensagem:", error)
    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
} 