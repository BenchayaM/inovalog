import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"
import bcrypt from "bcryptjs"

export async function POST(request: Request) {
  try {
    const body = await request.json()
    console.log("Dados recebidos para atualização de senha:", body)

    const { login, email, senha } = body

    if ((!login && !email) || !senha) {
      return NextResponse.json(
        {
          error: "Login/email e senha são obrigatórios",
        },
        { status: 400 },
      )
    }

    // Hash da senha
    const senha_hash = await bcrypt.hash(senha, 10)

    let result
    if (login) {
      // Busca por login
      result = await executeQuery(`UPDATE customers SET senha_hash = ? WHERE login = ? AND ativo = 1`, [
        senha_hash,
        login,
      ])
    } else {
      // Busca por email
      result = await executeQuery(`UPDATE customers SET senha_hash = ? WHERE email = ? AND ativo = 1`, [
        senha_hash,
        email,
      ])
    }

    const affectedRows = (result as any).affectedRows || 0

    if (affectedRows === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Cliente não encontrado ou inativo",
        },
        { status: 404 },
      )
    }

    return NextResponse.json({
      success: true,
      message: "Senha atualizada com sucesso!",
      affectedRows,
    })
  } catch (error) {
    console.error("Erro ao atualizar senha:", error)
    return NextResponse.json(
      {
        error: "Erro ao atualizar senha: " + error.message,
      },
      { status: 500 },
    )
  }
}
