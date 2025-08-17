import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function POST(request: Request) {
  try {
    const data = await request.json()
    console.log('=== API PAYMENTS RECORD - Dados recebidos ===')
    console.log('Data:', data)
    
    const { 
      orderId, 
      amount, 
      method, 
      type, 
      notes, 
      date, 
      allowOverpayment 
    } = data
    
    console.log('Parâmetros extraídos:')
    console.log('- orderId:', orderId)
    console.log('- amount:', amount)
    console.log('- method:', method)
    console.log('- type:', type)
    console.log('- notes:', notes)
    console.log('- date:', date)
    console.log('- allowOverpayment:', allowOverpayment)
    console.log('=============================================')

    // Validações
    if (!orderId || !amount || isNaN(Number(amount))) {
      return NextResponse.json({ 
        success: false, 
        error: "ID do pedido e valor do pagamento são obrigatórios" 
      }, { status: 400 })
    }

    // Buscar dados do pedido
    const orderResult = await executeQuery(
      `SELECT 
        o.id,
        o.numero,
        o.customer_id,
        o.valor_total as order_value,
        c.nome as customer_name
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      WHERE o.id = ?`,
      [orderId]
    ) as any[]

    if (!orderResult || orderResult.length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: "Pedido não encontrado" 
      }, { status: 404 })
    }

    const order = orderResult[0]
    const customerId = order.customer_id
    const orderValue = Number(order.order_value)

    // Buscar proforma associada ao pedido
    const proformaResult = await executeQuery(
      `SELECT 
        id,
        numero,
        subtotal as proforma_value
      FROM proforma_invoices 
      WHERE order_id = ? 
      ORDER BY created_at DESC 
      LIMIT 1`,
      [orderId]
    ) as any[]

    let proformaId = null
    let proformaValue = 0
    
    if (proformaResult && proformaResult.length > 0) {
      proformaId = proformaResult[0].id
      proformaValue = Number(proformaResult[0].proforma_value)
    }

    // **LÓGICA CORRIGIDA**: Usar sempre o valor informado pelo usuário
    const valorPago = amount // Valor que o usuário informou no pagamento
    const valorRealPago = amount // Valor que o cliente realmente pagou

    console.log('=== CÁLCULOS ===')
    console.log('- Valor do pedido:', orderValue)
    console.log('- Valor da proforma (referência):', proformaValue)
    console.log('- Valor informado pelo usuário:', valorPago)
    console.log('- Valor pago registrado:', valorPago)
    console.log('==================')

    // Verificar se existe um pagamento similar nos últimos 5 minutos
    const checkQuery = `
      SELECT id, valor_pago, data_pagamento 
      FROM customer_payments 
      WHERE customer_id = ? 
        AND order_id = ? 
        AND valor_pago = ? 
        AND data_pagamento >= DATE_SUB(NOW(), INTERVAL 5 MINUTE)
      ORDER BY data_pagamento DESC
      LIMIT 1
    `

    const duplicates = await executeQuery(checkQuery, [customerId, orderId, valorPago]) as any[]

    if (duplicates && duplicates.length > 0) {
      return NextResponse.json({
        success: false,
        error: "Pagamento duplicado detectado",
        message: "Um pagamento similar foi registrado nos últimos 5 minutos. Verifique se não foi um clique duplo.",
        duplicatePayment: duplicates[0]
      }, { status: 409 })
    }

    // Inserir pagamento
    const dataPagamentoValue = date || new Date().toISOString().slice(0, 19).replace('T', ' ')
    
    console.log('=== INSERINDO PAGAMENTO ===')
    console.log('Query:', `INSERT INTO customer_payments (customer_id, order_id, proforma_id, valor_pago, origem, observacao, data_pagamento) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    console.log('Parâmetros:', [customerId, orderId, proformaId, valorPago, type || 'transferencia', notes || null, dataPagamentoValue])
    
    const paymentResult = await executeQuery(
      `INSERT INTO customer_payments (
        customer_id, order_id, proforma_id, valor_pago, origem, observacao, data_pagamento
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        customerId,
        orderId,
        proformaId,
        valorPago, // Usar valor da proforma como valor pago
        type || 'transferencia',
        notes || null,
        dataPagamentoValue
      ]
    )
    
    const paymentId = (paymentResult as any).insertId
    console.log('Resultado da inserção:', paymentResult)
    console.log('================================')

    // **LÓGICA CORRIGIDA**: Calcular crédito como excedente do valor pago sobre o valor do pedido
    const overpayment = Math.max(0, valorPago - orderValue)

    if (overpayment > 0) {
      await executeQuery(
        `INSERT INTO customer_credits (
          customer_id, valor, descricao, usado_em_pagamento_id
        ) VALUES (?, ?, ?, ?)`,
        [
          customerId,
          overpayment,
          `Pagamento excedente - Pedido: ${order.numero}, Valor pago: $${valorPago.toFixed(2)}, Valor pedido: $${orderValue.toFixed(2)}`,
          paymentId
        ]
      )
      
      console.log(`✅ Crédito criado automaticamente: R$ ${overpayment.toFixed(2)} para cliente ${customerId}`)
    }

    return NextResponse.json({ 
      success: true, 
      message: "Pagamento registrado com sucesso",
      data: {
        paymentId,
        customerId,
        orderId,
        proformaId,
        valorPago,
        valorRealPago,
        orderValue,
        overpayment,
        type: type || 'transferencia',
        notes,
        dataPagamento: dataPagamentoValue
      }
    })

  } catch (error) {
    console.error("Erro ao registrar pagamento:", error)
    return NextResponse.json({ 
      success: false, 
      error: "Erro ao registrar pagamento", 
      details: error instanceof Error ? error.message : error 
    }, { status: 500 })
  }
} 