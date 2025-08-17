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
        c.pais as cliente_pais
      FROM orders o
      LEFT JOIN customers c ON o.customer_id = c.id
      WHERE o.numero = ?
      /* FORCE INDEX (PRIMARY) */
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
        cp.id,
        cp.customer_id,
        cp.order_id,
        cp.proforma_id,
        cp.valor_pago,
        cp.origem,
        cp.observacao,
        cp.data_pagamento,
        c.nome as cliente_nome
      FROM customer_payments cp
      LEFT JOIN customers c ON cp.customer_id = c.id
      WHERE cp.order_id = ?
      ORDER BY cp.data_pagamento DESC
    `
    
    const payments = await executeQuery(paymentsQuery, [order.id]) as any[]

    // SEMPRE usar os valores gravados do pedido (congelados no momento da criação)
    // Não recalcular preços baseado em regras atuais do cliente
    const itemsQuery = `
      SELECT SUM(valor_total) as total_itens
      FROM order_items 
      WHERE order_id = ?
    `;
    const itemsResult = await executeQuery(itemsQuery, [order.id]) as any[];
    const itemsTotal = Number(itemsResult[0]?.total_itens || 0);

    const servicesQuery = `
      SELECT SUM(valor * quantidade) as total_servicos
      FROM order_services 
      WHERE order_id = ?
    `;
    const servicesResult = await executeQuery(servicesQuery, [order.id]) as any[];
    const servicesTotal = Number(servicesResult[0]?.total_servicos || 0);

    const calculatedTotal = itemsTotal + servicesTotal;

    // Calcular total pago
    const totalPaid = payments.reduce((sum, payment) => sum + Number(payment.valor_pago || 0), 0)
    const remainingAmount = Math.max(0, calculatedTotal - totalPaid)

    // Buscar proforma vinculada (se houver)
    const proformaQuery = `
      SELECT p.*, p.created_at
      FROM proforma_invoices p
      WHERE p.order_id = ?
      ORDER BY p.data_emissao DESC
      LIMIT 1
    `
    
    const proformas = await executeQuery(proformaQuery, [order.id]) as any[]
    const proforma = proformas.length > 0 ? proformas[0] : null
    
    console.log('Proformas encontradas:', proformas.length)
    console.log('Proforma:', proforma)
    
    // Extrair data da proforma usando created_at se data_emissao estiver vazia
    let proformaData: any = null
    if (proforma) {
      let dataEmissao = proforma.data_emissao
      
      // Se a data_emissao está vazia ou inválida, usar created_at
      if (!dataEmissao || 
          dataEmissao === '0000-00-00' || 
          dataEmissao === '0000-00-00 00:00:00' || 
          dataEmissao === null ||
          dataEmissao === 'Invalid Date' ||
          new Date(dataEmissao).toString() === 'Invalid Date') {
        dataEmissao = proforma.created_at
      }
      
      // Extrair dados do exportador do snapshot_json
      let exporterData: any = null
      if (proforma.snapshot_json) {
        try {
          const snapshot = JSON.parse(proforma.snapshot_json)
          if (snapshot.exporter || snapshot.exportador || snapshot.empresa) {
            exporterData = {
              nome: snapshot.exporter?.nome || snapshot.exportador?.nome || snapshot.empresa?.nome || snapshot.exporter?.nome_empresa || snapshot.exportador?.nome_empresa || snapshot.empresa?.nome_empresa || 'Exportador',
              email: snapshot.exporter?.email || snapshot.exportador?.email || snapshot.empresa?.email || 'contato@exportador.com',
              telefone: snapshot.exporter?.telefone || snapshot.exportador?.telefone || snapshot.empresa?.telefone || '+55 92 99999-9999',
              endereco: snapshot.exporter?.endereco || snapshot.exportador?.endereco || snapshot.empresa?.endereco || 'Endereço do Exportador',
              cidade: snapshot.exporter?.cidade || snapshot.exportador?.cidade || snapshot.empresa?.cidade || '',
              estado: snapshot.exporter?.estado || snapshot.exportador?.estado || snapshot.empresa?.estado || '',
              pais: snapshot.exporter?.pais || snapshot.exportador?.pais || snapshot.empresa?.pais || 'Brasil'
            }
          }
        } catch (error) {
          console.error('Erro ao parsear snapshot_json:', error)
        }
      }
      
      // Calcular valor total da proforma (soma de itens + serviços)
      const proformaItemsQuery = `
        SELECT SUM(valor_total) as total_itens
        FROM proforma_items 
        WHERE proforma_id = ?
      `
      const proformaItemsResult = await executeQuery(proformaItemsQuery, [proforma.id]) as any[]
      const proformaItemsTotal = Number(proformaItemsResult[0]?.total_itens || 0)

      const proformaServicesQuery = `
        SELECT SUM(valor_total) as total_servicos
        FROM proforma_services 
        WHERE proforma_id = ?
      `
      const proformaServicesResult = await executeQuery(proformaServicesQuery, [proforma.id]) as any[]
      const proformaServicesTotal = Number(proformaServicesResult[0]?.total_servicos || 0)

      const proformaTotal = proformaItemsTotal + proformaServicesTotal
      
      console.log('Valores da proforma:')
      console.log('- Items total:', proformaItemsTotal)
      console.log('- Services total:', proformaServicesTotal)
      console.log('- Total calculado:', proformaTotal)

      proformaData = {
        id: proforma.id,
        numero: proforma.numero,
        data_emissao: dataEmissao,
        subtotal: proformaTotal, // Usar valor calculado em vez do campo da tabela
        exporter: exporterData
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        id: order.id,
        numero: order.numero,
        customer_id: order.customer_id,
        cliente_nome: order.cliente_nome,
        cliente_email: order.cliente_email,
        cliente_telefone: order.cliente_telefone,
        cliente_endereco: order.cliente_endereco,
        cliente_cidade: order.cliente_cidade,
        cliente_estado: order.cliente_estado,
        cliente_pais: order.cliente_pais,
        data_pedido: order.data_pedido,
        valor_total: calculatedTotal,
        moeda: order.moeda,
        status_pedido: order.status_pedido,
        status_finalizado: order.status_finalizado,
        observacoes: order.observacoes,
        proforma: proformaData,
        payments: payments,
        totalPaid: totalPaid,
        remainingAmount: remainingAmount,
        status: remainingAmount <= 0 ? 'pago' : totalPaid > 0 ? 'parcial' : 'pendente'
      }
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