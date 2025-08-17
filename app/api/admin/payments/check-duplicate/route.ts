import { NextRequest, NextResponse } from "next/server"
import { executeQuery } from "@/lib/database"

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()
    const { customerId, orderId, valorPago, dataPagamento } = data

    if (!customerId || !orderId || !valorPago) {
      return NextResponse.json({ 
        success: false, 
        error: "Dados obrigatórios não fornecidos" 
      }, { status: 400 })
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

    const duplicates = await executeQuery(checkQuery, [customerId, orderId, valorPago]) as any[]

    if (duplicates && duplicates.length > 0) {
      return NextResponse.json({
        success: true,
        isDuplicate: true,
        duplicatePayment: duplicates[0],
        message: "Pagamento similar encontrado nos últimos 5 minutos"
      })
    }

    return NextResponse.json({
      success: true,
      isDuplicate: false,
      message: "Nenhum pagamento duplicado encontrado"
    })

  } catch (error) {
    console.error("Erro ao verificar duplicatas:", error)
    return NextResponse.json({ 
      success: false, 
      error: "Erro ao verificar duplicatas", 
      details: error instanceof Error ? error.message : error 
    }, { status: 500 })
  }
} 