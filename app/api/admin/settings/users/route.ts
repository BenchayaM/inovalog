import { NextRequest, NextResponse } from 'next/server';
import { executeQuery } from '@/lib/database';
import bcrypt from 'bcryptjs';

export async function GET() {
  try {
    // Buscar todos os usuários do sistema
    const users = await executeQuery(
      `SELECT id, nome, email, tipo, ativo, ultimo_acesso, created_at, updated_at 
       FROM users 
       ORDER BY nome`
    ) as any[];

    // Mapear tipos de usuário para o frontend
    const mappedUsers = users.map(user => ({
      id: user.id,
      name: user.nome,
      email: user.email,
      userType: user.tipo === 'super_admin' ? 'admin' : user.tipo,
      active: user.ativo === 1,
      lastAccess: user.ultimo_acesso ? new Date(user.ultimo_acesso).toLocaleString('pt-BR') : '-',
      createdAt: new Date(user.created_at).toLocaleDateString('pt-BR'),
      updatedAt: new Date(user.updated_at).toLocaleDateString('pt-BR')
    }));

    return NextResponse.json({
      success: true,
      data: mappedUsers
    });

  } catch (error) {
    console.error('Erro ao buscar usuários:', error);
    return NextResponse.json({
      success: false,
      error: 'Erro interno do servidor'
    }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, userType, password, active } = body;

    // Validar dados obrigatórios
    if (!name || !email || !password) {
      return NextResponse.json({
        success: false,
        error: 'Nome, email e senha são obrigatórios'
      }, { status: 400 });
    }

    // Verificar se email já existe
    const existingUser = await executeQuery(
      `SELECT id FROM users WHERE email = ?`,
      [email]
    ) as any[];

    if (existingUser.length > 0) {
      return NextResponse.json({
        success: false,
        error: 'Email já está em uso'
      }, { status: 400 });
    }

    // Criptografar senha
    const saltRounds = 10;
    const hashedPassword = await bcrypt.hash(password, saltRounds);

    // Mapear tipo de usuário para o banco
    const dbUserType = userType === 'admin' ? 'super_admin' : userType;

    // Inserir novo usuário
    const result = await executeQuery(
      `INSERT INTO users (nome, email, senha_hash, tipo, ativo, created_at, updated_at) 
       VALUES (?, ?, ?, ?, ?, NOW(), NOW())`,
      [name, email, hashedPassword, dbUserType, active ? 1 : 0]
    );

    return NextResponse.json({
      success: true,
      message: 'Usuário criado com sucesso',
      data: { id: (result as any).insertId }
    });

  } catch (error) {
    console.error('Erro ao criar usuário:', error);
    return NextResponse.json({
      success: false,
      error: 'Erro interno do servidor'
    }, { status: 500 });
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json();
    const { id, name, email, userType, password, active } = body;

    // Validar dados obrigatórios
    if (!id || !name || !email) {
      return NextResponse.json({
        success: false,
        error: 'ID, nome e email são obrigatórios'
      }, { status: 400 });
    }

    // Verificar se email já existe (exceto para o próprio usuário)
    const existingUser = await executeQuery(
      `SELECT id FROM users WHERE email = ? AND id != ?`,
      [email, id]
    ) as any[];

    if (existingUser.length > 0) {
      return NextResponse.json({
        success: false,
        error: 'Email já está em uso'
      }, { status: 400 });
    }

    // Mapear tipo de usuário para o banco
    const dbUserType = userType === 'admin' ? 'super_admin' : userType;

    // Preparar query de atualização
    let updateQuery = `UPDATE users SET 
                       nome = ?, 
                       email = ?, 
                       tipo = ?, 
                       ativo = ?, 
                       updated_at = NOW()`;
    let params = [name, email, dbUserType, active ? 1 : 0];

    // Se uma nova senha foi fornecida, atualizar também
    if (password && password.trim() !== '') {
      const saltRounds = 10;
      const hashedPassword = await bcrypt.hash(password, saltRounds);
      updateQuery += `, senha_hash = ?`;
      params.push(hashedPassword);
    }

    updateQuery += ` WHERE id = ?`;
    params.push(id);

    await executeQuery(updateQuery, params);

    return NextResponse.json({
      success: true,
      message: 'Usuário atualizado com sucesso'
    });

  } catch (error) {
    console.error('Erro ao atualizar usuário:', error);
    return NextResponse.json({
      success: false,
      error: 'Erro interno do servidor'
    }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (!id) {
      return NextResponse.json({
        success: false,
        error: 'ID do usuário é obrigatório'
      }, { status: 400 });
    }

    // Verificar se é o último administrador
    const adminCount = await executeQuery(
      `SELECT COUNT(*) as count FROM users WHERE tipo = 'super_admin' AND ativo = 1`
    ) as any[];

    const userToDelete = await executeQuery(
      `SELECT tipo FROM users WHERE id = ?`,
      [id]
    ) as any[];

    if (adminCount[0].count === 1 && userToDelete[0]?.tipo === 'super_admin') {
      return NextResponse.json({
        success: false,
        error: 'Não é possível excluir o último administrador'
      }, { status: 400 });
    }

    // Excluir usuário
    await executeQuery(
      `DELETE FROM users WHERE id = ?`,
      [id]
    );

    return NextResponse.json({
      success: true,
      message: 'Usuário excluído com sucesso'
    });

  } catch (error) {
    console.error('Erro ao excluir usuário:', error);
    return NextResponse.json({
      success: false,
      error: 'Erro interno do servidor'
    }, { status: 500 });
  }
} 