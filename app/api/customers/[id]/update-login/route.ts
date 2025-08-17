import { NextResponse } from "next/server";
import { executeQuery } from "@/lib/database";

// PATCH /api/customers/[id]/update-login
export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  try {
    const { id } = params;
    const body = await req.json();
    const { login, email } = body;

    if (!login && !email) {
      return NextResponse.json({ success: false, message: "Login ou Email são obrigatórios." }, { status: 400 });
    }

    // Validação de duplicidade (ignora o próprio cliente)
    const exists = await executeQuery(
      "SELECT id FROM customers WHERE (email = ? OR login = ?) AND id != ?",
      [email, login, id]
    );
    if ((exists as any[]).length > 0) {
      return NextResponse.json({ success: false, message: "Login ou Email já cadastrado." }, { status: 400 });
    }

    // Atualiza apenas login/email
    await executeQuery(
      "UPDATE customers SET login = ?, email = ? WHERE id = ?",
      [login, email, id]
    );

    return NextResponse.json({ success: true, message: "Login/Email atualizado com sucesso." });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
} 