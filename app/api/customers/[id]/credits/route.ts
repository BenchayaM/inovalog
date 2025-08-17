import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/database';

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const customerId = parseInt(params.id);

    console.log('=== API: Buscar Créditos do Cliente ===');
    console.log('Customer ID:', customerId);

    // Buscar créditos do cliente
    const credits = await query(
      `SELECT 
        id,
        customer_id,
        valor,
        descricao,
        data_credito,
        usado_em_pagamento_id
       FROM customer_credits 
       WHERE customer_id = ?
       ORDER BY data_credito DESC`,
      [customerId]
    ) as any[];

    console.log('Créditos encontrados:', credits);

    // Calcular total de créditos
    const totalCredits = credits.reduce((sum, credit) => sum + Number(credit.valor), 0);

    return NextResponse.json({
      success: true,
      data: {
        credits,
        totalCredits,
        customerId
      }
    });

  } catch (error) {
    console.error('Erro ao buscar créditos:', error);
    return NextResponse.json({
      success: false,
      error: 'Erro interno do servidor ao buscar créditos.'
    });
  }
}

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const customerId = parseInt(params.id)
    if (!customerId) {
      return NextResponse.json({ success: false, error: "ID do cliente inválido" }, { status: 400 })
    }
    const data = await request.json()
    const { valor, descricao } = data
    if (!valor || isNaN(Number(valor))) {
      return NextResponse.json({ success: false, error: "Valor do crédito é obrigatório" }, { status: 400 })
    }
    // Inserir crédito
    await query(
      `INSERT INTO customer_credits (customer_id, valor, descricao)
       VALUES (?, ?, ?)`,
      [
        customerId,
        valor,
        descricao || null,
      ]
    )
    return NextResponse.json({ success: true, message: "Crédito registrado com sucesso" })
  } catch (error) {
    return NextResponse.json({ success: false, error: "Erro ao registrar crédito", details: error instanceof Error ? error.message : error }, { status: 500 })
  }
} 