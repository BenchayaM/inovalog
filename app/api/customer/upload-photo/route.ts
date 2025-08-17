import { NextRequest, NextResponse } from "next/server"
import { validateSession } from "@/lib/auth-utils"
import { query } from "@/lib/database"
import fs from "fs"
import path from "path"

// Função para extrair session token dos cookies
function getSessionToken(request: Request): string | null {
  const cookies = request.headers.get("cookie") || ""
  const sessionTokenMatch = cookies.match(/session-token=([^;]+)/)
  return sessionTokenMatch?.[1] || null
}

export async function POST(request: NextRequest) {
  try {
    const sessionToken = getSessionToken(request)
    
    if (!sessionToken) {
      return NextResponse.json({ 
        success: false, 
        error: "Token de sessão não fornecido" 
      }, { status: 401 })
    }

    const session = await validateSession(sessionToken)
    
    if (!session) {
      return NextResponse.json({ 
        success: false, 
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

    const formData = await request.formData()
    const file = formData.get("file") as File

    if (!file) {
      return NextResponse.json({ 
        success: false, 
        error: "Nenhum arquivo enviado" 
      }, { status: 400 })
    }

    // Validar tipo de arquivo
    const allowedTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif"]
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json({ 
        success: false, 
        error: "Tipo de arquivo não permitido. Use apenas JPG, PNG ou GIF" 
      }, { status: 400 })
    }

    // Validar tamanho (máximo 5MB)
    const maxSize = 5 * 1024 * 1024 // 5MB
    if (file.size > maxSize) {
      return NextResponse.json({ 
        success: false, 
        error: "Arquivo muito grande. Tamanho máximo: 5MB" 
      }, { status: 400 })
    }

    // Criar diretório se não existir
    const uploadDir = path.join(process.cwd(), "public", "uploads", "customers")
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true })
    }

    // Gerar nome único para o arquivo
    const timestamp = Date.now()
    const fileExtension = file.name.split(".").pop()
    const fileName = `customer_${session.user_id}_${timestamp}.${fileExtension}`
    const filePath = path.join(uploadDir, fileName)

    // Converter File para Buffer e salvar
    const bytes = await file.arrayBuffer()
    const buffer = Buffer.from(bytes)
    fs.writeFileSync(filePath, buffer)

    // URL relativa para o frontend
    const photoUrl = `/uploads/customers/${fileName}`

    // Atualizar banco de dados
    await query(
      "UPDATE customers SET foto_url = ? WHERE id = ?",
      [photoUrl, session.user_id]
    )

    return NextResponse.json({ 
      success: true, 
      message: "Foto atualizada com sucesso",
      photoUrl: photoUrl
    })

  } catch (err: any) {
    console.error("Erro ao fazer upload da foto:", err)
    return NextResponse.json({ 
      success: false, 
      error: err.message 
    }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const sessionToken = getSessionToken(request)
    
    if (!sessionToken) {
      return NextResponse.json({ 
        success: false, 
        error: "Token de sessão não fornecido" 
      }, { status: 401 })
    }

    const session = await validateSession(sessionToken)
    
    if (!session) {
      return NextResponse.json({ 
        success: false, 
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

    // Buscar foto atual do cliente
    const customerResult = await query(
      "SELECT foto_url FROM customers WHERE id = ?",
      [session.user_id]
    ) as any[]

    if (customerResult.length > 0 && customerResult[0].foto_url) {
      const currentPhotoPath = path.join(process.cwd(), "public", customerResult[0].foto_url)
      
      // Remover arquivo se existir
      if (fs.existsSync(currentPhotoPath)) {
        fs.unlinkSync(currentPhotoPath)
      }
    }

    // Remover referência do banco
    await query(
      "UPDATE customers SET foto_url = NULL WHERE id = ?",
      [session.user_id]
    )

    return NextResponse.json({ 
      success: true, 
      message: "Foto removida com sucesso"
    })

  } catch (err: any) {
    console.error("Erro ao remover foto:", err)
    return NextResponse.json({ 
      success: false, 
      error: err.message 
    }, { status: 500 })
  }
}
