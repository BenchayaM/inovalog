import { NextResponse } from "next/server";
import { query } from "@/lib/database";
import { validateSession } from "@/lib/auth-utils";

// Função para extrair session token dos cookies
function getSessionToken(request: Request): string | null {
  const cookies = request.headers.get("cookie") || ""
  const sessionTokenMatch = cookies.match(/session-token=([^;]+)/)
  return sessionTokenMatch?.[1] || null
}

export async function GET(request: Request) {
  try {
    console.log("=== API: Notificações do Cliente ===");

    // Verificar autenticação
    const sessionToken = getSessionToken(request);
    if (!sessionToken) {
      console.log("Erro: Session token não encontrado");
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }

    const session = await validateSession(sessionToken);
    if (!session) {
      console.log("Erro: Sessão inválida");
      return NextResponse.json({ error: "Sessão inválida" }, { status: 401 });
    }

    const customerId = (session as any).user_id;
    console.log("Cliente autenticado:", customerId);

    // Buscar notificações do cliente (últimas 20)
    const notificationsQuery = `
      SELECT 
        id, 
        type, 
        message, 
        related_id, 
        created_at, 
        \`read\`
      FROM notifications 
      WHERE user_id = ? 
      ORDER BY created_at DESC 
      LIMIT 20
    `;
    
    console.log("Executando query de notificações para customer_id:", customerId);
    const notifications = await query(notificationsQuery, [customerId]);
    console.log("Debug: Notificações do cliente encontradas:", Array.isArray(notifications) ? notifications.length : 0);
    console.log("Debug: Notificações:", notifications);
    
    // Debug adicional para verificar estrutura da tabela
    try {
      // Verificar se a tabela notifications existe
      const tableExistsQuery = "SHOW TABLES LIKE 'notifications'";
      const tableExistsResult = await query(tableExistsQuery);
      console.log("Debug: Tabela notifications existe:", tableExistsResult);
      
      if (Array.isArray(tableExistsResult) && tableExistsResult.length > 0) {
        const debugQuery = "DESCRIBE notifications";
        const debugResult = await query(debugQuery);
        console.log("Debug: Estrutura da tabela notifications:", debugResult);
        
        // Verificar se há notificações para qualquer usuário
        const allNotificationsQuery = "SELECT COUNT(*) as total FROM notifications";
        const allNotificationsResult = await query(allNotificationsQuery);
        console.log("Debug: Total de notificações na tabela:", allNotificationsResult);
        
        // Verificar notificações para este cliente específico
        const clientNotificationsQuery = "SELECT COUNT(*) as total FROM notifications WHERE user_id = ?";
        const clientNotificationsResult = await query(clientNotificationsQuery, [customerId]);
        console.log("Debug: Notificações para este cliente:", clientNotificationsResult);
      } else {
        console.log("Debug: Tabela notifications não existe");
      }
    } catch (error) {
      console.log("Erro ao verificar estrutura da tabela notifications:", error);
    }

    // Buscar mensagens de chat do cliente (últimas 10) - com tratamento de erro
    let chatMessages: any[] = [];
    try {
      const chatMessagesQuery = `
        SELECT 
          ocm.id,
          ocm.order_id,
          ocm.sender as sender_type,
          ocm.message,
          ocm.created_at,
          o.numero as order_number
        FROM order_chat_messages ocm
        JOIN orders o ON ocm.order_id = o.id
        WHERE o.customer_id = ?
        ORDER BY ocm.created_at DESC
        LIMIT 20
      `;
      
      chatMessages = await query(chatMessagesQuery, [customerId]) as any[];
      console.log("Debug: Mensagens de chat do cliente encontradas:", Array.isArray(chatMessages) ? chatMessages.length : 0);
      
      // Debug para verificar tabela de chat
      try {
        const chatTableExistsQuery = "SHOW TABLES LIKE 'order_chat_messages'";
        const chatTableExistsResult = await query(chatTableExistsQuery);
        console.log("Debug: Tabela order_chat_messages existe:", chatTableExistsResult);
        
        if (Array.isArray(chatTableExistsResult) && chatTableExistsResult.length > 0) {
          const allChatQuery = "SELECT COUNT(*) as total FROM order_chat_messages";
          const allChatResult = await query(allChatQuery);
          console.log("Debug: Total de mensagens de chat na tabela:", allChatResult);
        } else {
          console.log("Debug: Tabela order_chat_messages não existe");
        }
      } catch (error) {
        console.log("Erro ao verificar tabela de chat:", error);
      }
    } catch (error) {
      console.log("Erro ao buscar mensagens de chat:", error);
      chatMessages = [];
    }

    // Buscar dúvidas de itens do cliente (últimas 10) - com tratamento de erro
    let itemQuestions: any[] = [];
    try {
      const itemQuestionsQuery = `
        SELECT 
          oiq.id,
          oiq.order_id,
          oiq.item_id,
          oiq.question,
          oiq.sender_type,
          oiq.created_at,
          o.numero as order_number,
          oi.descricao as item_description
        FROM order_item_questions oiq
        JOIN orders o ON oiq.order_id = o.id
        JOIN order_items oi ON oiq.item_id = oi.id
        WHERE o.customer_id = ?
        ORDER BY oiq.created_at DESC
        LIMIT 20
      `;
      
      itemQuestions = await query(itemQuestionsQuery, [customerId]) as any[];
      console.log("Debug: Dúvidas de itens do cliente encontradas:", Array.isArray(itemQuestions) ? itemQuestions.length : 0);
      
      // Debug para verificar tabela de dúvidas
      try {
        const questionsTableExistsQuery = "SHOW TABLES LIKE 'order_item_questions'";
        const questionsTableExistsResult = await query(questionsTableExistsQuery);
        console.log("Debug: Tabela order_item_questions existe:", questionsTableExistsResult);
        
        if (Array.isArray(questionsTableExistsResult) && questionsTableExistsResult.length > 0) {
          const allQuestionsQuery = "SELECT COUNT(*) as total FROM order_item_questions";
          const allQuestionsResult = await query(allQuestionsQuery);
          console.log("Debug: Total de dúvidas na tabela:", allQuestionsResult);
        } else {
          console.log("Debug: Tabela order_item_questions não existe");
        }
      } catch (error) {
        console.log("Erro ao verificar tabela de dúvidas:", error);
      }
    } catch (error) {
      console.log("Erro ao buscar dúvidas de itens:", error);
      itemQuestions = [];
    }

    // Contadores - com tratamento de erro
    let unreadNotificationsCount = 0;
    let recentChatMessagesCount = 0;
    let pendingQuestionsCount = 0;

    try {
      const unreadResult = await query(
        "SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND `read` = 0",
        [customerId]
      );
      unreadNotificationsCount = (unreadResult as any[])[0]?.count || 0;
    } catch (error) {
      console.log("Erro ao contar notificações não lidas:", error);
    }

    try {
      const chatCountResult = await query(
        "SELECT COUNT(*) as count FROM order_chat_messages ocm JOIN orders o ON ocm.order_id = o.id WHERE o.customer_id = ?",
        [customerId]
      );
      recentChatMessagesCount = (chatCountResult as any[])[0]?.count || 0;
    } catch (error) {
      console.log("Erro ao contar mensagens de chat:", error);
    }

    try {
      const questionsCountResult = await query(
        "SELECT COUNT(*) as count FROM order_item_questions oiq JOIN orders o ON oiq.order_id = o.id WHERE o.customer_id = ?",
        [customerId]
      );
      pendingQuestionsCount = (questionsCountResult as any[])[0]?.count || 0;
    } catch (error) {
      console.log("Erro ao contar dúvidas pendentes:", error);
    }

    const response = {
      success: true,
      data: {
        notifications: notifications || [],
        chatMessages: chatMessages || [],
        itemQuestions: itemQuestions || [],
        counts: {
          unreadNotifications: unreadNotificationsCount,
          recentChatMessages: recentChatMessagesCount,
          pendingQuestions: pendingQuestionsCount
        }
      }
    };

    console.log("Resposta da API:", JSON.stringify(response, null, 2));
    return NextResponse.json(response);
  } catch (error) {
    console.error("Erro ao buscar notificações do cliente:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao buscar dados" },
      { status: 500 }
    );
  }
} 