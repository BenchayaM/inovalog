import { NextResponse } from "next/server";
import { executeQuery } from "@/lib/database";

export async function GET() {
  try {
    // Buscar todos os status únicos na tabela orders
    const result = await executeQuery(
      "SELECT DISTINCT status_pedido, status_finalizado FROM orders ORDER BY status_pedido"
    ) as any[];
    
    return NextResponse.json({ 
      success: true, 
      statuses: result,
      total: result.length
    });
  } catch (error) {
    return NextResponse.json({ 
      success: false, 
      error: String(error) 
    }, { status: 500 });
  }
}
