import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

let lang = "pt"

export async function GET() {
  try {
    let exporters = await executeQuery(`
      SELECT * FROM exporters 
      ORDER BY nome_empresa
    `);
    if (!Array.isArray(exporters)) exporters = [];

    // Buscar dados bancários para cada exportador
    for (const exporter of exporters as any[]) {
      const bankDetails = await executeQuery(
        "SELECT informacoes_bancarias FROM exporter_bank_details WHERE exporter_id = ? LIMIT 1",
        [exporter.id]
      );
      const infoBanc = Array.isArray(bankDetails) ? (bankDetails as any[])[0]?.informacoes_bancarias : null;
      // Corrigir: retornar dentro de bank_details ao invés de no root
      exporter.bank_details = { informacoes_bancarias: infoBanc || null };
    }

    return NextResponse.json({
      success: true,
      data: exporters,
    })
  } catch (error) {
    console.error("Erro ao buscar exportadores:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao buscar exportadores",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    lang = body.lang || "pt";
    const {
      nome_empresa,
      cnpj,
      registration_number,
      endereco,
      cidade,
      estado,
      cep,
      pais,
      telefone,
      email,
      website,
      logo_url,
      carimbo_url, // Adicionar campo carimbo_url
      nome_contato,
      cargo_contato,
      telefone_contato,
      email_contato,
      ativo = 1,
      informacoes_bancarias,
    } = body;

    // Cria exportador
    const result: any = await executeQuery(
      `INSERT INTO exporters (nome_empresa, cnpj, registration_number, endereco, cidade, estado, cep, pais, telefone, email, website, logo_url, carimbo_url, nome_contato, cargo_contato, telefone_contato, email_contato, ativo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        nome_empresa,
        cnpj,
        registration_number,
        endereco,
        cidade,
        estado,
        cep,
        pais,
        telefone,
        email,
        website,
        logo_url,
        carimbo_url, // Incluir carimbo_url
        nome_contato,
        cargo_contato,
        telefone_contato,
        email_contato,
        ativo
      ]
    );
    const exporter_id = result.insertId;

    // Cria dados bancários se enviados
    if (informacoes_bancarias) {
      await executeQuery(
        `INSERT INTO exporter_bank_details (exporter_id, informacoes_bancarias, ativo)
         VALUES (?, ?, 1)`,
        [
          exporter_id,
          informacoes_bancarias || ''
        ]
      );
    }

    return NextResponse.json({
      success: true,
      message: lang === "en" ? "Exporter registered successfully" : "Exportador cadastrado com sucesso",
      exporter_id
    });
  } catch (error) {
    console.error("Erro ao cadastrar exportador:", error, JSON.stringify(error));
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : String(error),
        message: lang === "en" ? "Error registering exporter" : "Erro ao cadastrar exportador"
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  function safe(val: any) {
    return typeof val === 'undefined' ? null : val;
  }
  try {
    const body = await request.json();
    lang = body.lang || "pt";
    const {
      id,
      nome_empresa,
      cnpj,
      registration_number,
      endereco,
      cidade,
      estado,
      cep,
      pais,
      telefone,
      email,
      website,
      logo_url,
      carimbo_url, // Adicionar campo carimbo_url
      nome_contato,
      cargo_contato,
      telefone_contato,
      email_contato,
      ativo = 1,
      informacoes_bancarias,
    } = body;

    // Atualiza exportador
    await executeQuery(
      `UPDATE exporters SET nome_empresa=?, cnpj=?, registration_number=?, endereco=?, cidade=?, estado=?, cep=?, pais=?, telefone=?, email=?, website=?, logo_url=?, carimbo_url=?, nome_contato=?, cargo_contato=?, telefone_contato=?, email_contato=?, ativo=? WHERE id=?`,
      [
        safe(nome_empresa),
        safe(cnpj),
        safe(registration_number),
        safe(endereco),
        safe(cidade),
        safe(estado),
        safe(cep),
        safe(pais),
        safe(telefone),
        safe(email),
        safe(website),
        safe(logo_url),
        safe(carimbo_url), // Incluir carimbo_url
        safe(nome_contato),
        safe(cargo_contato),
        safe(telefone_contato),
        safe(email_contato),
        safe(ativo),
        safe(id)
      ]
    );

    // Atualiza ou cria dados bancários
    if (informacoes_bancarias) {
      // Verifica se já existe
      const existing = await executeQuery(
        `SELECT id FROM exporter_bank_details WHERE exporter_id = ? LIMIT 1`,
        [safe(id)]
      );
      if (Array.isArray(existing) && existing.length > 0) {
        // Atualiza
        await executeQuery(
          `UPDATE exporter_bank_details SET informacoes_bancarias=?, ativo=1 WHERE exporter_id=?`,
          [
            safe(informacoes_bancarias),
            safe(id)
          ]
        );
      } else {
        // Cria
        await executeQuery(
          `INSERT INTO exporter_bank_details (exporter_id, informacoes_bancarias, ativo)
           VALUES (?, ?, 1)`,
          [
            safe(id),
            safe(informacoes_bancarias)
          ]
        );
      }
    }

    return NextResponse.json({
      success: true,
      message: lang === "en" ? "Exporter updated successfully" : "Exportador atualizado com sucesso",
      exporter_id: id
    });
  } catch (error) {
    console.error("Erro ao atualizar exportador:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : String(error),
        message: lang === "en" ? "Error updating exporter" : "Erro ao atualizar exportador"
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { id, lang = "pt" } = await request.json();
    console.log("Tentando deletar exportador id:", id);
    if (!id) {
      return NextResponse.json({ success: false, message: lang === "en" ? "ID is required" : "ID obrigatório" }, { status: 400 });
    }
    await executeQuery("DELETE FROM exporters WHERE id = ?", [id]);
    return NextResponse.json({ success: true, message: lang === "en" ? "Exporter deleted successfully" : "Exportador excluído com sucesso" });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Erro ao excluir exportador", error: String(error) }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, ativo, lang = "pt" } = await request.json();
    if (typeof id === "undefined" || typeof ativo === "undefined") {
      return NextResponse.json({ success: false, message: lang === "en" ? "ID and status required" : "ID e status obrigatórios" }, { status: 400 });
    }
    await executeQuery("UPDATE exporters SET ativo = ? WHERE id = ?", [ativo ? 1 : 0, id]);
    return NextResponse.json({ success: true, message: lang === "en" ? (ativo ? "Exporter activated" : "Exporter deactivated") : (ativo ? "Exportador ativado" : "Exportador desativado") });
  } catch (error) {
    return NextResponse.json({ success: false, message: "Erro ao atualizar status", error: String(error) }, { status: 500 });
  }
}
