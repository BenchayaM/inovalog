import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/database';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customerId, valor, observacao, dataCredito } = body;

    console.log('=== API: Adicionar Crédito ===');
    console.log('Body completo:', body);
    console.log('Dados recebidos:', { customerId, valor, observacao, dataCredito });
    console.log('Tipo do valor:', typeof valor);
    console.log('Valor é zero?', valor === 0);
    console.log('Valor é negativo?', valor < 0);

    // Validações
    if (!customerId || valor === undefined || valor === null) {
      return NextResponse.json({
        success: false,
        error: 'Dados inválidos. Cliente e valor são obrigatórios.'
      });
    }

    // Para adicionar crédito, valor deve ser positivo
    // Para usar crédito, valor pode ser negativo
    if (valor === 0) {
      return NextResponse.json({
        success: false,
        error: 'Valor deve ser diferente de zero.'
      });
    }

    // Verificar se o cliente existe
    const customerCheck = await query(
      'SELECT id, nome FROM customers WHERE id = ?',
      [customerId]
    ) as any[];

    if (!customerCheck || customerCheck.length === 0) {
      return NextResponse.json({
        success: false,
        error: 'Cliente não encontrado.'
      });
    }

    const customer = customerCheck[0];
    console.log('Cliente encontrado:', customer);

    // Inserir crédito na tabela customer_credits
    const insertResult = await query(
      `INSERT INTO customer_credits 
       (customer_id, valor, descricao, data_credito) 
       VALUES (?, ?, ?, ?)`,
      [customerId, valor, observacao || 'Adição de crédito', dataCredito || new Date().toISOString().split('T')[0]]
    ) as any;

    console.log('Crédito inserido com sucesso:', insertResult);

    const isCreditUsage = valor < 0;
    const message = isCreditUsage 
      ? `Crédito de R$ ${Math.abs(valor).toFixed(2)} usado com sucesso para ${customer.nome}`
      : `Crédito de R$ ${valor.toFixed(2)} adicionado com sucesso para ${customer.nome}`;

    return NextResponse.json({
      success: true,
      message,
      data: {
        creditId: insertResult.insertId,
        customerId,
        valor,
        observacao,
        dataCredito
      }
    });

  } catch (error) {
    console.error('Erro ao adicionar crédito:', error);
    return NextResponse.json({
      success: false,
      error: 'Erro interno do servidor ao adicionar crédito.'
    });
  }
} 