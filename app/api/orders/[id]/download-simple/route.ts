import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/database";

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    console.log("=== TESTE SIMPLIFICADO PDF ===");
    const { id } = await context.params;
    const orderId = id;
    
    // Buscar pedido básico
    const orders = await query(`
      SELECT o.*, c.nome as cliente_nome
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      WHERE o.id = ?
    `, [orderId]) as any[];

    if (!orders || orders.length === 0) {
      return NextResponse.json({ success: false, error: "Pedido não encontrado" }, { status: 404 });
    }
    
    const order = orders[0];
    console.log("Pedido encontrado:", order.numero);
    
    // Retornar dados básicos em JSON para testar
    return NextResponse.json({
      success: true,
      data: {
        numero: order.numero,
        cliente: order.cliente_nome,
        data: order.data_pedido,
        status: order.status_pedido
      }
    });

  } catch (error) {
    console.error("Erro no teste simplificado:", error);
    return NextResponse.json(
      { 
        success: false, 
        error: "Erro no teste",
        details: error instanceof Error ? error.message : "Erro desconhecido"
      },
      { status: 500 }
    );
  }
} 