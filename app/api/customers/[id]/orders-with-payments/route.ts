import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/database";
import { validateSession } from "@/lib/auth-utils";

export async function GET(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    // Autenticação do cliente
    const sessionToken = req.headers.get("cookie")?.match(/session-token=([^;]+)/)?.[1] || null;
    if (!sessionToken) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 });
    }
    const session = await validateSession(sessionToken);
    if (!session) {
      return NextResponse.json({ error: "Sessão inválida" }, { status: 401 });
    }
    const customerId = params.id;
    if (String((session as any).user_id) !== String(customerId)) {
      return NextResponse.json({ error: "Acesso negado" }, { status: 403 });
    }

    // Buscar todos os pedidos do cliente
    const orders = await query(
      `SELECT o.id, o.numero, o.data_pedido, o.status_pedido, o.valor_total, o.moeda
       FROM orders o
       WHERE o.customer_id = ?
       ORDER BY o.data_pedido DESC`,
      [customerId]
    );

    // Buscar pagamentos de todos os pedidos
    const orderIds = Array.isArray(orders) ? orders.map((o: any) => o.id) : [];
    let payments: any[] = [];
    if (orderIds.length > 0) {
      const placeholders = orderIds.map(() => '?').join(',');
      const paymentsResult = await query(
        `SELECT order_id, SUM(valor) as total_paid
         FROM payments
         WHERE order_id IN (${placeholders})
         GROUP BY order_id`,
        orderIds
      );
      payments = Array.isArray(paymentsResult) ? paymentsResult : [];
    }

    // Montar resposta com preços personalizados
    const ordersWithPayments = await Promise.all((Array.isArray(orders) ? orders : []).map(async (order: any) => {
      const payment = payments.find((p: any) => String(p.order_id) === String(order.id));
      const paidAmount = payment ? Number(payment.total_paid) : 0;
      
      // SEMPRE usar os valores gravados do pedido (congelados no momento da criação)
      // Não recalcular preços baseado em regras atuais do cliente
      const orderValue = Number(order.valor_total) || 0;
      
      const remaining = orderValue - paidAmount;
      let paymentStatus = 'paid';
      if (remaining > 0 && paidAmount > 0) paymentStatus = 'partial';
      if (remaining > 0 && paidAmount === 0) paymentStatus = 'pending';
      if (remaining <= 0) paymentStatus = 'paid';
      
      return {
        id: order.id,
        numero: order.numero,
        data_pedido: order.data_pedido,
        status_pedido: order.status_pedido,
        valor_total: orderValue,
        moeda: order.moeda || 'USD',
        paidAmount,
        remaining,
        paymentStatus,
      };
    }));

    return NextResponse.json({
      success: true,
      data: ordersWithPayments,
    });
  } catch (error) {
    console.error("[API] Erro ao buscar pedidos com pagamentos:", error);
    return NextResponse.json({ error: "Erro ao buscar pedidos com pagamentos" }, { status: 500 });
  }
} 