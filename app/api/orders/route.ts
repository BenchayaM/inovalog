import { type NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/database"
import { validateSession } from "@/lib/auth-utils"

// Função para extrair session token
function getSessionToken(request: Request): string | null {
  const cookies = request.headers.get("cookie") || ""
  const sessionTokenMatch = cookies.match(/session-token=([^;]+)/)
  return sessionTokenMatch?.[1] || null
}

export async function POST(request: NextRequest) {
  try {
    console.log("=== API: Criar novo pedido ===")

    // 1. Verificar autenticação
    const sessionToken = getSessionToken(request)
    if (!sessionToken) {
      console.log("Erro: Token não encontrado")
      return NextResponse.json({ error: "Não autorizado" }, { status: 401 })
    }

    const session = await validateSession(sessionToken)
    if (!session) {
      console.log("Erro: Sessão inválida")
      return NextResponse.json({ error: "Sessão inválida" }, { status: 401 })
    }

    console.log("Usuário autenticado:", {
      id: session.user_id,
      type: session.user_type,
    })

    // 2. Obter dados do corpo da requisição
    const body = await request.json()
    console.log("Dados recebidos:", body)

    let { customer_id, items, observacoes, generalNotes, total, operationType } = body
    if (!customer_id) {
      customer_id = session.user_id;
    }
    if (!observacoes && generalNotes) {
      observacoes = generalNotes;
    }

    // 3. Validar dados
    if (!customer_id || !items || !Array.isArray(items) || items.length === 0) {
      console.log("Erro: Dados incompletos")
      return NextResponse.json({ error: "Dados incompletos" }, { status: 400 })
    }

    // 4. Gerar número do pedido
    const currentYear = new Date().getFullYear()
    const countResult = await query("SELECT COUNT(*) as count FROM orders WHERE YEAR(data_pedido) = ?", [currentYear])
    const orderCount = (countResult as any)[0].count + 1
    const numero = `PED-${currentYear}-${orderCount.toString().padStart(4, "0")}`

    console.log("Número do pedido:", numero)

    // 5. Calcular valor total (congelando regras no momento da criação)
    // Buscar regras ativas do cliente (snapshot de agora)
    const rules = await query(
      `SELECT categoria, tipo, percentual, created_at 
       FROM customer_discount_rules 
       WHERE customer_id = ? AND ativo = 1`,
      [customer_id]
    )

    const calculatePersonalizedPrice = (basePrice: number, categoryName: string) => {
      let totalPercentage = 0
      for (const rule of rules as any[]) {
        if (rule.categoria === categoryName || rule.categoria === 'Todos os Produtos') {
          if (rule.tipo === 'desconto') totalPercentage -= Number(rule.percentual || 0)
          else totalPercentage += Number(rule.percentual || 0)
        }
      }
      const finalPrice = basePrice * (1 + totalPercentage / 100)
      return Math.max(0, Number.isFinite(finalPrice) ? finalPrice : 0)
    }

    let valorTotal = 0
    for (const item of items) {
      const qty = item.quantity || item.quantidade || 0
      // Se veio um preco_unitario explícito do front, usar e congelar; senão, calcular a partir do produto + regras
      let preco_unitario_final = item.preco_unitario
      if (preco_unitario_final === undefined) {
        const prod = await query('SELECT preco_base, ncm, categoria_id FROM products WHERE id = ?', [item.product_id])
        const base = prod && (prod as any[])[0] ? Number((prod as any[])[0].preco_base) : 0
        const categoriaId = (prod as any[])[0]?.categoria_id
        let categoriaNome = 'Sem Categoria'
        if (categoriaId) {
          const cat = await query('SELECT nome FROM product_categories WHERE id = ?', [categoriaId])
          categoriaNome = (cat as any[])[0]?.nome || 'Sem Categoria'
        }
        preco_unitario_final = calculatePersonalizedPrice(base, categoriaNome)
      }
      valorTotal += qty * Number(preco_unitario_final || 0)
    }

    console.log("Valor total:", valorTotal)

    // 6. Inserir pedido
    const insertQuery = `
      INSERT INTO orders (
        numero, customer_id, data_pedido, status_pedido, valor_total, moeda, 
        observacoes, status_proforma, status_finalizado
      ) VALUES (?, ?, NOW(), 'aguardando_analise', ?, 'USD', ?, 'pendente', 'nao_finalizado')
    `

    const insertParams = [numero, customer_id, valorTotal, observacoes || ""]

    console.log("Query de inserção:", insertQuery)
    console.log("Parâmetros:", insertParams)

    const orderResult = await query(insertQuery, insertParams)
    const orderId = (orderResult as any).insertId

    console.log("Pedido criado com ID:", orderId)

    // 7. Inserir itens do pedido (usando a estrutura correta da tabela)
    for (let idx = 0; idx < items.length; idx++) {
      const item = items[idx];
      // Congelar preço unitário aplicando regras do cliente no momento da criação (se não veio do front)
      let preco_unitario = item.preco_unitario;
      let ncm_produto: any = null;
      if (preco_unitario === undefined) {
        const prod = await query('SELECT preco_base, ncm, categoria_id FROM products WHERE id = ?', [item.product_id]);
        const base = prod && (prod as any[])[0] ? Number((prod as any[])[0].preco_base) : 0;
        ncm_produto = prod && (prod as any[])[0] ? (prod as any[])[0].ncm : null;
        const categoriaId = (prod as any[])[0]?.categoria_id;
        let categoriaNome = 'Sem Categoria';
        if (categoriaId) {
          const cat = await query('SELECT nome FROM product_categories WHERE id = ?', [categoriaId]);
          categoriaNome = (cat as any[])[0]?.nome || 'Sem Categoria';
        }
        preco_unitario = calculatePersonalizedPrice(base, categoriaNome);
      } else {
        const prod = await query('SELECT ncm FROM products WHERE id = ?', [item.product_id]);
        ncm_produto = prod && (prod as any[])[0] ? (prod as any[])[0].ncm : null;
      }
      const itemInsertQuery = `
        INSERT INTO order_items (
          order_id, product_id, descricao, quantidade, unidade, 
          preco_unitario, valor_total, ncm, observacoes, ordem
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `;
      const itemInsertParams = [
        orderId,
        item.product_id || null,
        item.descricao || `Produto ${item.product_id || "Sem ID"}`,
        item.quantity || item.quantidade,
        item.unidade || "UN",
        preco_unitario,
        (item.quantity || item.quantidade) * preco_unitario, // valor_total
        ncm_produto,
        item.notes || item.observacoes || "",
        idx,
      ];
      console.log("Query de inserção de item:", itemInsertQuery);
      console.log("Parâmetros:", itemInsertParams);
      await query(itemInsertQuery, itemInsertParams);
    }

    console.log("Itens inseridos com sucesso")

    // 8. Buscar nome do cliente para a notificação
    const customerQuery = "SELECT nome FROM customers WHERE id = ?";
    const customerResult = await query(customerQuery, [customer_id]) as any[];
    const customerName = customerResult[0]?.nome || `Cliente ${customer_id}`;

    // 9. Criar notificação para o admin
    try {
      await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/api/notifications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: 1, // ID do admin, ajuste conforme necessário
          type: "pedido",
          message_key: "new_order_notification",
          message_params: { customer_name: customerName, numero },
          related_id: orderId
        })
      });
    } catch (e) {
      console.error("Erro ao criar notificação de novo pedido:", e);
    }

    return NextResponse.json({
      success: true,
      message: "Pedido criado com sucesso",
      referenceNumber: numero,
      data: {
        order_id: orderId,
        numero,
        customer_id,
        valor_total: valorTotal,
      },
      refreshNotifications: true, // Flag para indicar que deve buscar notificações
    })
  } catch (error) {
    console.error("Erro ao criar pedido:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Falha ao criar pedido",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 },
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    console.log("=== API: Buscar pedidos ===")

    // 1. Verificar autenticação (opcional para admin)
    const sessionToken = getSessionToken(request)
    let session = null
    
    if (sessionToken) {
      session = await validateSession(sessionToken)
    }

    // 2. Obter parâmetros de busca
    const { searchParams } = new URL(request.url)
    const page = Number.parseInt(searchParams.get("page") || "1")
    const limit = Number.parseInt(searchParams.get("limit") || "10")
    const status = searchParams.get("status")
    const search = searchParams.get("search")
    const dateFilter = searchParams.get("dateFilter")
    const selectedDate = searchParams.get("selectedDate")
    const exporter = searchParams.get("exporter")

    // 3. Construir query base
    let whereClause = "WHERE 1=1"
    const params: any[] = []

    // Filtrar por cliente apenas se for cliente autenticado
    if (session && (session as any).user_type === "cliente") {
      whereClause += " AND o.customer_id = ?"
      params.push((session as any).user_id)
    }

    // Filtro por status
    if (status && status !== "all") {
      whereClause += " AND o.status_pedido = ?"
      params.push(status)
    }

    // Filtro por busca
    if (search) {
      whereClause += " AND (o.numero LIKE ? OR c.nome LIKE ?)"
      params.push(`%${search}%`, `%${search}%`)
    }

    // 4. Buscar pedidos com contagem de itens
    const ordersQuery = `
      SELECT 
        o.*,
        c.nome as customer_nome,
        COUNT(oi.id) as total_items,
        CASE 
          WHEN o.status_proforma = 'pendente' THEN 1 
          ELSE 0 
        END as can_edit
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      LEFT JOIN order_items oi ON o.id = oi.order_id
      ${whereClause}
      GROUP BY o.id
      ORDER BY o.created_at DESC
      LIMIT ? OFFSET ?
    `

    const offset = (page - 1) * limit
    params.push(limit, offset)

    const orders = await query(ordersQuery, params)
    
    // Debug: Log dos valores de status encontrados
    console.log("=== DEBUG: Valores de status encontrados ===")
    const statusValues = (orders as any[]).map(order => order.status_pedido)
    console.log("Status values:", [...new Set(statusValues)])

    // 5. Calcular valores com acréscimos do cliente para cada pedido
    const ordersWithPersonalizedValues = await Promise.all((orders as any[]).map(async (order) => {
      // Verificar se o pedido pode ter acréscimos aplicados
      const statusPermiteAcrescimos = [
        'aguardando_analise',
        'aguardando_proforma',
        'pendente',
        'proforma_disponivel'
      ].includes(order.status_pedido);

      // Se não permite acréscimos, retornar valor congelado (proforma ou itens+serviços gravados)
      if (!statusPermiteAcrescimos) {
        // Priorizar total da proforma (itens + serviços)
        const proforma = await query(`SELECT id FROM proforma_invoices WHERE order_id = ? ORDER BY data_emissao DESC LIMIT 1`, [order.id]) as any[]
        if (proforma && proforma.length > 0) {
          const pId = proforma[0].id
          const pi = await query(`SELECT COALESCE(SUM(valor_total),0) AS total_itens FROM proforma_items WHERE proforma_id = ?`, [pId]) as any[]
          const ps = await query(`SELECT COALESCE(SUM(valor_total),0) AS total_servicos FROM proforma_services WHERE proforma_id = ?`, [pId]) as any[]
          const total = Number(pi[0]?.total_itens || 0) + Number(ps[0]?.total_servicos || 0)
          return { ...order, valor_total_calculado: total }
        }
        // Fallback: somar itens + serviços do pedido (sem regras, sem olhar tabela de produtos)
        const items = await query(`SELECT COALESCE(SUM(valor_total),0) AS total_itens FROM order_items WHERE order_id = ?`, [order.id]) as any[]
        const services = await query(`SELECT COALESCE(SUM(valor*quantidade),0) AS total_servicos FROM order_services WHERE order_id = ?`, [order.id]) as any[]
        const total = Number(items[0]?.total_itens || 0) + Number(services[0]?.total_servicos || 0)
        return { ...order, valor_total_calculado: total }
      }

      // Sem aplicar regras: sempre usar valores gravados de itens + serviços
      const items = await query(
        `SELECT COALESCE(SUM(valor_total),0) AS total_itens FROM order_items WHERE order_id = ?`,
        [order.id]
      ) as any[]
      const services = await query(
        `SELECT COALESCE(SUM(valor*quantidade),0) AS total_servicos FROM order_services WHERE order_id = ?`,
        [order.id]
      ) as any[]
      const valorTotal = Number(items[0]?.total_itens || 0) + Number(services[0]?.total_servicos || 0)
      return { ...order, valor_total_calculado: valorTotal }
    }));

    // 6. Contar total para paginação
    const countQuery = `
      SELECT COUNT(DISTINCT o.id) as total
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      ${whereClause}
    `

    const countParams = params.slice(0, -2) // Remove limit e offset
    const countResult = await query(countQuery, countParams)
    const total = (countResult as any)[0].total
    const totalPages = Math.ceil(total / limit)

    return NextResponse.json({
      success: true,
      data: ordersWithPersonalizedValues,
      pagination: {
        currentPage: page,
        totalPages,
        totalItems: total,
        itemsPerPage: limit,
      },
    })
  } catch (error) {
    console.error("Erro ao buscar pedidos:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Falha ao buscar pedidos",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 },
    )
  }
}
