import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/database'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 Buscando dados de serviços para o dashboard...')

    // Query para buscar todos os serviços com informações dos pedidos
    const servicesQuery = `
      SELECT
        os.id,
        os.order_id,
        os.nome as service_name,
        os.valor,
        os.quantidade,
        (os.valor * os.quantidade) as total_value,
        o.numero as order_number,
        o.data_pedido,
        c.nome as customer_name,
        o.status_pedido,
        CASE 
          WHEN sp.id IS NOT NULL THEN 'paid'
          ELSE 'pending'
        END as payment_status
      FROM order_services os
      JOIN orders o ON os.order_id = o.id
      JOIN customers c ON o.customer_id = c.id
      LEFT JOIN proforma_services ps ON os.nome = ps.descricao
      LEFT JOIN service_payments sp ON ps.id = sp.service_id AND sp.status = 'paid'
      ORDER BY o.data_pedido DESC
    `

    // Query para calcular totais
    const totalsQuery = `
      SELECT 
        COUNT(*) as total_services,
        SUM(os.valor * os.quantidade) as total_value,
        SUM(CASE WHEN sp.id IS NOT NULL THEN os.valor * os.quantidade ELSE 0 END) as total_paid,
        SUM(CASE WHEN sp.id IS NULL THEN os.valor * os.quantidade ELSE 0 END) as total_pending
      FROM order_services os
      JOIN orders o ON os.order_id = o.id
      LEFT JOIN proforma_services ps ON os.nome = ps.descricao
      LEFT JOIN service_payments sp ON ps.id = sp.service_id AND sp.status = 'paid'
    `

    const [services, totals] = await Promise.all([
      query(servicesQuery),
      query(totalsQuery)
    ])
    
    console.log(`✅ Encontrados ${services.length} serviços`)
    console.log(`💰 Valor total dos serviços: R$ ${totals[0]?.total_value || 0}`)
    console.log(`💰 Valor pago: R$ ${totals[0]?.total_paid || 0}`)
    console.log(`💰 Valor pendente: R$ ${totals[0]?.total_pending || 0}`)
    
    return NextResponse.json({
      services,
      summary: {
        totalServices: totals[0]?.total_services || 0,
        totalValue: totals[0]?.total_value || 0,
        totalPaid: totals[0]?.total_paid || 0,
        totalPending: totals[0]?.total_pending || 0
      }
    })
  } catch (error) {
    console.error('❌ Erro ao buscar dados de serviços:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('📥 Dados recebidos na API de serviços:', body)
    
    const { action, payment } = body

    if (action === 'register_service_payment') {
      if (!payment) {
        return NextResponse.json({
          success: false,
          error: 'Dados do pagamento não fornecidos'
        }, { status: 400 })
      }

      const {
        service_id, service_name, amount, payment_date, 
        payment_method, reference, description
      } = payment

      console.log('📋 Dados extraídos para pagamento de serviço:', {
        service_id, service_name, amount, payment_date, 
        payment_method, reference, description
      })
      
      // Validar se todos os campos obrigatórios estão presentes
      if (!service_id || !service_name || !amount || !payment_date || !payment_method) {
        console.error('❌ Campos obrigatórios ausentes:', {
          service_id: !!service_id,
          service_name: !!service_name,
          amount: !!amount,
          payment_date: !!payment_date,
          payment_method: !!payment_method
        })
        return NextResponse.json({
          success: false,
          error: 'Campos obrigatórios ausentes'
        }, { status: 400 })
      }

      // Verificar se o serviço existe na tabela order_services
      const serviceExists = await query(
        `SELECT os.id, os.order_id, os.nome, os.valor, os.quantidade, o.numero as order_number 
         FROM order_services os 
         JOIN orders o ON os.order_id = o.id 
         WHERE os.id = ?`,
        [service_id]
      ) as any[]

      if (!serviceExists || serviceExists.length === 0) {
        console.error('❌ Serviço não encontrado:', service_id)
        return NextResponse.json({
          success: false,
          error: 'Serviço não encontrado'
        }, { status: 404 })
      }

      const service = serviceExists[0]
      console.log('✅ Serviço encontrado:', service)

      // Buscar um ID válido de proforma_services ou criar um registro temporário
      let proformaServiceId = null
      
      // Primeiro, tentar encontrar um registro existente em proforma_services
      const existingProformaService = await query(
        `SELECT id FROM proforma_services WHERE descricao = ? LIMIT 1`,
        [service_name]
      ) as any[]
      
      if (existingProformaService && existingProformaService.length > 0) {
        proformaServiceId = existingProformaService[0].id
        console.log('✅ Usando proforma_service existente:', proformaServiceId)
      } else {
        // Se não existir, buscar o primeiro registro ou usar um valor padrão
        const firstProformaService = await query(
          `SELECT id FROM proforma_services LIMIT 1`
        ) as any[]
        
        if (firstProformaService && firstProformaService.length > 0) {
          proformaServiceId = firstProformaService[0].id
          console.log('✅ Usando primeiro proforma_service:', proformaServiceId)
        } else {
          // Se não houver nenhum registro em proforma_services, usar ID 1
          proformaServiceId = 1
          console.log('⚠️ Usando ID padrão para proforma_service:', proformaServiceId)
        }
      }

      console.log('🔍 Usando proforma_service_id:', proformaServiceId)

      // Verificar se já existe pagamento para este serviço específico
      const existingPayment = await query(
        `SELECT id FROM service_payments WHERE service_id = ? AND status = 'paid'`,
        [proformaServiceId]
      ) as any[]

      if (existingPayment && existingPayment.length > 0) {
        console.error('❌ Pagamento já registrado para este serviço:', service_name, 'do pedido:', service.order_number)
        return NextResponse.json({
          success: false,
          error: 'Este serviço já foi pago anteriormente'
        }, { status: 400 })
      }

      console.log('✅ Nenhum pagamento existente encontrado, prosseguindo...')

      try {
        // Usar a data atual do servidor para garantir consistência
        const currentDate = new Date().toISOString().split('T')[0]
        console.log('📅 Data do pagamento:', { 
          received: payment_date, 
          server: currentDate,
          now: new Date().toISOString()
        })
        
        // Registrar o pagamento na tabela service_payments
        const result = await query(
          `INSERT INTO service_payments (
            service_id, amount, payment_date, payment_method, 
            reference, description, status, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, 'paid', NOW())`,
          [
            proformaServiceId, 
            amount, 
            currentDate, // Usar data do servidor
            payment_method, 
            reference || service.order_number || '', 
            description || ''
          ]
        ) as any

        console.log('✅ Pagamento de serviço registrado no banco:', result)

        return NextResponse.json({
          success: true,
          message: 'Pagamento de serviço registrado com sucesso',
          data: { 
            id: result.insertId,
            service_id: proformaServiceId,
            service_name,
            amount,
            payment_date,
            payment_method,
            reference: service.order_number,
            description
          }
        })
      } catch (sqlError) {
        console.error('❌ Erro SQL ao inserir pagamento:', sqlError)
        return NextResponse.json({
          success: false,
          error: `Erro ao registrar pagamento: ${sqlError.message || 'Erro desconhecido'}`
        }, { status: 500 })
      }
    }

    return NextResponse.json({
      success: false,
      error: 'Ação não reconhecida'
    }, { status: 400 })

  } catch (error) {
    console.error('❌ Erro ao processar pagamento de serviço:', error)
    return NextResponse.json({
      success: false,
      error: 'Erro interno do servidor'
    }, { status: 500 })
  }
}
