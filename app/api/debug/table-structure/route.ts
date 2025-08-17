import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/database'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 Verificando estrutura da tabela order_services...')

    // Verificar se a tabela existe
    const tableExistsQuery = `
      SELECT COUNT(*) as count 
      FROM information_schema.tables 
      WHERE table_schema = 'inovalog_db' 
      AND table_name = 'order_services'
    `
    const tableExists = await query(tableExistsQuery)
    console.log('Tabela order_services existe:', tableExists)

    // Verificar estrutura da tabela
    const structureQuery = `DESCRIBE order_services`
    const structure = await query(structureQuery)
    console.log('Estrutura da tabela:', structure)

    // Verificar dados da tabela
    const dataQuery = `SELECT * FROM order_services LIMIT 5`
    const data = await query(dataQuery)
    console.log('Dados da tabela:', data)

    return NextResponse.json({
      tableExists,
      structure,
      data,
      count: Array.isArray(data) ? data.length : 0
    })
  } catch (error) {
    console.error('❌ Erro ao verificar tabela:', error)
    return NextResponse.json(
      { error: 'Erro interno do servidor', details: error },
      { status: 500 }
    )
  }
}
