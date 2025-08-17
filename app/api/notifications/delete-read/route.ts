import { NextResponse } from "next/server";
import { executeQuery } from "@/lib/database";

export async function DELETE(request: Request) {
  try {
    console.log("=== API: Apagar notificações lidas ===");

    // Apagar notificações lidas do usuário admin (user_id = 1)
    const result = await executeQuery(
      "DELETE FROM notifications WHERE user_id = 1 AND `read` = 1"
    );

    console.log("Notificações lidas apagadas:", result);

    return NextResponse.json({
      success: true,
      message: "Notificações lidas apagadas com sucesso"
    });
  } catch (error) {
    console.error("Erro ao apagar notificações lidas:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao apagar notificações" },
      { status: 500 }
    );
  }
} 