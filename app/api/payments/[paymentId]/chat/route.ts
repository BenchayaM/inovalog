import { NextRequest, NextResponse } from "next/server";
import { executeQuery } from "@/lib/database";
import { validateSession } from "@/lib/auth-utils";

// Função para extrair session token dos cookies
function getSessionToken(request: Request): string | null {
  const cookies = request.headers.get("cookie") || ""
  const sessionTokenMatch = cookies.match(/session-token=([^;]+)/)
  return sessionTokenMatch?.[1] || null
}

// GET - Buscar mensagens do chat de um pagamento específico
export async function GET(
  request: NextRequest,
  { params }: { params: { paymentId: string } }
) {
  try {
    const paymentId = parseInt(params.paymentId);
    
    if (isNaN(paymentId)) {
      return NextResponse.json({ 
        success: false, 
        error: "ID do pagamento inválido" 
      }, { status: 400 });
    }

    // Buscar mensagens do chat
    const messages = await executeQuery(
      `SELECT 
        id,
        payment_id,
        sender_type,
        message,
        created_at
       FROM payment_chat_messages 
       WHERE payment_id = ? 
       ORDER BY created_at ASC`,
      [paymentId]
    );

    return NextResponse.json({ 
      success: true, 
      data: messages 
    });

  } catch (error: any) {
    console.error("Erro ao buscar mensagens do chat de pagamento:", error);
    return NextResponse.json({ 
      success: false, 
      error: "Erro interno do servidor" 
    }, { status: 500 });
  }
}

// POST - Enviar nova mensagem no chat de pagamento
export async function POST(
  request: NextRequest,
  { params }: { params: { paymentId: string } }
) {
  try {
    const paymentId = parseInt(params.paymentId);
    const sessionToken = getSessionToken(request);
    
    if (isNaN(paymentId)) {
      return NextResponse.json({ 
        success: false, 
        error: "ID do pagamento inválido" 
      }, { status: 400 });
    }

    const body = await request.json();
    const { message } = body;

    if (!message || typeof message !== 'string' || message.trim().length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: "Mensagem é obrigatória" 
      }, { status: 400 });
    }

    // Verificar se o pagamento existe
    const payment = await executeQuery(
      "SELECT id, order_id FROM customer_payments WHERE id = ?",
      [paymentId]
    );

    if (!payment || payment.length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: "Pagamento não encontrado" 
      }, { status: 404 });
    }

    // Determinar o tipo de remetente baseado na URL
    let senderType = 'cliente';
    let userId = 1;
    
    // Verificar se é admin baseado na URL ou headers
    const referer = request.headers.get('referer') || '';
    if (referer.includes('/admin/')) {
      senderType = 'admin';
    }

    // Inserir a mensagem
    const result = await executeQuery(
      `INSERT INTO payment_chat_messages (payment_id, sender_type, message) 
       VALUES (?, ?, ?)`,
      [paymentId, senderType, message.trim()]
    );

    if (result.affectedRows === 0) {
      return NextResponse.json({ 
        success: false, 
        error: "Erro ao salvar mensagem" 
      }, { status: 500 });
    }

    // Buscar a mensagem inserida
    const newMessage = await executeQuery(
      `SELECT 
        id,
        payment_id,
        sender_type,
        message,
        created_at
       FROM payment_chat_messages 
       WHERE id = ?`,
      [result.insertId]
    );

    // Criar notificação para o outro usuário
    const notificationMessage = senderType === 'admin' 
      ? `Nova mensagem do administrador sobre pagamento #${paymentId}`
      : `Nova mensagem do cliente sobre pagamento #${paymentId}`;

    await executeQuery(
      `INSERT INTO notifications (user_id, type, message, related_id) 
       VALUES (?, 'payment_chat', ?, ?)`,
      [userId, notificationMessage, paymentId]
    );

    return NextResponse.json({ 
      success: true, 
      data: newMessage[0],
      message: "Mensagem enviada com sucesso" 
    });

  } catch (error: any) {
    console.error("Erro ao enviar mensagem no chat de pagamento:", error);
    return NextResponse.json({ 
      success: false, 
      error: "Erro interno do servidor" 
    }, { status: 500 });
  }
}
