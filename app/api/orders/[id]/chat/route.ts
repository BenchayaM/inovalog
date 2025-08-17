import { NextRequest, NextResponse } from "next/server";
import { executeQuery } from "@/lib/database";
import { validateSession } from "@/lib/auth-utils";

// Função para extrair session token dos cookies
function getSessionToken(request: Request): string | null {
  const cookies = request.headers.get("cookie") || ""
  const sessionTokenMatch = cookies.match(/session-token=([^;]+)/)
  return sessionTokenMatch?.[1] || null
}

// POST: enviar mensagem
export async function POST(
  request: NextRequest, 
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const { message, sender_type = 'cliente', sender_id } = await request.json();
    
    if (!message) {
      return NextResponse.json({ success: false, error: "Mensagem obrigatória" }, { status: 400 });
    }
    
    if (!sender_type || !['admin', 'cliente'].includes(sender_type)) {
      return NextResponse.json({ success: false, error: "Tipo de remetente inválido" }, { status: 400 });
    }

    // Verificar autenticação (simplificado para teste)
    const sessionToken = getSessionToken(request)
    let session = null
    
    if (sessionToken) {
      session = await validateSession(sessionToken)
    }
    
    // Se não há sessão válida, usar valores padrão para admin
    if (!session) {
      console.log("DEBUG: Sessão não encontrada, usando valores padrão para admin")
    }
    
    await executeQuery(
      `INSERT INTO order_chat_messages (order_id, sender, message) VALUES (?, ?, ?)`,
      [id, sender_type, message]
    );

    // Buscar informações do pedido para criar notificação
    const order = await executeQuery(
      "SELECT * FROM orders WHERE id = ?",
      [id]
    ) as any[]

    if (order && order.length > 0) {
      // Criar notificação para o destinatário
      const recipientType = sender_type === 'admin' ? 'client' : 'admin'
      const recipientId = sender_type === 'admin' ? order[0].customer_id : 1 // Admin ID = 1
      
      let notificationMessage = ""
      if (sender_type === 'cliente') {
        notificationMessage = `Nova mensagem do cliente ${session?.user_name || 'Cliente'} no pedido ${order[0].numero}`
      } else {
        notificationMessage = `Nova mensagem do administrador no pedido ${order[0].numero}`
      }

      await executeQuery(
        `INSERT INTO notifications (user_id, type, message, related_id, created_at) 
         VALUES (?, 'chat_message', ?, ?, NOW())`,
        [recipientId, notificationMessage, id]
      )
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
}

// GET: buscar histórico de mensagens
export async function GET(
  request: NextRequest, 
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const rows = await executeQuery(
      `SELECT id, order_id, sender as sender_type, message, created_at FROM order_chat_messages WHERE order_id = ? ORDER BY created_at ASC`,
      [id]
    );
    return NextResponse.json({ success: true, data: rows });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err.message }, { status: 500 });
  }
} 