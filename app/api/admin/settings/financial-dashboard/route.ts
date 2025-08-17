import { NextResponse } from "next/server"
import { query } from "@/lib/database"

export async function GET() {
  try {
    console.log('💰 Debug: Iniciando busca de dados do dashboard financeiro...')
    
    // 1. BUSCAR PEDIDOS E RECEITA TOTAL
    const orders = await query(
      `SELECT 
        o.id as order_id,
        CONCAT('PED-', YEAR(o.data_pedido), '-', LPAD(o.id, 4, '0')) as numero_pedido,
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
       WHERE o.status_pedido IN ('aprovado', 'em_producao', 'enviado', 'entregue', 'aguardando_proforma', 'proforma_disponivel')
       GROUP BY o.id, o.data_pedido, o.status_pedido, c.nome, c.email
       ORDER BY o.data_pedido DESC`
    ) as any[]
    
    console.log('💰 Debug: Pedidos encontrados:', orders.length)
    
    // 2. BUSCAR DETALHES DOS PRODUTOS (CUSTOS E LUCROS)
    let orderDetails: any[] = []
    if (orders.length > 0) {
      orderDetails = await query(
        `SELECT 
          o.id as order_id,
          CONCAT('PED-', YEAR(o.data_pedido), '-', LPAD(o.id, 4, '0')) as numero_pedido,
          s.id as supplier_id,
          s.nome_empresa as supplier_name,
          p.id as product_id,
          p.nome as product_name,
          oi.quantidade,
          oi.preco_unitario as sale_price,
          p.preco_aquisicao as cost_price,
          oi.valor_total,
          (oi.valor_total - (p.preco_aquisicao * oi.quantidade)) as profit,
          CASE 
            WHEN sp.id IS NOT NULL THEN 'paid'
            ELSE 'pending'
          END as payment_status
         FROM orders o
         JOIN order_items oi ON o.id = oi.order_id
         JOIN products p ON oi.product_id = p.id
         JOIN suppliers s ON p.supplier_id = s.id
         LEFT JOIN supplier_payments sp ON s.id = sp.supplier_id AND sp.status = 'paid'
         WHERE o.status_pedido IN ('aprovado', 'em_producao', 'enviado', 'entregue', 'aguardando_proforma', 'proforma_disponivel')
         ORDER BY o.data_pedido DESC, s.nome_empresa, p.nome`
      ) as any[]
    }
    
    // 3. BUSCAR SERVIÇOS DAS PROFORMAS
    const services = await query(
      `SELECT 
        ps.id,
        ps.proforma_id,
        ps.codigo as service_name,
        ps.descricao as service_description,
        ps.preco_unitario as unit_price,
        ps.quantidade as quantity,
        ps.valor_total as total_value,
        'active' as status,
        CONCAT('PI-', YEAR(CURDATE()), '-', LPAD(p.id, 4, '0')) as numero_proforma,
        o.id as order_id,
        CONCAT('PED-', YEAR(o.data_pedido), '-', LPAD(o.id, 4, '0')) as numero_pedido
       FROM proforma_services ps
       JOIN proforma_invoices p ON ps.proforma_id = p.id
       JOIN orders o ON p.order_id = o.id
       WHERE o.status_pedido IN ('aprovado', 'em_producao', 'enviado', 'entregue', 'aguardando_proforma', 'proforma_disponivel')
       ORDER BY p.data_emissao DESC`
    ) as any[]
    
    console.log('💰 Debug: Serviços encontrados:', services.length)
    
    // 4. BUSCAR PAGAMENTOS DE CLIENTES (CAIXA) - Incluindo créditos
    const customerPayments = await query(
      `SELECT 
        cp.id,
        cp.customer_id,
        cp.order_id,
        cp.valor_pago as amount,
        cp.data_pagamento as payment_date,
        cp.origem as payment_method,
        cp.status,
        cp.tipo_pagamento as payment_type,
        c.nome as customer_name,
        CONCAT('PED-', YEAR(o.data_pedido), '-', LPAD(o.id, 4, '0')) as numero_pedido
       FROM customer_payments cp
       JOIN customers c ON cp.customer_id = c.id
       LEFT JOIN orders o ON cp.order_id = o.id
       WHERE cp.status = 'paid'
       ORDER BY cp.data_pagamento DESC`
    ) as any[]
    
    console.log('💰 Debug: Pagamentos de clientes encontrados:', customerPayments.length)
    
    // 5. BUSCAR PAGAMENTOS A FORNECEDORES
    const supplierPayments = await query(
      `SELECT 
        sp.id,
        sp.supplier_id,
        sp.valor as amount,
        sp.data_pagamento as payment_date,
        sp.metodo_pagamento as payment_method,
        sp.status,
        s.nome_empresa as supplier_name
       FROM supplier_payments sp
       JOIN suppliers s ON sp.supplier_id = s.id
       WHERE sp.status = 'paid'
       ORDER BY sp.data_pagamento DESC`
    ) as any[]
    
    // 6. BUSCAR PAGAMENTOS DE SERVIÇOS
    const servicePayments = await query(
      `SELECT 
        sps.id,
        sps.service_id,
        sps.amount,
        sps.payment_date,
        sps.payment_method,
        sps.status,
        ps.codigo as service_name
       FROM service_payments sps
       JOIN proforma_services ps ON sps.service_id = ps.id
       WHERE sps.status = 'paid'
       ORDER BY sps.payment_date DESC`
    ) as any[]
    
    // 7. CALCULAR MÉTRICAS FINANCEIRAS
    
    // Receita Total (Valores dos pedidos + valores dos serviços)
    const totalOrderRevenue = orders.reduce((sum, order) => {
      return sum + Number(order.valor_total_pedido || 0)
    }, 0)
    
    const totalServiceRevenue = services.reduce((sum, service) => {
      return sum + Number(service.total_value || 0)
    }, 0)
    
    const totalRevenue = totalOrderRevenue + totalServiceRevenue
    
    // Custo Total dos Produtos
    const totalProductCost = orderDetails.reduce((sum, item) => {
      return sum + (Number(item.cost_price || 0) * Number(item.quantidade || 0))
    }, 0)
    
    // Custo Total dos Serviços
    const totalServiceCost = services.reduce((sum, service) => {
      return sum + Number(service.total_value || 0)
    }, 0)
    
    // Lucro Bruto (Receita - Custo dos Produtos)
    const grossProfit = totalRevenue - totalProductCost
    
    // Despesas Totais (Pagamentos a fornecedores + serviços)
    const totalSupplierPayments = supplierPayments.reduce((sum, payment) => {
      return sum + Number(payment.amount || 0)
    }, 0)
    
    const totalServicePayments = servicePayments.reduce((sum, payment) => {
      return sum + Number(payment.amount || 0)
    }, 0)
    
    const totalExpenses = totalSupplierPayments + totalServicePayments
    
    // Lucro Real (Lucro Bruto - Despesas)
    const netProfit = grossProfit - totalExpenses
    
    // Total em Caixa (Pagamentos reais dos clientes + créditos)
    const totalCustomerPayments = customerPayments.reduce((sum, payment) => {
      return sum + Number(payment.amount || 0)
    }, 0)
    
    // Caixa Disponível (Pagamentos reais dos clientes - Despesas Pagas)
    const availableCash = totalCustomerPayments - totalExpenses
    
    // Valores Pendentes
    const pendingSupplierPayments = orderDetails.reduce((sum, item) => {
      const paidAmount = supplierPayments
        .filter(sp => sp.supplier_id === item.supplier_id)
        .reduce((paidSum, payment) => paidSum + Number(payment.amount || 0), 0)
      const costToPay = Number(item.cost_price || 0) * Number(item.quantidade || 0)
      return sum + Math.max(0, costToPay - paidAmount)
    }, 0)
    
    const pendingServicePayments = services.reduce((sum, service) => {
      const paidAmount = servicePayments
        .filter(sp => sp.service_id === service.id)
        .reduce((paidSum, payment) => paidSum + Number(payment.amount || 0), 0)
      return sum + Math.max(0, Number(service.total_value || 0) - paidAmount)
    }, 0)
    
    const totalPendingPayments = pendingSupplierPayments + pendingServicePayments
    
    console.log('💰 Debug: Métricas calculadas:')
    console.log('   - Receita Total Pedidos:', totalOrderRevenue)
    console.log('   - Receita Total Serviços:', totalServiceRevenue)
    console.log('   - Receita Total Geral:', totalRevenue)
    console.log('   - Custo Produtos:', totalProductCost)
    console.log('   - Custo Serviços:', totalServiceCost)
    console.log('   - Lucro Bruto:', grossProfit)
    console.log('   - Despesas Totais:', totalExpenses)
    console.log('   - Lucro Real:', netProfit)
    console.log('   - Pagamentos Reais dos Clientes:', totalCustomerPayments)
    console.log('   - Total em Caixa:', availableCash)
    console.log('   - Pagamentos Pendentes:', totalPendingPayments)
    
    const responseData = {
      // Métricas Principais
      metrics: {
        totalRevenue,           // Receita Total
        grossProfit,           // Lucro Bruto
        netProfit,             // Lucro Real
        availableCash,         // Caixa Disponível
        totalExpenses,         // Despesas Totais
        totalPendingPayments,  // Pagamentos Pendentes
        totalOrders: orders.length,
        totalServices: services.length
      },
      
      // Dados Detalhados
      orders: orders.map(o => ({
        id: o.order_id,
        numero_pedido: o.numero_pedido,
        data_pedido: o.data_pedido,
        status_pedido: o.status_pedido,
        cliente_nome: o.cliente_nome,
        cliente_email: o.cliente_email,
        valor_total: Number(o.valor_total_pedido || 0),
        total_fornecedores: o.total_fornecedores,
        total_itens: o.total_itens
      })),
      
      services: services.map(s => ({
        id: s.id,
        proforma_id: s.proforma_id,
        service_name: s.service_name,
        service_description: s.service_description,
        unit_price: Number(s.unit_price || 0),
        quantity: Number(s.quantity || 0),
        total_value: Number(s.total_value || 0),
        status: s.status,
        numero_proforma: s.numero_proforma,
        numero_pedido: s.numero_pedido
      })),
      
      customerPayments: customerPayments.map(cp => ({
        id: cp.id,
        customer_id: cp.customer_id,
        order_id: cp.order_id,
        amount: Number(cp.amount || 0),
        payment_date: cp.payment_date,
        payment_method: cp.payment_method,
        status: cp.status,
        customer_name: cp.customer_name,
        numero_pedido: cp.numero_pedido
      })),
      
      supplierPayments: supplierPayments.map(sp => ({
        id: sp.id,
        supplier_id: sp.supplier_id,
        amount: Number(sp.amount || 0),
        payment_date: sp.payment_date,
        payment_method: sp.payment_method,
        status: sp.status,
        supplier_name: sp.supplier_name
      })),
      
      servicePayments: servicePayments.map(sp => ({
        id: sp.id,
        service_id: sp.service_id,
        amount: Number(sp.amount || 0),
        payment_date: sp.payment_date,
        payment_method: sp.payment_method,
        status: sp.status,
        service_name: sp.service_name
      })),
      
      // Resumo por Categoria
      summary: {
        revenue: {
          total: totalRevenue,
          customerPayments: customerPayments.length,
          totalOrders: orders.length,
          totalServices: services.length,
          averagePayment: (orders.length + services.length) > 0 ? totalRevenue / (orders.length + services.length) : 0
        },
        expenses: {
          suppliers: totalSupplierPayments,
          services: totalServicePayments,
          total: totalExpenses
        },
        pending: {
          suppliers: pendingSupplierPayments,
          services: pendingServicePayments,
          total: totalPendingPayments
        }
      }
    }
    
    return NextResponse.json(responseData)
  } catch (error) {
    console.error('❌ Erro na API do dashboard financeiro:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
} 