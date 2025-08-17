import { NextResponse } from "next/server"
import { query } from "@/lib/database"

export async function GET() {
  try {
    console.log("=== API: DRE Settings ===")

    // Buscar relatórios DRE
    const dreReportsQuery = `
      SELECT 
        id,
        nome,
        periodo,
        tipo,
        status,
        receita,
        despesas,
        lucro,
        margem,
        created_at,
        updated_at
      FROM dre_reports
      ORDER BY created_at DESC
    `

    const dreReports = await query(dreReportsQuery) as any[]

    // Buscar configurações DRE
    const settingsQuery = `
      SELECT 
        chave,
        valor,
        tipo
      FROM system_settings
      WHERE categoria = 'dre'
    `

    const settings = await query(settingsQuery) as any[]

    // Calcular estatísticas
    const stats = {
      totalReports: dreReports.length,
      completedReports: dreReports.filter((r: any) => r.status === 'completed').length,
      totalRevenue: dreReports.reduce((sum: number, r: any) => sum + (r.receita || 0), 0),
      totalProfit: dreReports.reduce((sum: number, r: any) => sum + (r.lucro || 0), 0),
      averageMargin: dreReports.length > 0 
        ? dreReports.reduce((sum: number, r: any) => sum + (r.margem || 0), 0) / dreReports.length 
        : 0
    }

    return NextResponse.json({
      success: true,
      data: {
        reports: dreReports,
        settings: settings,
        stats: stats
      }
    })

  } catch (error) {
    console.error("Erro ao buscar configurações DRE:", error)
    return NextResponse.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    const body = await request.json()
    const { action, data } = body

    console.log("=== API: DRE Settings POST ===")
    console.log("Action:", action)
    console.log("Data:", data)

    switch (action) {
      case 'create_report':
        // Criar novo relatório DRE
        const createQuery = `
          INSERT INTO dre_reports (
            nome, periodo, tipo, status, receita, despesas, lucro, margem, created_at
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())
        `
        
        const createResult = await query(createQuery, [
          data.nome,
          data.periodo,
          data.tipo,
          data.status || 'draft',
          data.receita || 0,
          data.despesas || 0,
          data.lucro || 0,
          data.margem || 0
        ])

        return NextResponse.json({
          success: true,
          message: "Relatório DRE criado com sucesso",
          data: { id: (createResult as any).insertId }
        })

      case 'update_report':
        // Atualizar relatório DRE
        const updateQuery = `
          UPDATE dre_reports 
          SET nome = ?, periodo = ?, tipo = ?, status = ?, 
              receita = ?, despesas = ?, lucro = ?, margem = ?, updated_at = NOW()
          WHERE id = ?
        `
        
        await query(updateQuery, [
          data.nome,
          data.periodo,
          data.tipo,
          data.status,
          data.receita,
          data.despesas,
          data.lucro,
          data.margem,
          data.id
        ])

        return NextResponse.json({
          success: true,
          message: "Relatório DRE atualizado com sucesso"
        })

      case 'delete_report':
        // Excluir relatório DRE
        const deleteQuery = `DELETE FROM dre_reports WHERE id = ?`
        await query(deleteQuery, [data.id])

        return NextResponse.json({
          success: true,
          message: "Relatório DRE excluído com sucesso"
        })

      case 'update_settings':
        // Atualizar configurações DRE
        for (const [key, value] of Object.entries(data)) {
          const upsertQuery = `
            INSERT INTO system_settings (chave, valor, tipo, categoria) 
            VALUES (?, ?, 'string', 'dre')
            ON DUPLICATE KEY UPDATE valor = ?
          `
          await query(upsertQuery, [key, value, value])
        }

        return NextResponse.json({
          success: true,
          message: "Configurações DRE atualizadas com sucesso"
        })

      default:
        return NextResponse.json(
          { success: false, error: "Ação não reconhecida" },
          { status: 400 }
        )
    }

  } catch (error) {
    console.error("Erro ao processar requisição DRE:", error)
    return NextResponse.json(
      { success: false, error: "Erro interno do servidor" },
      { status: 500 }
    )
  }
} 