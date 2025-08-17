import { NextRequest, NextResponse } from 'next/server';
import { query } from '@/lib/database';

// POST: criar dúvida (admin ou cliente)
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; itemId: string }> }
) {
  try {
    const { id, itemId } = await params;
    const body = await request.json();
    const { question, sender_type = 'cliente' } = body;

    if (!question) {
      return NextResponse.json(
        { success: false, error: 'Pergunta é obrigatória' },
        { status: 400 }
      );
    }

    const result = await query(`
      INSERT INTO order_item_questions (
        order_id, 
        item_id, 
        question, 
        sender_type, 
        status, 
        created_at
      ) VALUES (?, ?, ?, ?, 'pendente', NOW())
    `, [id, itemId, question, sender_type]);

    // Notificação para o admin
    try {
      await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/api/notifications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: 1, // ID do admin
          type: "duvida",
          message: `Nova dúvida do cliente no pedido ${id}, item ${itemId}`,
          related_id: id
        })
      });
    } catch (e) {
      console.error("Erro ao criar notificação de dúvida:", e);
    }

    return NextResponse.json({
      success: true,
      data: { message: 'Dúvida criada com sucesso' }
    });
  } catch (error) {
    console.error('Erro ao criar dúvida:', error);
    return NextResponse.json(
      { success: false, error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}

// PUT: responder dúvida (cliente ou admin)
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; itemId: string }> }
) {
  try {
    const { id, itemId } = await params;
    const body = await request.json();
    const { question_id, answer } = body;

    if (!question_id || !answer) {
      return NextResponse.json(
        { success: false, error: 'ID da pergunta e resposta são obrigatórios' },
        { status: 400 }
      );
    }

    await query(`
      UPDATE order_item_questions 
      SET answer = ?, status = 'respondida', updated_at = NOW()
      WHERE id = ? AND order_id = ? AND item_id = ?
    `, [answer, question_id, id, itemId]);

    return NextResponse.json({
      success: true,
      data: { message: 'Resposta enviada com sucesso' }
    });
  } catch (error) {
    console.error('Erro ao responder dúvida:', error);
    return NextResponse.json(
      { success: false, error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
}

// GET: listar dúvidas/respostas
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; itemId: string }> }
) {
  try {
    const { id, itemId } = await params;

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
        q.updated_at
      FROM order_item_questions q
      WHERE q.order_id = ? AND q.item_id = ?
      ORDER BY q.created_at ASC
    `, [id, itemId]);

    return NextResponse.json({
      success: true,
      data: questions
    });
  } catch (error) {
    console.error('Erro ao buscar dúvidas:', error);
    return NextResponse.json(
      { success: false, error: 'Erro interno do servidor' },
      { status: 500 }
    );
  }
} 