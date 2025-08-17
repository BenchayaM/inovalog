import { NextResponse } from "next/server";
import { executeQuery } from "@/lib/database";

export async function POST(request: Request) {
  try {
    const { orderId, newStatus } = await request.json();
    
    if (!orderId || !newStatus) {
      return NextResponse.json({ 
        success: false, 
        error: "orderId e newStatus são obrigatórios" 
      }, { status: 400 });
    }
    
    await executeQuery(
      "UPDATE orders SET status_pedido = ? WHERE id = ?",
      [newStatus, orderId]
    );
    
    return NextResponse.json({ 
      success: true, 
      message: `Status atualizado para: ${newStatus}` 
    });
  } catch (error) {
    return NextResponse.json({ 
      success: false, 
      error: String(error) 
    }, { status: 500 });
  }
}
