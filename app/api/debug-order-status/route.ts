import { NextResponse } from "next/server";
import { executeQuery } from "@/lib/database";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get("orderId");
    
    if (!orderId) {
      return NextResponse.json({ 
        success: false, 
        error: "orderId é obrigatório" 
      }, { status: 400 });
    }
    
    const result = await executeQuery(
      "SELECT id, numero, status_pedido, status_finalizado FROM orders WHERE id = ?",
      [orderId]
    ) as any[];
    
    if (result.length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: "Pedido não encontrado" 
      }, { status: 404 });
    }
    
    const order = result[0];
    
    return NextResponse.json({ 
      success: true, 
      order: {
        id: order.id,
        numero: order.numero,
        status_pedido: order.status_pedido,
        status_finalizado: order.status_finalizado,
        statusType: typeof order.status_pedido
      }
    });
  } catch (error) {
    return NextResponse.json({ 
      success: false, 
      error: String(error) 
    }, { status: 500 });
  }
}
