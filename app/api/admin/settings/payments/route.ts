import { NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function GET() {
  try {
    console.log('🔍 Debug: Iniciando busca de dados de pagamentos...')
    
    // Verificar se há pedidos no sistema
    const ordersCount = await executeQuery(
      `SELECT COUNT(*) as total FROM orders`
    ) as any[]
    
    console.log('🔍 Debug: Total de pedidos no sistema:', ordersCount[0]?.total || 0)
    
    // Buscar dados reais de fornecedores ativos
    const suppliers = await executeQuery(
      `SELECT DISTINCT
        s.id, s.nome_empresa as nome, s.email, s.telefone, 
        CONCAT(COALESCE(s.endereco, ''), ', ', COALESCE(s.cidade, ''), ' - ', COALESCE(s.estado, '')) as endereco,
        s.cnpj, s.ativo as status
       FROM suppliers s
       WHERE s.ativo = 1
       ORDER BY s.nome_empresa`
    ) as any[]
    
    console.log('🔍 Debug: Fornecedores encontrados no banco:', suppliers.length)

    // Buscar dados reais de colaboradores (se a tabela existir)
    let employees: any[] = []
    try {
      employees = await executeQuery(
        `SELECT
          id, nome, cargo, salario, taxa_comissao,
          metodo_pagamento, conta_bancaria
         FROM employees
         ORDER BY nome`
      ) as any[]
    } catch (error) {
      console.log('⚠️ Debug: Tabela employees não existe ou está vazia')
      employees = []
    }

    // Buscar pagamentos já realizados por fornecedor
    let supplierPaymentsBySupplier: any[] = []
    try {
      supplierPaymentsBySupplier = await executeQuery(
        `SELECT 
          supplier_id, SUM(valor) as total_pago
         FROM supplier_payments 
         WHERE status = 'paid'
         GROUP BY supplier_id`
      ) as any[]
    } catch (error) {
      console.log('⚠️ Debug: Tabela supplier_payments não existe ou está vazia')
      supplierPaymentsBySupplier = []
    }

    // Buscar PEDIDOS com detalhes por fornecedor
    let orders: any[] = []
    
    try {
             orders = await executeQuery(
         `SELECT 
           o.id as order_id,
           o.numero as numero_pedido,
           o.data_pedido,
           o.status_pedido,
           c.nome as cliente_nome,
           c.email as cliente_email,
           SUM(oi.valor_total) as valor_total_pedido,
           COUNT(DISTINCT p.supplier_id) as total_fornecedores,
           COUNT(oi.id) as total_itens
          FROM orders o
          LEFT JOIN customers c ON o.customer_id = c.id
          LEFT JOIN order_items oi ON o.id = oi.order_id
          LEFT JOIN products p ON oi.product_id = p.id
          GROUP BY o.id, o.data_pedido, o.status_pedido, c.nome, c.email
          ORDER BY o.data_pedido DESC`
       ) as any[]
      
      console.log('🔍 Debug: Pedidos encontrados:', orders.length)
    
      // Debug dos pedidos encontrados
      orders.forEach((order, index) => {
        console.log(`🔍 Pedido ${index + 1}: ${order.numero_pedido}`)
        console.log(`   - Cliente: ${order.cliente_nome}`)
        console.log(`   - Valor Total: R$ ${order.valor_total_pedido}`)
        console.log(`   - Fornecedores: ${order.total_fornecedores}`)
        console.log(`   - Itens: ${order.total_itens}`)
      })
    
    } catch (error) {
      console.log('⚠️ Debug: Erro ao buscar pedidos:', error)
      orders = []
    }

    // Buscar detalhes por fornecedor para cada pedido
    let orderDetails: any[] = []
    
    if (orders.length > 0) {
      try {
                 orderDetails = await executeQuery(
           `SELECT 
             o.id as order_id,
             o.numero as numero_pedido,
             COALESCE(s.id, 0) as supplier_id,
             COALESCE(s.nome_empresa, 'Sem Fornecedor') as supplier_name,
             COALESCE(p.id, 0) as product_id,
             COALESCE(p.nome, oi.descricao) as product_name,
             oi.quantidade,
             oi.preco_unitario as sale_price,
             COALESCE(p.preco_aquisicao, 0) as cost_price,
             oi.valor_total,
             (oi.valor_total - (COALESCE(p.preco_aquisicao, 0) * oi.quantidade)) as profit,
             CASE 
               WHEN sp.id IS NOT NULL THEN 'paid'
               ELSE 'pending'
             END as payment_status
            FROM orders o
            LEFT JOIN order_items oi ON o.id = oi.order_id
            LEFT JOIN products p ON oi.product_id = p.id
            LEFT JOIN suppliers s ON p.supplier_id = s.id
            LEFT JOIN supplier_payments sp ON s.id = sp.supplier_id AND sp.status = 'paid' AND sp.referencia = o.numero
            WHERE oi.id IS NOT NULL
            ORDER BY o.data_pedido DESC, s.nome_empresa, p.nome`
         ) as any[]
        
        console.log('🔍 Debug: Detalhes por fornecedor encontrados:', orderDetails.length)
      } catch (error) {
        console.log('⚠️ Debug: Erro ao buscar detalhes por fornecedor:', error)
        orderDetails = []
      }
    }

    // Buscar dados reais de despesas operacionais (simplificado)
    const expenses: any[] = []

    // Buscar pagamentos avulsos
    let miscPayments: any[] = []
    try {
      miscPayments = await executeQuery(
        `SELECT 
          id,
          recipient_name,
          valor,
          data_pagamento,
          metodo_pagamento,
          descricao,
          status,
          created_at
         FROM misc_payments
         ORDER BY data_pagamento DESC`
      ) as any[]
      
      console.log('🔍 Debug: Pagamentos avulsos encontrados:', miscPayments.length)
    } catch (error) {
      console.log('⚠️ Debug: Erro ao buscar pagamentos avulsos:', error)
      miscPayments = []
    }

    // Calcular totais
    const totalCostSuppliers = orderDetails.reduce((sum, item) => {
      // Só incluir se o pedido não foi pago
      if (item.payment_status === 'pending') {
        const costToPay = Number(item.cost_price || 0) * Number(item.quantidade || 0)
        return sum + costToPay
      }
      return sum
    }, 0)
    
    // Calcular total já pago aos fornecedores
    const totalPaidSuppliers = supplierPaymentsBySupplier.reduce((sum, sp) => sum + Number(sp.total_pago || 0), 0)
    
    // Total a pagar é o custo total menos o que já foi pago
    const totalPayableSuppliers = Math.max(0, totalCostSuppliers - totalPaidSuppliers)
    
    const totalPayableEmployees = employees.reduce((sum, e) => sum + Number(e.salario || 0), 0)
    
    // Calcular margem de lucro total dos pedidos
    const totalProfitMargin = orderDetails.reduce((sum, item) => {
      return sum + Number(item.profit || 0)
    }, 0)
    
    const totalOperationalExpenses = expenses.reduce((sum, e) => sum + Number(e.valor || 0), 0)
    const totalMiscPayments = miscPayments.reduce((sum, p) => sum + Number(p.valor || 0), 0)
    const finalProfitMargin = totalProfitMargin - totalOperationalExpenses - totalMiscPayments

    console.log('🔍 Debug: Total custo fornecedores:', totalCostSuppliers)
    console.log('🔍 Debug: Total pago fornecedores:', totalPaidSuppliers)
    console.log('🔍 Debug: Total a pagar fornecedores:', totalPayableSuppliers)
    console.log('🔍 Debug: Total a pagar colaboradores:', totalPayableEmployees)
    console.log('🔍 Debug: Total despesas operacionais:', totalOperationalExpenses)
    console.log('🔍 Debug: Margem de lucro total:', totalProfitMargin)
    console.log('🔍 Debug: Margem de lucro final:', finalProfitMargin)
    console.log('🔍 Debug: Total de suppliers na resposta:', suppliers.length)
    console.log('🔍 Debug: Total de orders na resposta:', orders.length)
    console.log('🔍 Debug: Total de orderDetails na resposta:', orderDetails.length)

    const responseData = {
      metrics: {
        totalPayable: totalPayableSuppliers + totalPayableEmployees,
        totalProfitMargin: finalProfitMargin,
        totalSuppliers: suppliers.length,
        totalEmployees: employees.length
      },
      suppliers: suppliers.map(s => {
        // Calcular o total que precisa ser pago para este fornecedor
        const supplierOrderDetails = orderDetails.filter(d => d.supplier_id === s.id)
        const totalCost = supplierOrderDetails.reduce((sum, item) => {
          // Só incluir se o pedido não foi pago
          if (item.payment_status === 'pending') {
            return sum + (Number(item.cost_price || 0) * Number(item.quantidade || 0))
          }
          return sum
        }, 0)
        
        // O total a pagar é apenas o custo dos itens pendentes
        const amountToPay = totalCost
        
        return {
          id: s.id,
          nome: s.nome,
          email: s.email,
          telefone: s.telefone,
          endereco: s.endereco,
          cnpj: s.cnpj,
          status: s.status ? 'active' : 'inactive',
          total_pago: amountToPay
        }
      }),
      employees: employees.map(e => ({
        id: e.id,
        nome: e.nome,
        cargo: e.cargo,
        salario: Number(e.salario || 0),
        taxa_comissao: Number(e.taxa_comissao || 0),
        metodo_pagamento: e.metodo_pagamento,
        conta_bancaria: e.conta_bancaria
      })),
      orders: orders.map(o => {
        // Calcular o lucro real para este pedido
        const orderDetailsForOrder = orderDetails.filter(d => d.order_id === o.order_id)
        const totalProfit = orderDetailsForOrder.reduce((sum, item) => {
          return sum + Number(item.profit || 0)
        }, 0)
        
        return {
          id: o.order_id,
          numero_pedido: o.numero_pedido,
          data_pedido: o.data_pedido,
          status_pedido: o.status_pedido,
          cliente_nome: o.cliente_nome,
          cliente_email: o.cliente_email,
          valor_total: Number(o.valor_total_pedido || 0),
          lucro_total: totalProfit,
          total_fornecedores: o.total_fornecedores,
          total_itens: o.total_itens
        }
      }),
      orderDetails: orderDetails.map(d => ({
        order_id: d.order_id,
        numero_pedido: d.numero_pedido,
        supplier_id: d.supplier_id,
        supplier_name: d.supplier_name,
        product_id: d.product_id,
        product_name: d.product_name,
        quantidade: Number(d.quantidade || 0),
        sale_price: Number(d.sale_price || 0),
        cost_price: Number(d.cost_price || 0),
        valor_total: Number(d.valor_total || 0),
        profit: Number(d.profit || 0),
        payment_status: d.payment_status
      })),
      expenses: expenses.map(e => ({
        id: e.id,
        descricao: e.descricao,
        valor: Number(e.valor || 0),
        data_vencimento: e.data_vencimento,
        status: e.status
      })),
      miscPayments: miscPayments.map(p => ({
        id: p.id,
        recipient_name: p.recipient_name,
        descricao: p.descricao,
        valor: Number(p.valor || 0),
        data_pagamento: p.data_pagamento,
        metodo_pagamento: p.metodo_pagamento,
        status: p.status,
        created_at: p.created_at
      }))
    }

    return NextResponse.json(responseData)
  } catch (error) {
    console.error('❌ Erro na API de pagamentos:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    console.log('📥 Dados recebidos na API:', body)
    
    const { action, data, payment } = body

    if (action === 'register_supplier_payment') {
      // Usar payment diretamente se existir, senão usar data
      const paymentData = payment || data
      
      if (!paymentData) {
        return NextResponse.json({
          success: false,
          error: 'Dados do pagamento não fornecidos'
        }, { status: 400 })
      }

      const {
        supplier_id, supplier_name, amount, payment_date, 
        payment_method, reference, description
      } = paymentData

      console.log('📋 Dados extraídos para pagamento:', {
        supplier_id, supplier_name, amount, payment_date, 
        payment_method, reference, description
      })

      // Registrar o pagamento na tabela supplier_payments
      const result = await executeQuery(
        `INSERT INTO supplier_payments (
          supplier_id, valor, data_pagamento, metodo_pagamento, 
          referencia, descricao, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'paid', NOW())`,
        [supplier_id, amount, payment_date, payment_method, reference, description]
      ) as any

      console.log('✅ Pagamento registrado no banco:', result)

      return NextResponse.json({
        success: true,
        message: 'Pagamento registrado com sucesso',
        data: { 
          id: result.insertId,
          supplier_id,
          supplier_name,
          amount,
          payment_date,
          payment_method,
          reference,
          description
        }
      })

    } else if (action === 'register_misc_payment') {
      // Usar payment diretamente se existir, senão usar data
      const paymentData = payment || data
      
      if (!paymentData) {
        return NextResponse.json({
          success: false,
          error: 'Dados do pagamento não fornecidos'
        }, { status: 400 })
      }

      const {
        recipient_name, amount, payment_date, 
        payment_method, description
      } = paymentData

      console.log('📋 Dados recebidos para pagamento avulso:', {
        recipient_name, amount, payment_date, 
        payment_method, description
      })

      // Registrar o pagamento na tabela misc_payments
      const result = await executeQuery(
        `INSERT INTO misc_payments (
          recipient_name, valor, data_pagamento, metodo_pagamento, 
          descricao, status, created_at
        ) VALUES (?, ?, ?, ?, ?, 'paid', NOW())`,
        [recipient_name, amount, payment_date, payment_method, description]
      ) as any

      console.log('✅ Pagamento avulso registrado no banco:', result)

      return NextResponse.json({
        success: true,
        message: 'Pagamento avulso registrado com sucesso',
        data: { 
          id: result.insertId,
          recipient_name,
          amount,
          payment_date,
          payment_method,
          description
        }
      })

    } else if (action === 'create_supplier') {
      const {
        name, email, phone, address, cnpj, payment_terms
      } = data

      const result = await executeQuery(
        `INSERT INTO suppliers (
          nome, email, telefone, endereco, cnpj, 
          condicoes_pagamento, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'active', NOW())`,
        [name, email, phone, address, cnpj, payment_terms]
      ) as any

      return NextResponse.json({
        success: true,
        message: 'Fornecedor criado com sucesso',
        data: { id: result.insertId }
      })

    } else if (action === 'create_employee') {
      const {
        name, position, salary, commission_rate, payment_method, bank_account
      } = data

      const result = await executeQuery(
        `INSERT INTO employees (
          nome, cargo, salario, taxa_comissao, 
          metodo_pagamento, conta_bancaria, status, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, 'active', NOW())`,
        [name, position, salary, commission_rate, payment_method, bank_account]
      ) as any

      return NextResponse.json({
        success: true,
        message: 'Colaborador criado com sucesso',
        data: { id: result.insertId }
      })

    } else if (action === 'create_product') {
      const {
        name, supplier_id, cost_price, sale_price, stock_quantity
      } = data

      const result = await executeQuery(
        `INSERT INTO products (
           nome, supplier_id, preco_aquisicao, preco_base, 
           estoque_atual, ativo, created_at
          ) VALUES (?, ?, ?, ?, ?, 1, NOW())`,
        [name, supplier_id, cost_price, sale_price, stock_quantity]
      ) as any

      return NextResponse.json({
        success: true,
        message: 'Produto criado com sucesso',
        data: { id: result.insertId }
      })

    } else if (action === 'update_settings') {
      const { settings } = data

      for (const [key, value] of Object.entries(settings)) {
        await executeQuery(
          `INSERT INTO system_settings (chave, valor, categoria) 
           VALUES (?, ?, 'payments') 
           ON DUPLICATE KEY UPDATE valor = ?`,
          [key, value, value]
        )
      }

      return NextResponse.json({
        success: true,
        message: 'Configurações atualizadas com sucesso'
      })

    } else if (action === 'calculate_supplier_payment') {
      const { proforma_id } = data

      // Buscar itens da proforma
      const proformaItems = await executeQuery(
        `SELECT pi.*, p.supplier_id, p.preco_aquisicao, s.nome as fornecedor_nome
         FROM proforma_items pi
         JOIN products p ON pi.product_id = p.id
         JOIN suppliers s ON p.supplier_id = s.id
         WHERE pi.proforma_id = ?`,
        [proforma_id]
      ) as any[]

      // Calcular pagamentos por fornecedor
      const supplierPayments = proformaItems.reduce((acc: any, item: any) => {
        const supplierId = item.supplier_id
        if (!acc[supplierId]) {
          acc[supplierId] = {
            supplier_id: supplierId,
            supplier_name: item.fornecedor_nome,
            total_amount: 0,
            items: []
          }
        }
        
        const itemTotal = item.quantidade * item.preco_aquisicao
        acc[supplierId].total_amount += itemTotal
        acc[supplierId].items.push({
          product_id: item.product_id,
          quantity: item.quantidade,
          cost_price: item.preco_aquisicao,
          total: itemTotal
        })

        return acc
      }, {})

      // Registrar pagamentos automáticos
      for (const [supplierId, payment] of Object.entries(supplierPayments)) {
        await executeQuery(
          `INSERT INTO supplier_payments (
            supplier_id, proforma_id, valor, status, created_at
          ) VALUES (?, ?, ?, 'pending', NOW())`,
          [supplierId, proforma_id, (payment as any).total_amount]
        )
      }

      return NextResponse.json({
        success: true,
        message: 'Pagamentos ao fornecedor calculados automaticamente',
        data: {
          payments: Object.values(supplierPayments)
        }
      })

    }

    return NextResponse.json({
      success: false,
      error: 'Ação não reconhecida'
    }, { status: 400 })

  } catch (error) {
    console.error('Erro ao processar pagamentos:', error)
    return NextResponse.json({
      success: false,
      error: 'Erro interno do servidor'
    }, { status: 500 })
  }
} 