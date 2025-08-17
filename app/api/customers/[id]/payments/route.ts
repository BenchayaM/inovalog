import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function POST(request: Request, { params }: { params: { id: string } }) {
  try {
    const customerId = parseInt(params.id)
    if (!customerId) {
      return NextResponse.json({ success: false, error: "ID do cliente inválido" }, { status: 400 })
    }
    const data = await request.json()
    const { orderId, proformaId, valorPago, origem, observacao } = data
    if (!valorPago || isNaN(Number(valorPago))) {
      return NextResponse.json({ success: false, error: "Valor do pagamento é obrigatório" }, { status: 400 })
    }
    
    // Inserir pagamento
    const paymentResult = await executeQuery(
      `INSERT INTO customer_payments (customer_id, order_id, proforma_id, valor_pago, origem, observacao)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        customerId,
        orderId || null,
        proformaId || null,
        valorPago,
        origem || 'outro',
        observacao || null,
      ]
    )
    
    const paymentId = (paymentResult as any).insertId
    
    // Verificar se há pagamento excedente e criar crédito automaticamente
    if (orderId) {
      // Buscar o valor total do pedido (produtos + serviços)
      const orderResult = await executeQuery(
        `SELECT valor_total FROM orders WHERE id = ?`,
        [orderId]
      ) as any[]

      if (orderResult && orderResult.length > 0) {
        const orderValue = Number(orderResult[0].valor_total)
        const overpayment = Math.max(0, valorPago - orderValue)

        // Se há pagamento excedente, criar crédito
        if (overpayment > 0) {
          await executeQuery(
            `INSERT INTO customer_credits (
              customer_id, valor, descricao, usado_em_pagamento_id
            ) VALUES (?, ?, ?, ?)`,
            [
              customerId,
              overpayment,
              `Pagamento excedente do pedido ${orderId} - Valor pago: $${valorPago.toFixed(2)}, Valor pedido: $${orderValue.toFixed(2)}`,
              paymentId
            ]
          )
          
          console.log(`✅ Crédito criado automaticamente: R$ ${overpayment.toFixed(2)} para cliente ${customerId}`)
        }
      }
    }

    // Verificar se há pagamento excedente por proforma e criar crédito automaticamente
    if (proformaId) {
      // Buscar o valor total da proforma
      const proformaResult = await executeQuery(
        `SELECT 
          p.subtotal as valor_proforma,
          o.valor_total as valor_pedido,
          o.numero as numero_pedido
        FROM proforma_invoices p
        LEFT JOIN orders o ON p.order_id = o.id
        WHERE p.id = ?`,
        [proformaId]
      ) as any[]

      if (proformaResult && proformaResult.length > 0) {
        const proformaValue = Number(proformaResult[0].valor_proforma)
        const orderValue = Number(proformaResult[0].valor_pedido)
        const orderNumber = proformaResult[0].numero_pedido
        
        // Se o pagamento é maior que o valor do pedido, criar crédito com o excedente
        const overpayment = Math.max(0, valorPago - orderValue)

        if (overpayment > 0) {
          await executeQuery(
            `INSERT INTO customer_credits (
              customer_id, valor, descricao, usado_em_pagamento_id
            ) VALUES (?, ?, ?, ?)`,
            [
              customerId,
              overpayment,
              `Pagamento excedente via proforma - Pedido: ${orderNumber}, Valor pago: $${valorPago.toFixed(2)}, Valor pedido: $${orderValue.toFixed(2)}, Valor proforma: $${proformaValue.toFixed(2)}`,
              paymentId
            ]
          )
          
          console.log(`✅ Crédito criado automaticamente via proforma: R$ ${overpayment.toFixed(2)} para cliente ${customerId}`)
        }
      }
    }
    
    return NextResponse.json({ success: true, message: "Pagamento registrado com sucesso" })
  } catch (error) {
    return NextResponse.json({ success: false, error: "Erro ao registrar pagamento", details: error instanceof Error ? error.message : error }, { status: 500 })
  }
} 