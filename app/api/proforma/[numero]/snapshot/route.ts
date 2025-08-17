import { NextRequest, NextResponse } from "next/server";
import { executeQuery } from "@/lib/database";

export async function GET(req: NextRequest, context: { params: Promise<{ numero: string }> }) {
  try {
    const { numero } = await context.params;
    
    // Buscar proforma pelo número
    const proformaRows = await executeQuery(
      `SELECT * FROM proforma_invoices WHERE numero = ? LIMIT 1`,
      [numero]
    );
    
    if (!Array.isArray(proformaRows) || proformaRows.length === 0) {
      return NextResponse.json({ success: false, error: "Proforma não encontrada" }, { status: 404 });
    }
    
    const proforma = (proformaRows as any[])[0];
    
    // Usar o snapshot_json como fonte única de dados
    // Este é exatamente o mesmo formato usado no preview do formulário
    let proformaData = {};
    
    if (proforma.snapshot_json) {
      try {
        proformaData = JSON.parse(proforma.snapshot_json);
        console.log("[SNAPSHOT] Dados carregados do snapshot:", proformaData);
      } catch (error) {
        console.error("[SNAPSHOT] Erro ao parsear snapshot_json:", error);
        return NextResponse.json({ success: false, error: "Erro ao carregar dados da proforma" }, { status: 500 });
      }
    } else {
      console.error("[SNAPSHOT] snapshot_json não encontrado para proforma:", numero);
      return NextResponse.json({ success: false, error: "Dados da proforma não encontrados" }, { status: 404 });
    }
    
    // Retornar os dados exatos do snapshot
    return NextResponse.json({
      success: true,
      data: proformaData
    });
    
  } catch (error) {
    console.error("[SNAPSHOT] Erro:", error);
    return NextResponse.json({ success: false, error: "Erro interno do servidor" }, { status: 500 });
  }
} 