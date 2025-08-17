import { NextRequest, NextResponse } from "next/server";
import { executeQuery } from "@/lib/database";
import { RowDataPacket } from "mysql2";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const number = searchParams.get("number");
    if (!number) {
      return NextResponse.json({ success: false, error: "Número da proforma é obrigatório" }, { status: 400 });
    }
    const proformaRows = await executeQuery(
      "SELECT snapshot_json FROM proforma_invoices WHERE numero = ? LIMIT 1",
      [number]
    );
    const rows = proformaRows as RowDataPacket[];
    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ success: false, error: "Proforma não encontrada" }, { status: 404 });
    }
    const snapshot = rows[0]?.snapshot_json;
    if (!snapshot) {
      return NextResponse.json({ success: false, error: "snapshot_json não encontrado" }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: JSON.parse(snapshot) });
  } catch (error) {
    return NextResponse.json({ success: false, error: "Erro ao buscar snapshot_json", details: error instanceof Error ? error.message : error }, { status: 500 });
  }
} 