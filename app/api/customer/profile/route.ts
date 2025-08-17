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

    // Verificar se é um cliente
    if (session.user_type !== "cliente") {
      return NextResponse.json({ 
        success: false, 
        error: "Acesso negado - apenas clientes" 
      }, { status: 403 })
    }

    // Buscar dados do cliente no banco
    const customerQuery = `
      SELECT 
        id, 
        nome, 
        email, 
        telefone, 
        endereco, 
        cidade, 
        estado, 
        pais, 
        cep, 
        website,
        nome_contato,
        cargo_contato,
        telefone_contato,
        email_contato,
        tipo,
        documento,
        limite_credito,
        moeda_preferida,
        observacoes,
        created_at,
        foto_url
      FROM customers 
      WHERE id = ?
    `
    const customerResult = await query(customerQuery, [session.user_id]) as any[]

    if (customerResult.length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: "Cliente não encontrado" 
      }, { status: 404 })
    }

    const customer = customerResult[0]

    return NextResponse.json({ 
      success: true, 
      authenticated: true,
      customer: {
        id: customer.id,
        name: customer.nome,
        companyName: customer.nome, // Nome da empresa (mesmo campo nome)
        email: customer.email,
        phone: customer.telefone,
        address: customer.endereco,
        city: customer.cidade,
        state: customer.estado,
        country: customer.pais,
        zipCode: customer.cep,
        website: customer.website,
        contactName: customer.nome_contato,
        contactPosition: customer.cargo_contato,
        contactPhone: customer.telefone_contato,
        contactEmail: customer.email_contato,
        type: customer.tipo,
        document: customer.documento,
        creditLimit: customer.limite_credito,
        preferredCurrency: customer.moeda_preferida,
        observations: customer.observacoes,
        createdAt: customer.created_at,
        photoUrl: customer.foto_url
      }
    })
  } catch (err: any) {
    console.error("Erro ao buscar perfil do cliente:", err)
    return NextResponse.json({ 
      success: false, 
      error: err.message 
    }, { status: 500 })
  }
}
