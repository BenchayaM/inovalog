import { NextRequest, NextResponse } from "next/server"
import { validateSession } from "@/lib/auth-utils"
import { query } from "@/lib/database"

// Função para extrair session token dos cookies
function getSessionToken(request: Request): string | null {
  const cookies = request.headers.get("cookie") || ""
  const sessionTokenMatch = cookies.match(/session-token=([^;]+)/)
  return sessionTokenMatch?.[1] || null
}

export async function GET(request: NextRequest) {
  try {
    const sessionToken = getSessionToken(request)
    
    if (!sessionToken) {
      return NextResponse.json({ 
        success: false, 
        authenticated: false,
        error: "Token de sessão não fornecido" 
      }, { status: 401 })
    }

    const session = await validateSession(sessionToken)
    
    if (!session) {
      return NextResponse.json({ 
        success: false, 
        authenticated: false,
        error: "Sessão inválida ou expirada" 
      }, { status: 401 })
    }

    // Buscar dados do usuário no banco
    const userQuery = "SELECT id, nome, email, foto_url, tipo, ativo, created_at FROM users WHERE id = ?"
    const userResult = await query(userQuery, [session.user_id]) as any[]

    if (userResult.length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: "Usuário não encontrado" 
      }, { status: 404 })
    }

    const user = userResult[0]

    return NextResponse.json({ 
      success: true, 
      authenticated: true,
      user: {
        id: user.id,
        name: user.nome,
        email: user.email,
        photoUrl: user.foto_url,
        type: user.tipo,
        active: user.ativo,
        createdAt: user.created_at
      }
    })
  } catch (err: any) {
    console.error("Erro ao buscar perfil do usuário:", err)
    return NextResponse.json({ 
      success: false, 
      error: err.message 
    }, { status: 500 })
  }
}
