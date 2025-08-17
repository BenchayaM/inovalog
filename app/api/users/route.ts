import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"
import bcrypt from "bcryptjs"

export async function GET() {
  try {
    const users = await executeQuery(`
      SELECT id, nome, email, tipo, ativo, created_at 
      FROM users 
      WHERE ativo = 1 
      ORDER BY nome
    `)

    return NextResponse.json({
      success: true,
      data: users,
      count: users.length,
    })
  } catch (error) {
    console.error("Erro ao buscar usuários:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao buscar usuários",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { nome, email, senha_hash, tipo = "cliente", ativo = 1 } = body

    // Verificar se usuário já existe
    const existingUser = await executeQuery("SELECT id FROM users WHERE email = ?", [email])

    if (existingUser.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Usuário já existe com este email",
        },
        { status: 400 },
      )
    }

    // Hash da senha
    const hashedPassword = await bcrypt.hash(senha_hash, 10)

    // Inserir usuário
    const result = await executeQuery(
      `INSERT INTO users (nome, email, senha_hash, tipo, ativo, created_at) 
       VALUES (?, ?, ?, ?, ?, NOW())`,
      [nome, email, hashedPassword, tipo, ativo],
    )

    return NextResponse.json({
      success: true,
      message: "Usuário criado com sucesso",
      data: {
        id: result.insertId,
        nome,
        email,
        tipo,
        ativo,
      },
    })
  } catch (error) {
    console.error("Erro ao criar usuário:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao criar usuário",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 },
    )
  }
}
