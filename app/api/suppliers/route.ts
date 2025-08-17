import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function GET() {
  try {
    const suppliers = await executeQuery(`
      SELECT * FROM suppliers 
      ORDER BY nome_empresa
    `)

    return NextResponse.json({
      success: true,
      data: suppliers,
    })
  } catch (error) {
    console.error("Erro ao buscar fornecedores:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao buscar fornecedores",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const {
      nome_empresa,
      cnpj,
      endereco,
      cidade,
      estado,
      provincia,
      cep,
      pais,
      telefone,
      email,
      website,
      nome_contato,
      cargo_contato,
      telefone_contato,
      email_contato,
      observacoes,
      ativo = 1,
    } = body;

    if (!nome_empresa || !endereco || !cep || !pais) {
      return NextResponse.json(
        { success: false, error: "Campos obrigatórios (Nome do Fornecedor, Endereço, Código Postal, País) não foram preenchidos." },
        { status: 400 }
      );
    }

    const result: any = await executeQuery(
      `INSERT INTO suppliers (nome_empresa, cnpj, endereco, cidade, estado, provincia, cep, pais, telefone, email, website, nome_contato, cargo_contato, telefone_contato, email_contato, observacoes, ativo)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        nome_empresa,
        cnpj || null,
        endereco,
        cidade || null,
        estado || null,
        provincia || null,
        cep,
        pais,
        telefone || null,
        email || null,
        website || null,
        nome_contato || null,
        cargo_contato || null,
        telefone_contato || null,
        email_contato || null,
        observacoes || null,
        ativo
      ]
    );

    return NextResponse.json({
      success: true,
      message: "Fornecedor cadastrado com sucesso",
      supplier_id: result.insertId,
    });
  } catch (error) {
    console.error("Erro ao cadastrar fornecedor:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Erro desconhecido ao cadastrar fornecedor",
      },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const {
      id,
      nome_empresa,
      cnpj,
      endereco,
      cidade,
      estado,
      provincia,
      cep,
      pais,
      telefone,
      email,
      website,
      nome_contato,
      cargo_contato,
      telefone_contato,
      email_contato,
      observacoes,
    } = body;

    if (!id || !nome_empresa || !endereco || !pais) {
      return NextResponse.json(
        { success: false, error: "Campos obrigatórios (ID, Nome da Empresa, Endereço, País) não foram preenchidos." },
        { status: 400 }
      );
    }

    await executeQuery(
      `UPDATE suppliers SET 
        nome_empresa = ?, cnpj = ?, endereco = ?, cidade = ?, estado = ?, provincia = ?, cep = ?, pais = ?, 
        telefone = ?, email = ?, website = ?, nome_contato = ?, cargo_contato = ?, telefone_contato = ?, email_contato = ?, observacoes = ?
       WHERE id = ?`,
      [
        nome_empresa,
        cnpj || null,
        endereco,
        cidade || null,
        estado || null,
        provincia || null,
        cep || null,
        pais,
        telefone || null,
        email || null,
        website || null,
        nome_contato || null,
        cargo_contato || null,
        telefone_contato || null,
        email_contato || null,
        observacoes || null,
        id
      ]
    );

    return NextResponse.json({
      success: true,
      message: "Fornecedor atualizado com sucesso.",
    });
  } catch (error) {
    console.error("Erro ao atualizar fornecedor:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Erro desconhecido ao atualizar fornecedor",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const { id, ativo } = await request.json();

    if (id === undefined || ativo === undefined) {
      return NextResponse.json(
        { success: false, error: "ID e status são obrigatórios." },
        { status: 400 }
      );
    }

    await executeQuery(
      `UPDATE suppliers SET ativo = ? WHERE id = ?`,
      [ativo, id]
    );

    return NextResponse.json({
      success: true,
      message: "Status do fornecedor atualizado com sucesso.",
    });
  } catch (error) {
    console.error("Erro ao atualizar status do fornecedor:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Erro desconhecido ao atualizar status",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const { id } = await request.json();

    if (!id) {
      return NextResponse.json(
        { success: false, error: "ID do fornecedor é obrigatório." },
        { status: 400 }
      );
    }

    await executeQuery(
      `DELETE FROM suppliers WHERE id = ?`,
      [id]
    );

    return NextResponse.json({
      success: true,
      message: "Fornecedor excluído com sucesso.",
    });
  } catch (error) {
    console.error("Erro ao excluir fornecedor:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Erro desconhecido ao excluir fornecedor",
      },
      { status: 500 }
    );
  }
}
