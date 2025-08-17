import { NextResponse } from 'next/server';
import { query } from '@/lib/database';

export async function GET() {
  try {
    const result = await query(
      'SELECT MAX(CAST(codigo AS UNSIGNED)) + 1 as nextCode FROM products'
    );
    
    // Assumindo que 'result' é um array de objetos.
    const rows = result as Array<{ nextCode: number | null }>;
    let nextCode = rows[0]?.nextCode;

    // Se a tabela estiver vazia, nextCode será null. Define um código inicial.
    if (!nextCode) {
      nextCode = 10001; // Ou qualquer outro número inicial que faça sentido para o negócio.
    }

    return NextResponse.json({ success: true, nextCode: String(nextCode) });
  } catch (error: any) {
    console.error('Erro ao gerar o próximo código do produto:', error);
    return NextResponse.json(
      { success: false, message: 'Erro ao gerar o próximo código do produto.', error: error.message },
      { status: 500 }
    );
  }
} 