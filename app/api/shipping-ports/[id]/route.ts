import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const { codigo, nome, cidade, pais, tipo } = body
    const portId = parseInt(params.id)

    // Validações básicas
    if (!codigo || !nome || !pais) {
      return NextResponse.json(
        { error: "Código, nome e país são obrigatórios" },
        { status: 400 }
      )
    }

    // Verificar se o porto existe
    const existingPort = await executeQuery(
      "SELECT id FROM shipping_ports WHERE id = ?",
      [portId]
    ) as any[]

    if (existingPort.length === 0) {
      return NextResponse.json(
        { error: "Porto não encontrado" },
        { status: 404 }
      )
    }

    // Verificar se o código já existe em outro porto
    const duplicateCode = await executeQuery(
      "SELECT id FROM shipping_ports WHERE codigo = ? AND id != ?",
      [codigo, portId]
    ) as any[]

    if (duplicateCode.length > 0) {
      return NextResponse.json(
        { error: "Código do porto já existe" },
        { status: 400 }
      )
    }

    // Atualizar porto
    await executeQuery(
      `UPDATE shipping_ports 
       SET codigo = ?, nome = ?, cidade = ?, pais = ?, tipo = ?
       WHERE id = ?`,
      [codigo, nome, cidade || "", pais, tipo || "Marítimo", portId]
    )

    return NextResponse.json({
      success: true,
      message: "Porto atualizado com sucesso",
    })
  } catch (error) {
    console.error("Erro ao atualizar porto:", error)
    return NextResponse.json(
      { error: "Erro ao atualizar porto" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const portId = parseInt(params.id)

    // Verificar se o porto existe
    const existingPort = await executeQuery(
      "SELECT id FROM shipping_ports WHERE id = ?",
      [portId]
    ) as any[]

    if (existingPort.length === 0) {
      return NextResponse.json(
        { error: "Porto não encontrado" },
        { status: 404 }
      )
    }

    // Deletar porto (hard delete)
    await executeQuery(
      "DELETE FROM shipping_ports WHERE id = ?",
      [portId]
    )

    return NextResponse.json({
      success: true,
      message: "Porto deletado com sucesso",
    })
  } catch (error) {
    console.error("Erro ao deletar porto:", error)
    return NextResponse.json(
      { error: "Erro ao deletar porto" },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    const portId = parseInt(params.id, 10);
    const { ativo } = await request.json();

    if (typeof ativo !== 'boolean') {
      return NextResponse.json(
        { error: "O campo 'ativo' é obrigatório e deve ser um booleano." },
        { status: 400 }
      );
    }

    const result: any = await executeQuery(
      "UPDATE shipping_ports SET ativo = ? WHERE id = ?",
      [ativo, portId]
    );
    
    if (result.affectedRows === 0) {
        return NextResponse.json(
            { error: "Porto não encontrado ou nenhum dado foi alterado." },
            { status: 404 }
        );
    }
    
    return NextResponse.json({
      success: true,
      message: "Status do porto atualizado com sucesso.",
    });

  } catch (error) {
    console.error("Erro ao atualizar status do porto:", error);
    return NextResponse.json(
      { error: "Erro interno ao atualizar o status do porto." },
      { status: 500 }
    );
  }
} 