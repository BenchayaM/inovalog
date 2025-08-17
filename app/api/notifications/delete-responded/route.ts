import { NextResponse } from "next/server";
import { executeQuery } from "@/lib/database";

export async function DELETE(request: Request) {
  try {
    console.log("=== API: Apagar notificações respondidas ===");

    // Apagar notificações respondidas (lidas e que não são pedidos novos)
    // Assumindo que respondidas são as lidas que não são do tipo 'pedido'
    const result = await executeQuery(
      "DELETE FROM notifications WHERE user_id = 1 AND `read` = 1 AND type != 'pedido'"
    );

    console.log("Notificações respondidas apagadas:", result);

    return NextResponse.json({
      success: true,
      message: "Notificações respondidas apagadas com sucesso"
    });
  } catch (error) {
    console.error("Erro ao apagar notificações respondidas:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao apagar notificações" },
      { status: 500 }
    );
  }
} 