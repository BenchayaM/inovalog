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
    const customerId = (session as any).user_id;
    const orderId = params.id;

    // Buscar pedido
    const orderResult = await query(
      `SELECT o.*, c.nome as cliente_nome, c.documento as cliente_documento, c.email as cliente_email, c.telefone as cliente_telefone, c.endereco as cliente_endereco
       FROM orders o
       LEFT JOIN customers c ON o.customer_id = c.id
       WHERE o.id = ? AND o.customer_id = ?`,
      [orderId, customerId]
    );
    if (!orderResult || !orderResult[0]) {
      return NextResponse.json({ error: "Pedido não encontrado" }, { status: 404 });
    }
    const order = orderResult[0];

    // Buscar histórico de pagamentos
    const payments = await query(
      `SELECT id, data_pagamento, valor, metodo, referencia, status, descricao, comprovante
       FROM payments WHERE order_id = ? ORDER BY data_pagamento ASC`,
      [orderId]
    );

    // Buscar produtos do pedido
    const products = await query(
      `SELECT descricao as name, quantidade, preco_unitario as unitPrice, valor_total as total
       FROM order_items WHERE order_id = ?`,
      [orderId]
    );

    // Calcular totais
    const paymentsArray = Array.isArray(payments) ? (payments as any[]).filter(p => p && typeof p.valor !== 'undefined') : [];
    const paidAmount = paymentsArray.reduce((sum, p) => sum + (Number((p as any).valor) || 0), 0);
    const orderValue = Number(order.valor_total) || 0;
    const remaining = orderValue - paidAmount;

    return NextResponse.json({
      success: true,
      data: {
        order: {
          id: order.id,
          numero: order.numero,
          data_pedido: order.data_pedido,
          status: order.status_pedido,
          valor_total: orderValue,
          desconto: order.desconto || 0,
          moeda: order.moeda || 'USD',
        },
        paymentHistory: paymentsArray,
        totals: {
          orderValue,
          paidAmount,
          remaining,
        },
        client: {
          name: order.cliente_nome,
          document: order.cliente_documento,
          email: order.cliente_email,
          phone: order.cliente_telefone,
          address: order.cliente_endereco,
        },
        products,
      }
    });
  } catch (error) {
    console.error("[API] Erro ao buscar detalhes de pagamento:", error);
    return NextResponse.json({ error: "Erro ao buscar detalhes de pagamento" }, { status: 500 });
  }
} 