import { NextResponse } from "next/server"
import { query } from "@/lib/database"

export async function GET() {
  try {
    // Contar categorias
    const categoriesResult = await query("SELECT COUNT(*) as count FROM product_categories WHERE ativo = 1")
    const categoriesCount = (categoriesResult as any[])[0]?.count || 0

    // Contar grupos
    const groupsResult = await query("SELECT COUNT(*) as count FROM product_groups WHERE ativo = 1")
    const groupsCount = (groupsResult as any[])[0]?.count || 0

    // Contar subgrupos
    const subgroupsResult = await query("SELECT COUNT(*) as count FROM product_subgroups WHERE ativo = 1")
    const subgroupsCount = (subgroupsResult as any[])[0]?.count || 0

    // Contar produtos
    const productsResult = await query("SELECT COUNT(*) as count FROM products WHERE ativo = 1")
    const productsCount = (productsResult as any[])[0]?.count || 0

    // Contar exportadores
    const exportersResult = await query("SELECT COUNT(*) as count FROM exporters WHERE ativo = 1")
    const exportersCount = (exportersResult as any[])[0]?.count || 0

    // Contar fornecedores
    const suppliersResult = await query("SELECT COUNT(*) as count FROM suppliers WHERE ativo = 1")
    const suppliersCount = (suppliersResult as any[])[0]?.count || 0

    // Contar clientes
    const customersResult = await query("SELECT COUNT(*) as count FROM customers WHERE ativo = 1")
    const customersCount = (customersResult as any[])[0]?.count || 0

    // Contar tipos de pagamento
    const paymentTypesResult = await query("SELECT COUNT(*) as count FROM payment_types WHERE ativo = 1")
    const paymentTypesCount = (paymentTypesResult as any[])[0]?.count || 0

    return NextResponse.json({
      success: true,
      data: {
        categories: categoriesCount,
        groups: groupsCount,
        subgroups: subgroupsCount,
        products: productsCount,
        exporters: exportersCount,
        suppliers: suppliersCount,
        customers: customersCount,
        paymentTypes: paymentTypesCount,
        totalItems: categoriesCount + groupsCount + subgroupsCount,
        configurationPercentage: 0,
      },
    })
  } catch (error) {
    console.error("Erro ao buscar contadores:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Erro ao buscar contadores do dashboard",
        details: error instanceof Error ? error.message : "Erro desconhecido",
      },
      { status: 500 },
    )
  }
}
