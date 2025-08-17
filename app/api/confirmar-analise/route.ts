import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function POST(request: Request) {
  try {
    console.log("=== API: Confirmar análise do pedido (alternativa) ===")
    
    const body = await request.json()
    const orderId = body.orderId || "18" // Default para teste
    
    console.log("Confirmando análise para pedido ID:", orderId)

    // Verificar se o pedido existe
    const orderQuery = "SELECT * FROM orders WHERE id = ?"
    const orders = await executeQuery(orderQuery, [orderId]) as any[]

    if (!Array.isArray(orders) || orders.length === 0) {
      console.log("Pedido não encontrado:", orderId)
      return NextResponse.json({ error: "Pedido não encontrado" }, { status: 404 })
    }

    const order = orders[0] as any
    console.log("Pedido encontrado:", order.id, "Status atual:", order.status_analise)

    // Atualizar status_analise para 'aguardando_proforma' explicitamente
    console.log("Atualizando status_analise para 'aguardando_proforma'...")
    console.log("Recebido orderId:", orderId);
    const result = await executeQuery(
      "UPDATE orders SET status_analise = 'aguardando_proforma' WHERE id = ?",
      [orderId]
    );
    console.log("Resultado do UPDATE:", result);
    const orderResult = await executeQuery("SELECT status_analise FROM orders WHERE id = ?", [orderId]);
    let statusAnalise = undefined;
    if (Array.isArray(orderResult) && orderResult.length > 0) {
      statusAnalise = orderResult[0].status_analise;
    }
    console.log("Status_analise após update:", statusAnalise);

    console.log("Análise confirmada para o pedido:", orderId)

    // Criar notificação para o cliente
    try {
      await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/api/notifications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: order.customer_id, // ID do cliente
          type: "analise",
          message: `Seu pedido ${order.numero} foi analisado e está aguardando geração da proforma.`,
          related_id: orderId
        })
      });
      console.log("Notificação criada para o cliente ID:", order.customer_id);
    } catch (e) {
      console.error("Erro ao criar notificação de análise confirmada:", e);
    }

    return NextResponse.json({
      success: true,
      message: "Análise confirmada com sucesso",
      orderId: orderId,
      newStatus: "aguardando_proforma",
      previousStatus: order.status_analise,
      refreshNotifications: true // Flag para indicar que deve buscar notificações
    })

  } catch (error) {
    console.error("Erro ao confirmar análise:", error)
    return NextResponse.json(
      { 
        success: false, 
        error: "Erro interno do servidor",
        details: error instanceof Error ? error.message : "Erro desconhecido"
      },
      { status: 500 }
    )
  }
} 