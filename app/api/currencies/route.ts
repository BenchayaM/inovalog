import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function GET() {
  try {
    const currencies = await executeQuery(`
      SELECT * FROM currencies 
      ORDER BY ativo DESC, nome ASC
    `)

    return NextResponse.json({
      success: true,
      data: currencies,
    })
  } catch (error) {
    console.error("Erro ao buscar moedas:", error)
    return NextResponse.json(
      { success: false, error: "Erro ao buscar moedas" },
      { status: 500 },
    )
  }
}

export async function POST(request: Request) {
  try {
    const { codigo, nome, simbolo, taxa_cambio_usd, pais_origem } =
      await request.json()

    if (!codigo || !nome || !simbolo || !taxa_cambio_usd) {
      return NextResponse.json(
        { error: "Código, nome, símbolo e taxa de câmbio são obrigatórios" },
        { status: 400 },
      )
    }

    const result: any = await executeQuery(
      `INSERT INTO currencies (codigo, nome, simbolo, taxa_cambio_usd, pais_origem, ativo) 
       VALUES (?, ?, ?, ?, ?, 1)`,
      [codigo, nome, simbolo, taxa_cambio_usd, pais_origem || ""],
    )

    return NextResponse.json({
      success: true,
      id: result.insertId,
      message: "Moeda criada com sucesso!",
    })
  } catch (error) {
    console.error("Erro ao criar moeda:", error)
    return NextResponse.json({ error: "Erro ao criar moeda" }, { status: 500 })
  }
} 