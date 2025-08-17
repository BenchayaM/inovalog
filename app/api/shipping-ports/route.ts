import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function GET() {
  try {
    const ports = await executeQuery(`
      SELECT * FROM shipping_ports 
      ORDER BY ativo DESC, nome ASC
    `)

    return NextResponse.json({
      success: true,
      data: ports,
    })
  } catch (error) {
    console.error("Erro ao buscar portos:", error)
    return NextResponse.json({ error: "Erro ao buscar portos" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { codigo, nome, cidade, pais, tipo } = body

    // Validações básicas
    if (!codigo || !nome || !pais) {
      return NextResponse.json(
        { error: "Código, nome e país são obrigatórios" },
        { status: 400 }
      )
    }

    // Verificar se o código já existe
    const existingPort = await executeQuery(
      "SELECT id FROM shipping_ports WHERE codigo = ?",
      [codigo]
    ) as any[]

    if (existingPort.length > 0) {
      return NextResponse.json(
        { error: "Código do porto já existe" },
        { status: 400 }
      )
    }

    // Inserir novo porto
    const result = await executeQuery(
      `INSERT INTO shipping_ports (codigo, nome, cidade, pais, tipo, ativo) 
       VALUES (?, ?, ?, ?, ?, 1)`,
      [codigo, nome, cidade || "", pais, tipo || "Marítimo"]
    ) as any

    return NextResponse.json({
      success: true,
      message: "Porto criado com sucesso",
      id: result.insertId,
    })
  } catch (error) {
    console.error("Erro ao criar porto:", error)
    return NextResponse.json(
      { error: "Erro ao criar porto" },
      { status: 500 }
    )
  }
}
