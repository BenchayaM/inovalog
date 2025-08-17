import { NextRequest, NextResponse } from "next/server";

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await context.params;
    
    // Redirecionar para a página de download do pedido que já está funcionando
    return NextResponse.redirect(new URL(`/admin/documents/order/${id}`, req.url));
    
  } catch (error) {
    console.error("Erro no redirecionamento:", error);
    return NextResponse.json(
      { 
        success: false, 
        error: "Erro no redirecionamento",
        details: error instanceof Error ? error.message : "Erro desconhecido"
      },
      { status: 500 }
    );
  }
}
