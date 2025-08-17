import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/database'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 Buscando dados de balanço financeiro...')
    
    // Pegar parâmetros de filtro da URL
    const { searchParams } = new URL(request.url)
    const periodFilter = searchParams.get('period') || 'month'
    const specificDate = searchParams.get('date') || ''
    
    // Calcular datas baseadas no filtro
    const getPeriodDates = () => {
      const today = new Date()
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate())
      const startOfWeek = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay())
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
      const startOfYear = new Date(today.getFullYear(), 0, 1)
      
      switch (periodFilter) {
        case "today":
          return { start: startOfDay, end: new Date(startOfDay.getTime() + 24 * 60 * 60 * 1000) }
        case "week":
          return { start: startOfWeek, end: new Date(startOfWeek.getTime() + 7 * 24 * 60 * 60 * 1000) }
        case "month":
          return { start: startOfMonth, end: new Date(today.getFullYear(), today.getMonth() + 1, 1) }
        case "year":
          return { start: startOfYear, end: new Date(today.getFullYear() + 1, 0, 1) }
        case "specific":
          if (specificDate) {
            const selectedDate = new Date(specificDate)
            const startOfSelectedDay = new Date(selectedDate.getFullYear(), selectedDate.getMonth(), selectedDate.getDate())
            return { start: startOfSelectedDay, end: new Date(startOfSelectedDay.getTime() + 24 * 60 * 60 * 1000) }
          }
          return { start: startOfMonth, end: new Date(today.getFullYear(), today.getMonth() + 1, 1) }
        default:
          return { start: new Date(0), end: new Date() }
      }
    }
    
    const { start, end } = getPeriodDates()
    const startDate = start.toISOString().split('T')[0]
    const endDate = end.toISOString().split('T')[0]
    
    console.log(`📅 Período selecionado: ${startDate} até ${endDate}`)

    // Buscar valor disponível em caixa
    const cashQuery = `
      SELECT valor as available_cash
      FROM system_settings 
      WHERE chave = 'available_cash'
      LIMIT 1
    `

    // Buscar pagamentos realizados (fornecedores + serviços + avulsos) por período
    const paymentsQuery = `
      SELECT 
        'supplier' as type,
        sp.id,
        sp.supplier_id,
        s.nome_empresa as recipient_name,
        sp.valor as amount,
        sp.data_pagamento as payment_date,
        sp.metodo_pagamento as payment_method,
        sp.referencia as reference,
        sp.descricao as description,
        sp.status,
        sp.created_at
      FROM supplier_payments sp
      JOIN suppliers s ON sp.supplier_id = s.id
      WHERE sp.status = 'paid'
      AND sp.data_pagamento >= ? AND sp.data_pagamento < ?
      
      UNION ALL
      
      SELECT 
        'service' as type,
        sp.id,
        sp.service_id,
        sp.reference as recipient_name,
        sp.amount,
        sp.payment_date,
        sp.payment_method,
        sp.reference,
        sp.description,
        sp.status,
        sp.created_at
      FROM service_payments sp
      WHERE sp.status = 'paid'
      AND sp.payment_date >= ? AND sp.payment_date < ?
      
      UNION ALL
      
      SELECT 
        'misc' as type,
        mp.id,
        NULL as supplier_id,
        mp.recipient_name,
        mp.valor as amount,
        mp.data_pagamento as payment_date,
        mp.metodo_pagamento as payment_method,
        mp.descricao as reference,
        mp.descricao as description,
        mp.status,
        mp.created_at
      FROM misc_payments mp
      WHERE mp.status = 'paid'
      AND mp.data_pagamento >= ? AND mp.data_pagamento < ?
      
      ORDER BY payment_date DESC
    `

    // Buscar recebimentos dos clientes por período
    const receiptsQuery = `
      SELECT 
        cp.id,
        cp.customer_id,
        c.nome as customer_name,
        cp.amount,
        cp.payment_date,
        cp.payment_method,
        cp.reference,
        cp.description,
        cp.status,
        cp.created_at
      FROM customer_payments cp
      JOIN customers c ON cp.customer_id = c.id
      WHERE cp.status = 'paid'
      AND cp.payment_date >= ? AND cp.payment_date < ?
      ORDER BY cp.payment_date DESC
    `

    // Buscar valores a pagar (fornecedores + serviços pendentes)
    const payableQuery = `
      SELECT 
        'supplier' as type,
        s.nome_empresa as name,
        COALESCE(total_cost - COALESCE(total_paid, 0), 0) as amount
      FROM suppliers s
      LEFT JOIN (
        SELECT 
          supplier_id,
          SUM(cost_price * quantidade) as total_cost
        FROM order_details od
        WHERE od.payment_status = 'pending'
        GROUP BY supplier_id
      ) costs ON s.id = costs.supplier_id
      LEFT JOIN (
        SELECT 
          supplier_id,
          SUM(valor) as total_paid
        FROM supplier_payments
        WHERE status = 'paid'
        GROUP BY supplier_id
      ) payments ON s.id = payments.supplier_id
      WHERE COALESCE(total_cost - COALESCE(total_paid, 0), 0) > 0
      
      UNION ALL
      
      SELECT 
        'service' as type,
        os.nome as name,
        (os.valor * os.quantidade) as amount
      FROM order_services os
      LEFT JOIN service_payments sp ON os.id = sp.service_id AND sp.status = 'paid'
      WHERE sp.id IS NULL
    `

    // Buscar valores a receber (pedidos pendentes)
    const receivableQuery = `
      SELECT 
        o.numero as order_number,
        c.nome as customer_name,
        o.valor_total as amount,
        o.data_pedido as order_date,
        o.status_pedido as status
      FROM orders o
      JOIN customers c ON o.customer_id = c.id
      WHERE o.status_pagamento = 'pending'
      ORDER BY o.data_pedido DESC
    `

    // Calcular transporte de saldo (saldo do período anterior)
    const balanceCarryoverQuery = `
      SELECT 
        COALESCE(SUM(
          CASE 
            WHEN cp.status = 'paid' AND cp.payment_date < ? THEN cp.amount
            ELSE 0
          END
        ), 0) as previous_receipts,
        COALESCE(SUM(
          CASE 
            WHEN sp.status = 'paid' AND sp.data_pagamento < ? THEN sp.valor
            ELSE 0
          END
        ), 0) as previous_supplier_payments,
        COALESCE(SUM(
          CASE 
            WHEN sp.status = 'paid' AND sp.payment_date < ? THEN sp.amount
            ELSE 0
          END
        ), 0) as previous_service_payments,
        COALESCE(SUM(
          CASE 
            WHEN mp.status = 'paid' AND mp.data_pagamento < ? THEN mp.valor
            ELSE 0
          END
        ), 0) as previous_misc_payments
      FROM customer_payments cp
      CROSS JOIN supplier_payments sp
      CROSS JOIN service_payments sp2
      CROSS JOIN misc_payments mp
      WHERE cp.status = 'paid' OR sp.status = 'paid' OR sp2.status = 'paid' OR mp.status = 'paid'
    `

    try {
      const [cash, payments, receipts, payable, receivable, balanceCarryover] = await Promise.all([
        query(cashQuery),
        query(paymentsQuery, [startDate, endDate, startDate, endDate, startDate, endDate]),
        query(receiptsQuery, [startDate, endDate]),
        query(payableQuery),
        query(receivableQuery),
        query(balanceCarryoverQuery, [startDate, startDate, startDate, startDate])
      ])
      
      console.log('✅ Dados carregados da API de balanço:')
      console.log('💰 Pagamentos encontrados:', payments.length)
      console.log('💰 Recebimentos encontrados:', receipts.length)
      
      // Debug dos pagamentos avulsos
      const miscPayments = payments.filter((p: any) => p.type === 'misc')
      console.log('💰 Pagamentos avulsos encontrados:', miscPayments.length)
      miscPayments.forEach((payment: any, index: number) => {
        console.log(`   ${index + 1}. ${payment.recipient_name} - R$ ${payment.amount} - ${payment.payment_date}`)
      })
      
      return {
        cash,
        payments,
        receipts,
        payable,
        receivable,
        balanceCarryover
      }
    } catch (error) {
      console.error('❌ Erro ao executar queries:', error)
      
      // Fallback: buscar apenas pagamentos avulsos
      const fallbackPayments = await query(`
        SELECT 
          'misc' as type,
          mp.id,
          NULL as supplier_id,
          mp.recipient_name,
          mp.valor as amount,
          mp.data_pagamento as payment_date,
          mp.metodo_pagamento as payment_method,
          mp.descricao as reference,
          mp.descricao as description,
          mp.status,
          mp.created_at
        FROM misc_payments mp
        WHERE mp.status = 'paid'
        ORDER BY mp.data_pagamento DESC
      `)
      
      console.log('✅ Fallback: Pagamentos avulsos carregados:', fallbackPayments.length)
      
      return {
        cash: [{ available_cash: 0 }],
        payments: fallbackPayments,
        receipts: [],
        payable: [],
        receivable: [],
        balanceCarryover: [{ previous_receipts: 0, previous_supplier_payments: 0, previous_service_payments: 0, previous_misc_payments: 0 }]
      }
    }

    const availableCash = cash[0]?.available_cash || 0
    const totalPayable = payable.reduce((sum: number, item: any) => sum + Number(item.amount || 0), 0)
    const totalReceivable = receivable.reduce((sum: number, item: any) => sum + Number(item.amount || 0), 0)
    const periodPayments = payments.reduce((sum: number, item: any) => sum + Number(item.amount || 0), 0)
    const periodReceipts = receipts.reduce((sum: number, item: any) => sum + Number(item.amount || 0), 0)
    
    // Calcular transporte de saldo
    const previousReceipts = Number(balanceCarryover[0]?.previous_receipts || 0)
    const previousPayments = Number(balanceCarryover[0]?.previous_supplier_payments || 0) + 
                            Number(balanceCarryover[0]?.previous_service_payments || 0) + 
                            Number(balanceCarryover[0]?.previous_misc_payments || 0)
    const balanceCarryoverAmount = previousReceipts - previousPayments
    
    // Calcular saldo de lucro do período
    const periodProfit = periodReceipts - periodPayments + balanceCarryoverAmount

    console.log('✅ Dados de balanço carregados com sucesso')
    console.log(`📅 Período: ${startDate} até ${endDate}`)
    console.log(`💰 Valor disponível: R$ ${availableCash}`)
    console.log(`💰 Pagamentos do período: R$ ${periodPayments}`)
    console.log(`💰 Recebimentos do período: R$ ${periodReceipts}`)
    console.log(`💰 Transporte de saldo: R$ ${balanceCarryoverAmount}`)
    console.log(`💰 Saldo de lucro: R$ ${periodProfit}`)

    return NextResponse.json({
      availableCash: Number(availableCash),
      totalPayable,
      totalReceivable,
      periodPayments,
      periodReceipts,
      balanceCarryoverAmount,
      periodProfit,
      periodInfo: {
        startDate,
        endDate,
        filter: periodFilter
      },
      payments: payments.map((p: any) => ({
        ...p,
        amount: Number(p.amount),
        payment_date: p.payment_date
      })),
      receipts: receipts.map((r: any) => ({
        ...r,
        amount: Number(r.amount),
        payment_date: r.payment_date
      })),
      payable: payable.map((p: any) => ({
        ...p,
        amount: Number(p.amount)
      })),
      receivable: receivable.map((r: any) => ({
        ...r,
        amount: Number(r.amount)
      }))
    })

  } catch (error) {
    console.error('❌ Erro ao buscar dados de balanço:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('📥 Dados recebidos na API de balanço:', body)
    
    const { action, amount } = body

    if (action === 'update_available_cash') {
      if (typeof amount !== 'number' || amount < 0) {
        return NextResponse.json({
          success: false,
          error: 'Valor inválido'
        }, { status: 400 })
      }

      // Atualizar ou inserir o valor disponível
      await query(
        `INSERT INTO system_settings (chave, valor, categoria) 
         VALUES ('available_cash', ?, 'finance') 
         ON DUPLICATE KEY UPDATE valor = ?`,
        [amount.toString(), amount.toString()]
      )

      console.log('✅ Valor disponível atualizado:', amount)

      return NextResponse.json({
        success: true,
        message: 'Valor disponível atualizado com sucesso',
        data: { availableCash: amount }
      })
    }

    return NextResponse.json({
      success: false,
      error: 'Ação não reconhecida'
    }, { status: 400 })

  } catch (error) {
    console.error('❌ Erro ao processar balanço:', error)
    return NextResponse.json({
      success: false,
      error: 'Erro interno do servidor'
    }, { status: 500 })
  }
}
