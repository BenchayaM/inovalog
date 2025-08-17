import { NextResponse } from "next/server";
import { executeQuery } from "@/lib/database";

// POST: criar notificação
export async function POST(request: Request) {
  try {
    const { user_id, type, message, message_key, message_params, related_id } = await request.json();
    if (!user_id || !type || (!message && !message_key)) {
      return NextResponse.json({ success: false, error: "Campos obrigatórios ausentes." }, { status: 400 });
    }
    
    // Se tiver message_key, salvar como JSON para tradução posterior
    const finalMessage = message_key 
      ? JSON.stringify({ key: message_key, params: message_params || {} })
      : message;
    
    const result = await executeQuery(
      "INSERT INTO notifications (user_id, type, message, related_id) VALUES (?, ?, ?, ?)",
      [user_id, type, finalMessage, related_id || null]
    ) as any;
    return NextResponse.json({ success: true, id: result.insertId });
  } catch (error) {
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}

// GET: listar notificações de um usuário
export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const user_id = searchParams.get("user_id");
    const only_unread = searchParams.get("unread") === "1";
    
    console.log("Debug: API Notifications - user_id:", user_id);
    console.log("Debug: API Notifications - only_unread:", only_unread);
    
    if (!user_id) {
      console.log("Debug: API Notifications - user_id é obrigatório");
      return NextResponse.json({ success: false, error: "user_id é obrigatório." }, { status: 400 });
    }
    
    let query = `
      SELECT 
        id, 
        user_id, 
        type, 
        message, 
        related_id, 
        created_at, 
        \`read\`
      FROM notifications 
      WHERE user_id = ?
    `;
    const params: any[] = [user_id];
    if (only_unread) {
      query += " AND `read` = 0";
    }
    query += " ORDER BY created_at DESC LIMIT 100";
    
    console.log("Debug: API Notifications - Query:", query);
    console.log("Debug: API Notifications - Params:", params);
    
    const notifications = await executeQuery(query, params);
    
    console.log("Debug: API Notifications - Resultado:", notifications);
    
    return NextResponse.json({ success: true, data: notifications });
  } catch (error) {
    console.error("Debug: API Notifications - Erro:", error);
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
}

// PATCH: marcar notificação como lida
export async function PATCH(request: Request) {
  try {
    const { id } = await request.json();
    if (!id) {
      return NextResponse.json({ success: false, error: "id é obrigatório." }, { status: 400 });
    }
    await executeQuery("UPDATE notifications SET `read` = 1 WHERE id = ?", [id]);
    return NextResponse.json({ success: true });
  } catch (error) {
    return NextResponse.json({ success: false, error: String(error) }, { status: 500 });
  }
} 