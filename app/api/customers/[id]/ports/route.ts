import { NextResponse } from "next/server";
import { executeQuery, transaction } from "@/lib/database";

// GET /api/customers/[id]/ports - Lista os portos de destino do cliente
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id) {
    return NextResponse.json({ success: false, message: "ID do cliente é obrigatório." }, { status: 400 });
  }
  try {
    const ports = await executeQuery(
      `SELECT sp.id, sp.codigo, sp.nome, sp.cidade, sp.pais, sp.tipo
       FROM customer_ports cp
       JOIN shipping_ports sp ON cp.port_id = sp.id
       WHERE cp.customer_id = ?`,
      [id]
    );
    return NextResponse.json({ success: true, data: ports });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

// POST /api/customers/[id]/ports - Adiciona um ou mais portos ao cliente
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!id) {
    return NextResponse.json({ success: false, message: "ID do cliente é obrigatório." }, { status: 400 });
  }
  try {
    const body = await req.json();
    const { portIds } = body; // Expects: { portIds: [1,2,3] }
    if (!Array.isArray(portIds) || portIds.length === 0) {
      return NextResponse.json({ success: false, message: "Informe ao menos um porto." }, { status: 400 });
    }
    await transaction(async (connection) => {
      for (const portId of portIds) {
        await connection.query(
          "INSERT IGNORE INTO customer_ports (customer_id, port_id) VALUES (?, ?)",
          [id, portId]
        );
      }
    });
    return NextResponse.json({ success: true, message: "Portos adicionados ao cliente." });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
}

// DELETE /api/customers/[id]/ports/[portId] - Remove um porto do cliente
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string, portId: string }> }) {
  const { id, portId } = await params;
  if (!id || !portId) {
    return NextResponse.json({ success: false, message: "ID do cliente e do porto são obrigatórios." }, { status: 400 });
  }
  try {
    await executeQuery(
      "DELETE FROM customer_ports WHERE customer_id = ? AND port_id = ?",
      [id, portId]
    );
    return NextResponse.json({ success: true, message: "Porto removido do cliente." });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: error.message }, { status: 500 });
  }
} 