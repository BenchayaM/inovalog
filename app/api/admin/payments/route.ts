import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function POST(request: Request) {
  try {
    const data = await request.json()
    console.log('=== API PAYMENTS - Dados recebidos ===')
    console.log('Data:', data)
    
    const { 
      customerId, 
      orderId, 
      proformaId, 
      valorPago, 
      origem, 
      observacao,
      dataPagamento 
    } = data
    
    console.log('Parâmetros extraídos:')
    console.log('- customerId:', customerId)
    console.log('- orderId:', orderId)
    console.log('- proformaId:', proformaId)
    console.log('- valorPago:', valorPago)
    console.log('- origem:', origem)
    console.log('- observacao:', observacao)
    console.log('- dataPagamento:', dataPagamento)
    console.log('=====================================')

    // Validações
    if (!customerId || !valorPago || isNaN(Number(valorPago))) {
      return NextResponse.json({ 
        success: false, 
        error: "ID do cliente e valor do pagamento são obrigatórios" 
      }, { status: 400 })
    }

    // Verificar se o cliente existe
    const customer = await executeQuery(
      "SELECT id, nome FROM customers WHERE id = ?",
      [customerId]
    ) as any[]

    if (!customer || customer.length === 0) {
      return NextResponse.json({ 
        success: false, 
        error: "Cliente não encontrado" 
      }, { status: 404 })
    }

    // Verificar se o pedido existe (se fornecido)
    if (orderId) {
      const order = await executeQuery(
        "SELECT id, numero, valor_total FROM orders WHERE id = ?",
        [orderId]
      ) as any[]

      if (!order || order.length === 0) {
        return NextResponse.json({ 
          success: false, 
          error: "Pedido não encontrado" 
        }, { status: 404 })
      }
    }

    // Verificar se a proforma existe (se fornecida)
    if (proformaId) {
      const proforma = await executeQuery(
        "SELECT id, numero FROM proforma_invoices WHERE id = ?",
        [proformaId]
      ) as any[]

      if (!proforma || proforma.length === 0) {
        return NextResponse.json({ 
          success: false, 
          error: "Proforma não encontrada" 
        }, { status: 404 })
      }
    }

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

    const duplicates = await executeQuery(checkQuery, [customerId, orderId || null, valorPago]) as any[]

    if (duplicates && duplicates.length > 0) {
      return NextResponse.json({
        success: false,
        error: "Pagamento duplicado detectado",
        message: "Um pagamento similar foi registrado nos últimos 5 minutos. Verifique se não foi um clique duplo.",
        duplicatePayment: duplicates[0]
      }, { status: 409 })
    }

    // Inserir pagamento
    const dataPagamentoValue = dataPagamento || new Date().toISOString().slice(0, 19).replace('T', ' ')
    
    console.log('=== INSERINDO PAGAMENTO ===')
    console.log('Query:', `INSERT INTO customer_payments (customer_id, order_id, proforma_id, valor_pago, origem, observacao, data_pagamento) VALUES (?, ?, ?, ?, ?, ?, ?)`)
    console.log('Parâmetros:', [customerId, orderId || null, proformaId || null, valorPago, origem || 'transferencia', observacao || null, dataPagamentoValue])
    
    const paymentResult = await executeQuery(
      `INSERT INTO customer_payments (
        customer_id, order_id, proforma_id, valor_pago, origem, observacao, data_pagamento
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [
        customerId,
        orderId || null,
        proformaId || null,
        valorPago,
        origem || 'transferencia',
        observacao || null,
        dataPagamentoValue
      ]
    )
    
    console.log('Resultado da inserção:', paymentResult)
    console.log('================================')

    // Verificar se há pagamento excedente (overpayment) e criar crédito automaticamente
    if (orderId) {
      // 1) Calcular valor total do pedido priorizando PROFORMA (itens + serviços)
      const proformaForOrder = await executeQuery(
        `SELECT id FROM proforma_invoices WHERE order_id = ? ORDER BY id DESC LIMIT 1`,
        [orderId]
      ) as any[]

      let calculatedOrderValue = 0
      if (proformaForOrder && proformaForOrder.length > 0) {
        const pId = proformaForOrder[0].id
        const pi = await executeQuery(
          `SELECT COALESCE(SUM(valor_total), 0) AS total_itens FROM proforma_items WHERE proforma_id = ?`,
          [pId]
        ) as any[]
        const ps = await executeQuery(
          `SELECT COALESCE(SUM(valor_total), 0) AS total_servicos FROM proforma_services WHERE proforma_id = ?`,
          [pId]
        ) as any[]
        const itemsTotal = Number(pi[0]?.total_itens || 0)
        const servicesTotal = Number(ps[0]?.total_servicos || 0)
        calculatedOrderValue = itemsTotal + servicesTotal
        console.log(`[OVERPAYMENT] Usando PROFORMA #${pId} → itens=${itemsTotal}, serviços=${servicesTotal}, total=${calculatedOrderValue}`)
      } else {
        // Fallback: usar itens/serviços do pedido (orders)
        const orderItemsResult = await executeQuery(
          `SELECT COALESCE(SUM(valor_total), 0) as total_itens FROM order_items WHERE order_id = ?`,
          [orderId]
        ) as any[]
        const orderServicesResult = await executeQuery(
          `SELECT COALESCE(SUM(valor * quantidade), 0) as total_servicos FROM order_services WHERE order_id = ?`,
          [orderId]
        ) as any[]
        const itemsTotal = Number(orderItemsResult[0]?.total_itens || 0)
        const servicesTotal = Number(orderServicesResult[0]?.total_servicos || 0)
        calculatedOrderValue = itemsTotal + servicesTotal
        console.log(`[OVERPAYMENT] Usando ORDER → itens=${itemsTotal}, serviços=${servicesTotal}, total=${calculatedOrderValue}`)
      }

      // 2) Total já pago ANTES deste pagamento
      const paymentId = (paymentResult as any).insertId
      const alreadyPaidBefore = await executeQuery(
        `SELECT COALESCE(SUM(valor_pago), 0) AS total_pago FROM customer_payments WHERE order_id = ? AND id <> ?`,
        [orderId, paymentId]
      ) as any[]
      const totalPaidBefore = Number(alreadyPaidBefore[0]?.total_pago || 0)

      // 3) Restante antes deste pagamento
      const remainingBefore = Math.max(0, calculatedOrderValue - totalPaidBefore)

      console.log(`=== DEBUG OVERPAYMENT REGRAS ===`)
      console.log(`Pedido ID: ${orderId}`)
      console.log(`Total pedido (calculado): ${calculatedOrderValue}`)
      console.log(`Total pago ANTES: ${totalPaidBefore}`)
      console.log(`Restante ANTES: ${remainingBefore}`)
      console.log(`Valor pago NESTE lançamento: ${valorPago}`)
      console.log(`================================`)

      // 4) Overpayment é SOMENTE o excedente ao restante antes do pagamento
      const overpayment = Math.max(0, valorPago - remainingBefore)

      if (overpayment > 0) {
        await executeQuery(
          `INSERT INTO customer_credits (
            customer_id, valor, descricao, usado_em_pagamento_id
          ) VALUES (?, ?, ?, ?)`,
          [
            customerId,
            overpayment,
            `Pagamento excedente do pedido ${orderId} - Excedente: $${overpayment.toFixed(2)}`,
            paymentId
          ]
        )
        console.log(`✅ Crédito criado automaticamente por excedente: R$ ${overpayment.toFixed(2)} para cliente ${customerId}`)
      }
    }

    // Verificar se há pagamento excedente e criar crédito automaticamente (para TODOS os pagamentos)
    if (orderId) {
      // Calcular valor total do pedido (itens + serviços)
      const orderItemsResult = await executeQuery(
        `SELECT COALESCE(SUM(valor_total), 0) as total_itens FROM order_items WHERE order_id = ?`,
        [orderId]
      ) as any[]
      
      const orderServicesResult = await executeQuery(
        `SELECT COALESCE(SUM(valor * quantidade), 0) as total_servicos FROM order_services WHERE order_id = ?`,
        [orderId]
      ) as any[]

      const itemsTotal = Number(orderItemsResult[0]?.total_itens || 0)
      const servicesTotal = Number(orderServicesResult[0]?.total_servicos || 0)
      const calculatedOrderValue = itemsTotal + servicesTotal
      
      // Buscar número do pedido
      const orderResult = await executeQuery(
        `SELECT numero FROM orders WHERE id = ?`,
        [orderId]
      ) as any[]
      const orderNumber = orderResult[0]?.numero || orderId
      
      // Calcular excedente: valor pago - valor total do pedido (produtos + serviços)
      const overpayment = Math.max(0, valorPago - calculatedOrderValue)

      console.log(`=== DEBUG CÁLCULO CRÉDITO AUTOMÁTICO ===`)
      console.log(`Pedido ID: ${orderId}`)
      console.log(`Número do pedido: ${orderNumber}`)
      console.log(`Total itens: ${itemsTotal}`)
      console.log(`Total serviços: ${servicesTotal}`)
      console.log(`Valor calculado do pedido: ${calculatedOrderValue}`)
      console.log(`Valor pago: ${valorPago}`)
      console.log(`Overpayment: ${overpayment}`)
      console.log(`================================`)

      if (overpayment > 0) {
        const paymentId = (paymentResult as any).insertId
        
        await executeQuery(
          `INSERT INTO customer_credits (
            customer_id, valor, descricao, usado_em_pagamento_id
          ) VALUES (?, ?, ?, ?)`,
          [
            customerId,
            overpayment,
            `Pagamento excedente do pedido ${orderNumber} - Valor pago: R$ ${valorPago.toFixed(2)}, Valor pedido: R$ ${calculatedOrderValue.toFixed(2)}, Excedente: R$ ${overpayment.toFixed(2)}`,
            paymentId
          ]
        )
        
        console.log(`✅ Crédito criado automaticamente: R$ ${overpayment.toFixed(2)} para cliente ${customerId}`)
      }
    }

    // Se o tipo de pagamento for 'credito_cliente', criar crédito automaticamente
    if (origem === 'credito_cliente') {
      const paymentId = (paymentResult as any).insertId
      
      await executeQuery(
        `INSERT INTO customer_credits (
          customer_id, valor, descricao, data_credito, usado_em_pagamento_id
        ) VALUES (?, ?, ?, NOW(), NULL)`,
        [
          customerId,
          valorPago,
          `Crédito adicionado via admin - ${observacao || 'Pagamento registrado via admin - credito_cliente'}`,
        ]
      )
    }

    // Se o tipo de pagamento for 'usar_credito', deduzir crédito automaticamente
    if (origem === 'usar_credito') {
      const paymentId = (paymentResult as any).insertId
      
      await executeQuery(
        `INSERT INTO customer_credits (
          customer_id, valor, descricao, data_credito, usado_em_pagamento_id
        ) VALUES (?, ?, ?, NOW(), ?)`,
        [
          customerId,
          -valorPago, // Valor negativo para deduzir crédito
          `Crédito usado para pagamento - ${observacao || 'Pagamento registrado via admin - usar_credito'}`,
          paymentId
        ]
      )
    }

    return NextResponse.json({ 
      success: true, 
      message: "Pagamento registrado com sucesso",
      data: {
        customerId,
        orderId,
        proformaId,
        valorPago,
        origem: origem || 'transferencia',
        observacao,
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

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url)
    const customerId = searchParams.get('customerId')
    const orderId = searchParams.get('orderId')
    const status = searchParams.get('status')

    let query = `
      SELECT 
        cp.id,
        cp.customer_id,
        cp.order_id,
        cp.proforma_id,
        cp.valor_pago,
        cp.origem,
        cp.observacao,
        cp.data_pagamento,
        c.nome as cliente_nome,
        o.numero as order_number,
        p.numero as proforma_number
      FROM customer_payments cp
      LEFT JOIN customers c ON c.id = cp.customer_id
      LEFT JOIN orders o ON o.id = cp.order_id
      LEFT JOIN proforma_invoices p ON p.id = cp.proforma_id
      WHERE 1=1
    `
    const params: any[] = []

    if (customerId) {
      query += " AND cp.customer_id = ?"
      params.push(customerId)
    }

    if (orderId) {
      query += " AND cp.order_id = ?"
      params.push(orderId)
    }

    query += " ORDER BY cp.data_pagamento DESC"

    const payments = await executeQuery(query, params) as any[]

    return NextResponse.json({
      success: true,
      data: payments
    })

  } catch (error) {
    console.error("Erro ao buscar pagamentos:", error)
    return NextResponse.json({ 
      success: false, 
      error: "Erro ao buscar pagamentos", 
      details: error instanceof Error ? error.message : error 
    }, { status: 500 })
  }
} 