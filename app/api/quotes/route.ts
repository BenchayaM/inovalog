import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"
import { validateSession } from "@/lib/auth-utils"
import { writeFile, mkdir } from "fs/promises"
import { join } from "path"
import { existsSync } from "fs"
import fs from "fs"

// Função para extrair session token
function getSessionToken(request: Request): string | null {
  const cookies = request.headers.get("cookie") || ""
  const sessionTokenMatch = cookies.match(/session-token=([^;]+)/)
  return sessionTokenMatch?.[1] || null
}

export async function GET() {
  try {
    console.log("🔄 API: Buscando cotações...")
    
    const quotesResult = (await executeQuery(`
      SELECT 
        q.*,
        c.nome as cliente_nome,
        (
          SELECT COUNT(*)
          FROM quote_messages qm
          WHERE qm.quote_id = q.id 
          AND qm.sender_type = 'client'
          AND (q.last_read_at IS NULL OR qm.created_at > q.last_read_at)
        ) as unread_client_messages
      FROM quotes q
      LEFT JOIN customers c ON q.customer_id = c.id
      ORDER BY q.created_at DESC
      LIMIT 50
    `)) as any[]

    console.log("📊 Cotações encontradas:", quotesResult.length)

    if (quotesResult.length === 0) {
      console.log("📭 Nenhuma cotação encontrada")
      return NextResponse.json({
        success: true,
        data: [],
        count: 0,
      })
    }

    const quoteIds = quotesResult.map((q) => q.id)
    console.log("🆔 IDs das cotações:", quoteIds)
    
    let itemsResult: any[] = []
    if (quoteIds.length > 0) {
      // Usar placeholders separados para cada ID
      const placeholders = quoteIds.map(() => '?').join(',')
      itemsResult = (await executeQuery(
        `SELECT * FROM quote_items WHERE quote_id IN (${placeholders})`,
        quoteIds,
      )) as any[]
    }

    console.log("📦 Itens encontrados:", itemsResult.length)

    const quotesWithItems = quotesResult.map((quote) => ({
      ...quote,
      cliente_nome: quote.cliente_nome || 'Cliente',
      itens: itemsResult.filter((item: any) => item.quote_id === quote.id),
    }))

    console.log("✅ Retornando cotações com itens")
    return NextResponse.json({
      success: true,
      data: quotesWithItems,
      count: quotesWithItems.length,
    })
  } catch (error) {
    console.error("💥 Erro ao buscar cotações:", error)
    return NextResponse.json({ error: "Erro ao buscar cotações" }, { status: 500 })
  }
}

export async function POST(request: Request) {
  try {
    console.log("=== API: Criar nova cotação ===")

    // 1. Verificar autenticação
    const sessionToken = getSessionToken(request)
    if (!sessionToken) {
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 })
    }

    const session = await validateSession(sessionToken)
    if (!session) {
      return NextResponse.json({ error: "Sessão inválida" }, { status: 401 })
    }

    const customerId = (session as any).user_id
    console.log("Cliente autenticado:", customerId)

    // 2. Processar dados do formulário
    const formData = await request.formData()
    
    // 3. Gerar número único da cotação
    const year = new Date().getFullYear()
    const countResult = await executeQuery(
      "SELECT COUNT(*) as count FROM quotes WHERE YEAR(created_at) = ?",
      [year]
    ) as any[]
    
    const count = countResult[0].count + 1
    const quoteNumber = `COT-${year}-${count.toString().padStart(5, '0')}`
    
    console.log("Número da cotação gerado:", quoteNumber)

    // 4. Inserir cotação
    const tipo = formData.get("tipo") as string
    const tipoMapeado = tipo === "unified" ? "direct" : tipo // Mapear 'unified' para 'direct'
    const observacoes = formData.get("observacoes") as string || ""
    
    console.log("Dados para inserção:", {
      quoteNumber,
      customerId: session.user_id,
      tipoMapeado,
      observacoes,
      moeda: "USD",
      status: "pendente"
    })
    
    await executeQuery(
      `INSERT INTO quotes (
        numero, customer_id, tipo, observacoes, moeda, status, data_solicitacao, data_validade
      ) VALUES (?, ?, ?, ?, ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL 30 DAY))`,
      [
        quoteNumber,
        session.user_id,
        tipoMapeado,
        observacoes,
        "USD", // Moeda fixa
        "pendente"
      ]
    )

    // Buscar o ID da cotação criada
    const quoteIdResult = await executeQuery("SELECT LAST_INSERT_ID() as id") as any[]
    const quoteId = quoteIdResult[0]?.id
    
    if (!quoteId) {
      throw new Error("Erro ao obter ID da cotação criada")
    }
    
    console.log("Cotação criada com ID:", quoteId)

    // 5. Processar imagens se houver
    const images = formData.getAll("images") as File[]
    console.log("Imagens recebidas:", images.length)

    if (images.length > 0) {
      // Criar diretório se não existir
      const uploadDir = "public/uploads/quotes"
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true })
      }

      for (let i = 0; i < images.length; i++) {
        const image = images[i]
        if (image.size > 0) {
          const buffer = Buffer.from(await image.arrayBuffer())
          const fileName = `quote_${quoteId}_${Date.now()}_${i}.${image.name.split('.').pop()}`
          const filePath = `${uploadDir}/${fileName}`

          await fs.promises.writeFile(filePath, buffer)

          await executeQuery(
            `INSERT INTO quote_images (quote_id, file_name, file_path, ordem) 
             VALUES (?, ?, ?, ?)`,
            [quoteId, fileName, `/uploads/quotes/${fileName}`, i + 1]
          )
        }
      }
    }

    // 6. Adicionar descrição como item se for cotação unificada
    const descricao = formData.get("descricao") as string || ""
    if (descricao && tipoMapeado === "direct") {
      console.log("Adicionando item da cotação:", descricao)
      
      await executeQuery(
        `INSERT INTO quote_items (quote_id, descricao, quantidade, unidade, preco_unitario, valor_total, observacoes, ordem) 
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        [quoteId, descricao, 1, "UN", 0, 0, "", 1]
      )
    }

    // 7. Criar notificação para o admin
    try {
      await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/api/notifications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: 1, // ID do admin, ajuste conforme necessário
          type: "cotacao",
          message: `Nova cotação do cliente ID ${customerId} (${quoteNumber})`,
          related_id: quoteId
        })
      });
    } catch (e) {
      console.error("Erro ao criar notificação de nova cotação:", e);
    }

    return NextResponse.json({
      success: true,
      message: "Cotação criada com sucesso",
      quote: {
        id: quoteId,
        numero: quoteNumber,
        tipo: tipoMapeado,
        status: "pendente",
        descricao: descricao,
        observacoes: observacoes,
        data_solicitacao: new Date().toISOString()
      }
    })

  } catch (error) {
    console.error("Erro ao criar cotação:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao criar cotação",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 }
    )
  }
}
