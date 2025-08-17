import { NextResponse } from "next/server";
import { query } from "@/lib/database";

export async function GET(request: Request) {
  try {
    console.log("=== API: Resumo de Notificações e Chat ===");

    // Buscar notificações recentes (últimas 20 para debug)
    const notificationsQuery = `
      SELECT 
        id, 
        type, 
        message, 
        related_id, 
        created_at, 
        \`read\`
      FROM notifications 
      WHERE user_id = 1 
      ORDER BY created_at DESC 
      LIMIT 20
    `;
    
    // Debug: Verificar se a tabela notifications existe
    try {
      const tableExistsQuery = "SHOW TABLES LIKE 'notifications'";
      const tableExistsResult = await query(tableExistsQuery);
      console.log("Debug: Tabela notifications existe:", tableExistsResult);
      
      if (Array.isArray(tableExistsResult) && tableExistsResult.length > 0) {
        const allNotificationsQuery = "SELECT COUNT(*) as total FROM notifications";
        const allNotificationsResult = await query(allNotificationsQuery);
        console.log("Debug: Total de notificações na tabela:", allNotificationsResult);
        
        const adminNotificationsQuery = "SELECT COUNT(*) as total FROM notifications WHERE user_id = 1";
        const adminNotificationsResult = await query(adminNotificationsQuery);
        console.log("Debug: Notificações para admin (user_id = 1):", adminNotificationsResult);
      } else {
        console.log("Debug: Tabela notifications não existe");
      }
    } catch (error) {
      console.log("Erro ao verificar tabela notifications:", error);
    }
    
    const notifications = await query(notificationsQuery) as any[];
    console.log("Debug: Notificações encontradas:", notifications.length);
    
    // Debug: Mostrar detalhes das notificações
    console.log("Debug: Detalhes das notificações:");
    notifications.forEach((notification, index) => {
      console.log(`${index + 1}. ID: ${notification.id}, Type: ${notification.type}, Read: ${notification.read}, Created: ${notification.created_at}`);
    });

    // Buscar mensagens de chat recentes (últimas 20) - com tratamento de erro
    let chatMessages: any[] = [];
    try {
      const chatMessagesQuery = `
        SELECT 
          ocm.id,
          ocm.order_id,
          ocm.sender as sender_type,
          ocm.message,
          ocm.created_at,
          o.numero as order_number,
          c.nome as customer_name
        FROM order_chat_messages ocm
        JOIN orders o ON ocm.order_id = o.id
        JOIN customers c ON o.customer_id = c.id
        ORDER BY ocm.created_at DESC
        LIMIT 20
      `;
      
      chatMessages = await query(chatMessagesQuery) as any[];
      console.log("Debug: Mensagens de chat encontradas:", chatMessages.length);
      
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
    }

    // Buscar dúvidas de itens recentes (últimas 20) - com tratamento de erro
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
          c.nome as customer_name,
          oi.descricao as item_description
        FROM order_item_questions oiq
        JOIN orders o ON oiq.order_id = o.id
        JOIN customers c ON o.customer_id = c.id
        JOIN order_items oi ON oiq.item_id = oi.id
        ORDER BY oiq.created_at DESC
        LIMIT 20
      `;
      
      itemQuestions = await query(itemQuestionsQuery) as any[];
      console.log("Debug: Dúvidas de itens encontradas:", itemQuestions.length);
      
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
    }

    // Contadores
    const totalNotificationsCount = await query(
      "SELECT COUNT(*) as count FROM notifications WHERE user_id = 1"
    ) as any[];

    const unreadNotificationsCount = await query(
      "SELECT COUNT(*) as count FROM notifications WHERE user_id = 1 AND `read` = 0"
    ) as any[];

    const readNotificationsCount = await query(
      "SELECT COUNT(*) as count FROM notifications WHERE user_id = 1 AND `read` = 1"
    ) as any[];

    let recentChatMessagesCount = [{ count: 0 }];
    try {
      recentChatMessagesCount = await query(
        "SELECT COUNT(*) as count FROM order_chat_messages"
      ) as any[];
    } catch (error) {
      console.log("Erro ao contar mensagens de chat:", error);
    }

    let pendingQuestionsCount = [{ count: 0 }];
    try {
      pendingQuestionsCount = await query(
        "SELECT COUNT(*) as count FROM order_item_questions"
      ) as any[];
    } catch (error) {
      console.log("Erro ao contar dúvidas:", error);
    }

    console.log("Debug: Contadores - Total:", totalNotificationsCount[0]?.count);
    console.log("Debug: Contadores - Não lidas:", unreadNotificationsCount[0]?.count);
    console.log("Debug: Contadores - Lidas:", readNotificationsCount[0]?.count);
    console.log("Debug: Contadores - Chat:", recentChatMessagesCount[0]?.count);
    console.log("Debug: Contadores - Dúvidas:", pendingQuestionsCount[0]?.count);

    return NextResponse.json({
      success: true,
      data: {
        notifications: notifications || [],
        chatMessages: chatMessages || [],
        itemQuestions: itemQuestions || [],
        counts: {
          totalNotifications: totalNotificationsCount[0]?.count || 0,
          unreadNotifications: unreadNotificationsCount[0]?.count || 0,
          readNotifications: readNotificationsCount[0]?.count || 0,
          recentChatMessages: recentChatMessagesCount[0]?.count || 0,
          pendingQuestions: pendingQuestionsCount[0]?.count || 0
        }
      }
    });
  } catch (error) {
    console.error("Erro ao buscar resumo de notificações:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao buscar dados" },
      { status: 500 }
    );
  }
} 