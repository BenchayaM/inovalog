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
    
    // Verificar se snapshot_json existe
    let snapshotData: any = null;
    if (proforma.snapshot_json) {
      try {
        snapshotData = JSON.parse(proforma.snapshot_json);
      } catch (error) {
        console.error("[DEBUG] Erro ao parsear snapshot_json:", error);
      }
    }
    
    // Retornar informações de debug
    return NextResponse.json({
      success: true,
      debug: {
        numero: proforma.numero,
        temSnapshot: !!proforma.snapshot_json,
        tamanhoSnapshot: proforma.snapshot_json ? proforma.snapshot_json.length : 0,
        snapshotData: snapshotData,
        estruturaSnapshot: snapshotData ? Object.keys(snapshotData) : [],
        temExportador: snapshotData?.exportador ? true : false,
        temCliente: snapshotData?.cliente ? true : false,
        temConfiguracao: snapshotData?.configuracao ? true : false,
        temItems: snapshotData?.items ? snapshotData.items.length : 0,
        temServicos: snapshotData?.servicos ? snapshotData.servicos.length : 0,
        dadosCompletos: snapshotData
      }
    });
    
  } catch (error) {
    console.error("[DEBUG] Erro:", error);
    return NextResponse.json({ success: false, error: "Erro interno do servidor" }, { status: 500 });
  }
} 