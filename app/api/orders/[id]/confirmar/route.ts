import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

// Função para buscar o pedido completo (igual ao GET /api/orders/[id])
async function getFullOrder(orderId: string) {
  // Buscar pedido
  const orderQuery = `SELECT * FROM orders WHERE id = ?`;
  const orders = await executeQuery(orderQuery, [orderId]) as any[];
  if (!Array.isArray(orders) || orders.length === 0) return null;
  const order = orders[0];

  // Buscar itens
  const itemsQuery = `
    SELECT oi.*, p.nome as produto_nome, p.codigo as produto_codigo
    FROM order_items oi
    LEFT JOIN products p ON oi.product_id = p.id
    WHERE oi.order_id = ?
    ORDER BY oi.ordem, oi.id
  `;
  const items = await executeQuery(itemsQuery, [orderId]) as any[];

  // Buscar serviços
  const servicesQuery = `SELECT * FROM order_services WHERE order_id = ?`;
  const services = await executeQuery(servicesQuery, [orderId]) as any[];

  // Buscar documentos
  let documents: any[] = [];
  try {
    const documentsQuery = `SELECT * FROM order_documents WHERE order_id = ? ORDER BY id`;
    documents = await executeQuery(documentsQuery, [orderId]) as any[];
  } catch (e) { documents = []; }

  // Mapear para o formato esperado
  return {
    id: order.id,
    number: order.numero,
    date: order.data_pedido,
    approvalDate: order.data_aprovacao,
    estimatedDelivery: order.data_entrega_prevista,
    status: order.status,
    status_proforma: order.status_proforma,
    status_analise: order.status_analise,
    paymentStatus: order.status_pagamento,
    paymentMethod: order.metodo_pagamento,
    shippingMethod: order.metodo_envio,
    trackingNumber: order.numero_rastreio,
    clientNotes: order.observacoes,
    adminNotes: order.observacoes_admin,
    items: (items || []).map(item => ({
      id: item.id,
      code: item.produto_codigo || item.codigo || item.code,
      name: item.produto_nome || item.nome,
      quantity: item.quantidade || item.quantity,
      unit: item.unidade || item.unit,
      unitPrice: item.preco_unitario || item.unitPrice,
      totalPrice: item.valor_total || item.totalPrice,
      total: item.valor_total || item.totalPrice,
      notes: item.observacoes || item.notes,
      desconto: item.desconto || 0,
      incluir_na_proforma: item.incluir_na_proforma !== undefined ? item.incluir_na_proforma : 1,
    })),
    services: (services || []).map(service => ({
      id: service.id,
      name: service.nome,
      value: service.valor,
      quantity: service.quantidade,
    })),
    documents: documents || [],
    history: [],
    can_edit: order.status_proforma === "pendente",
    can_delete: order.status_proforma === "pendente",
    total: (items || []).reduce((sum, item) => sum + Number(item.valor_total || 0), 0) + (services || []).reduce((sum, s) => sum + Number(s.valor || 0) * Number(s.quantidade || 1), 0),
  };
}

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    console.log("=== API: Confirmar análise do pedido ===", params.id)

    const orderId = params.id
    console.log("Confirmando análise para pedido ID:", orderId)

    // Verificar se o pedido existe
    const orderQuery = "SELECT * FROM orders WHERE id = ?"
    const orders = await executeQuery(orderQuery, [orderId]) as any[]

    if (!Array.isArray(orders) || orders.length === 0) {
      console.log("Pedido não encontrado:", orderId)
      return NextResponse.json({ error: "Pedido não encontrado" }, { status: 404 })
    }

    const order = orders[0]
    console.log("Pedido encontrado:", order.id, "Status atual:", order.status_analise)

    // Atualizar status_pedido para 'aguardando_proforma' e data_aprovacao para NOW()
    console.log("Atualizando status_pedido para 'aguardando_proforma' e data_aprovacao para NOW()...");
    await executeQuery(
      "UPDATE orders SET status_pedido = 'aguardando_proforma', data_aprovacao = NOW() WHERE id = ?",
      [orderId]
    );

    // Buscar o pedido completo atualizado
    const fullOrder = await getFullOrder(orderId);
    if (!fullOrder) {
      return NextResponse.json({ error: "Pedido não encontrado após atualização" }, { status: 404 });
    }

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
      data: fullOrder,
      refreshNotifications: true // Flag para indicar que deve buscar notificações
    });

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