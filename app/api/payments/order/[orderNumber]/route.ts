import { NextRequest, NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ orderNumber: string }> }
) {
  try {
    const { orderNumber } = await params
    
    if (!orderNumber) {
      return NextResponse.json({ 
        success: false, 
        error: "Número do pedido é obrigatório" 
      }, { status: 400 })
    }

    console.log('=== API CLIENTE: Buscar Pedido ===')
    console.log('Order Number:', orderNumber)

    // Buscar pedido pelo número
    const orderQuery = `
      SELECT 
        o.*,
        c.nome as cliente_nome,
        c.id as cliente_id,
        c.email as cliente_email,
        c.telefone as cliente_telefone,
        c.endereco as cliente_endereco,
        c.cidade as cliente_cidade,
        c.estado as cliente_estado,
        c.pais as cliente_pais,
        c.documento as cliente_documento,
        c.nome_contato as cliente_contato
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      WHERE o.numero = ?
    `
    
    const orders = await executeQuery(orderQuery, [orderNumber]) as any[]

    if (!orders || orders.length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: "Pedido não encontrado",
        searchedNumber: orderNumber
      }, { status: 404 })
    }

    const order = orders[0]

    // Buscar pagamentos deste pedido
    const paymentsQuery = `
      SELECT 
        cp.*,
        c.nome as cliente_nome
      FROM customer_payments cp
      LEFT JOIN customers c ON cp.customer_id = c.id
      WHERE cp.order_id = ?
      ORDER BY cp.data_pagamento DESC
    `
    
    const payments = await executeQuery(paymentsQuery, [order.id]) as any[]

    // Buscar itens e serviços para calcular o valor total correto
    const itemsQuery = `
      SELECT 
        oi.*,
        p.nome as product_name,
        p.codigo as product_code
      FROM order_items oi
      LEFT JOIN products p ON oi.product_id = p.id
      WHERE oi.order_id = ?
    `
    const itemsResult = await executeQuery(itemsQuery, [order.id]) as any[]
    const itemsTotal = itemsResult.reduce((sum, item) => sum + Number(item.valor_total || 0), 0)

    const servicesQuery = `
      SELECT SUM(valor * quantidade) as total_servicos
      FROM order_services 
      WHERE order_id = ?
    `
    const servicesResult = await executeQuery(servicesQuery, [order.id]) as any[]
    const servicesTotal = Number(servicesResult[0]?.total_servicos || 0)

    // Calcular valor total correto (itens + serviços)
    const calculatedTotal = itemsTotal + servicesTotal

    // Calcular total pago
    const totalPaid = payments.reduce((sum, payment) => sum + Number(payment.valor_pago || 0), 0)
    const remainingAmount = Math.max(0, calculatedTotal - totalPaid)

    // Buscar proforma vinculada (se houver)
    const proformaQuery = `
      SELECT p.*
      FROM proforma_invoices p
      WHERE p.order_id = ?
      ORDER BY p.data_emissao DESC
      LIMIT 1
    `
    
    const proformas = await executeQuery(proformaQuery, [order.id]) as any[]
    const proforma = proformas.length > 0 ? proformas[0] : null
    // Calcular total da proforma como (itens + serviços) quando existir
    let proformaTotal = calculatedTotal
    if (proforma) {
      const piRows = await executeQuery(
        `SELECT COALESCE(SUM(valor_total), 0) AS total_itens FROM proforma_items WHERE proforma_id = ?`,
        [proforma.id]
      ) as any[]
      const psRows = await executeQuery(
        `SELECT COALESCE(SUM(valor_total), 0) AS total_servicos FROM proforma_services WHERE proforma_id = ?`,
        [proforma.id]
      ) as any[]
      const itemsTotalPI = Number(piRows[0]?.total_itens || 0)
      const servicesTotalPI = Number(psRows[0]?.total_servicos || 0)
      proformaTotal = itemsTotalPI + servicesTotalPI
      console.log(`[PI TOTAL] Proforma #${proforma.id} → itens=${itemsTotalPI}, serviços=${servicesTotalPI}, total=${proformaTotal}`)
    }

    // Formatar dados para a área do cliente
    const paymentDetails = {
      id: order.id,
      reference: `PAG-${order.id.toString().padStart(4, '0')}`,
      orderNumber: order.numero,
      orderDate: order.data_pedido ? new Date(order.data_pedido).toLocaleDateString('pt-BR') : 'N/A',
      dueDate: order.data_pedido ? new Date(order.data_pedido).toLocaleDateString('pt-BR') : 'N/A',
      orderValue: calculatedTotal,
      piValue: proforma ? proformaTotal : calculatedTotal,
      proformaNumber: proforma ? (proforma.numero || null) : null,
      paidAmount: totalPaid,
      remaining: remainingAmount,
      status: remainingAmount <= 0 ? 'paid' : totalPaid > 0 ? 'partial' : 'pending',
      statusLabel: remainingAmount <= 0 ? 'Pago' : totalPaid > 0 ? 'Parcial' : 'Pendente',

      // Informações do cliente
      client: {
        name: order.cliente_nome || 'N/A',
        document: order.cliente_documento || 'N/A',
        contact: order.cliente_contato || 'N/A',
        email: order.cliente_email || 'N/A',
        phone: order.cliente_telefone || 'N/A',
        address: order.cliente_endereco || 'N/A',
      },

      // Histórico de pagamentos
      paymentHistory: payments.map((p, index) => ({
        id: p.id,
        date: new Date(p.data_pagamento).toLocaleDateString('pt-BR'),
        amount: Number(p.valor_pago),
        method: p.origem,
        reference: `REF-${p.id}`,
        status: 'confirmed',
        description: p.observacao || 'Pagamento',
        document: null,
      })),

      // Detalhes da ordem
      orderDetails: {
        products: itemsResult.map(item => ({
          name: item.product_name || 'Produto',
          quantity: Number(item.quantidade),
          unitPrice: Number(item.preco_unitario),
          total: Number(item.valor_total),
        })),
        subtotal: calculatedTotal,
        discount: 0,
        finalTotal: calculatedTotal,
      },
    }

    console.log('Dados do pedido formatados:', paymentDetails)

    return NextResponse.json({
      success: true,
      data: paymentDetails
    })

  } catch (error) {
    console.error("Erro ao buscar pedido:", error)
    return NextResponse.json(
      { 
        success: false, 
        error: "Erro interno do servidor",
        details: error instanceof Error ? error.message : "Erro desconhecido"
      },
      { status: 500 }
    )
  }
} 