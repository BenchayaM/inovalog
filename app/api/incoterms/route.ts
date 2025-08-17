import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function GET() {
  try {
    const incoterms = await executeQuery(`
      SELECT * FROM incoterms 
      ORDER BY codigo
    `)

    return NextResponse.json({
      success: true,
      data: incoterms,
    })
  } catch (error) {
    console.error("Erro ao buscar incoterms:", error)
    return NextResponse.json({ error: "Erro ao buscar incoterms" }, { status: 500 })
  }
}

export async function PUT(request: Request) {
  try {
    const { id, ativo } = await request.json()
    
    const result = await executeQuery(`
      UPDATE incoterms 
      SET ativo = ? 
      WHERE id = ?
    `, [ativo ? 1 : 0, id])

    return NextResponse.json({
      success: true,
      message: "Status atualizado com sucesso"
    })
  } catch (error) {
    console.error("Erro ao atualizar status do incoterm:", error)
    return NextResponse.json({ error: "Erro ao atualizar status" }, { status: 500 })
  }
}
