import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/database';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;

    const questions = await query(`
      SELECT 
        q.id,
        q.order_id,
        q.item_id,
        q.question,
        q.answer,
        q.sender_type,
        q.status,
        q.created_at,
        q.updated_at,
        oi.descricao as item_name,
        oi.product_id as item_code
      FROM order_item_questions q
      LEFT JOIN order_items oi ON q.item_id = oi.id
      WHERE q.order_id = ?
      ORDER BY q.created_at ASC
    `, [id]);

    return NextResponse.json({
      success: true,
      data: questions
    });
  } catch (error) {
    console.error('Erro ao buscar dúvidas do pedido:', error);
    return NextResponse.json(
      { success: false, error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
} 