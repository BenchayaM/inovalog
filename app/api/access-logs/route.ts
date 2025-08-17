import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const limit = Number.parseInt(searchParams.get("limit") || "50")
    const offset = Number.parseInt(searchParams.get("offset") || "0")
    const status = searchParams.get("status")
    const userType = searchParams.get("userType")
    const email = searchParams.get("email")

    let whereClause = "1=1"
    const params: any[] = []

    if (status) {
      whereClause += " AND status = ?"
      params.push(status)
    }

    if (userType) {
      whereClause += " AND user_type = ?"
      params.push(userType)
    }

    if (email) {
      whereClause += " AND email LIKE ?"
      params.push(`%${email}%`)
    }

    const logs = await executeQuery(
      `SELECT * FROM access_logs 
       WHERE ${whereClause}
       ORDER BY created_at DESC 
       LIMIT ? OFFSET ?`,
      [...params, limit, offset],
    )

    const totalCount = await executeQuery(`SELECT COUNT(*) as total FROM access_logs WHERE ${whereClause}`, params)

    return NextResponse.json({
      success: true,
      data: logs,
      total: (totalCount as any[])[0].total,
      limit,
      offset,
    })
  } catch (error) {
    console.error("Erro ao buscar logs de acesso:", error)
    return NextResponse.json({ error: "Erro ao buscar logs" }, { status: 500 })
  }
}
