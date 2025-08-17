import { NextResponse } from "next/server";
import { query } from "@/lib/database";

export async function GET() {
  try {
    console.log("=== API: Serviços dos Pedidos ===");

    // Buscar todos os serviços de todos os pedidos
    const servicesQuery = `
      SELECT 
        os.id,
        os.order_id,
        os.nome as service_name,
        os.valor,
        os.quantidade,
        (os.valor * os.quantidade) as total_value,
        os.created_at,
        o.numero as order_number,
        o.data_pedido,
        c.nome as customer_name,
        o.status_pedido
      FROM order_services os
      JOIN orders o ON os.order_id = o.id
      JOIN customers c ON o.customer_id = c.id
      ORDER BY os.created_at DESC
    `;

    const services = await query(servicesQuery) as any[];

    // Calcular totais
    const totalServices = services.length;
    const totalValue = services.reduce((sum, service) => sum + service.total_value, 0);
    
    // Agrupar por tipo de serviço
    const servicesByType = services.reduce((acc, service) => {
      const serviceName = service.service_name;
      if (!acc[serviceName]) {
        acc[serviceName] = {
          name: serviceName,
          count: 0,
          totalValue: 0,
          orders: []
        };
      }
      acc[serviceName].count++;
      acc[serviceName].totalValue += service.total_value;
      acc[serviceName].orders.push({
        orderId: service.order_id,
        orderNumber: service.order_number,
        customerName: service.customer_name,
        value: service.total_value,
        date: service.data_pedido
      });
      return acc;
    }, {} as any);

    // Converter para array e ordenar por valor total
    const servicesSummary = Object.values(servicesByType).sort((a: any, b: any) => b.totalValue - a.totalValue);

    return NextResponse.json({
      success: true,
      data: {
        services: services,
        summary: {
          totalServices: totalServices,
          totalValue: totalValue,
          servicesByType: servicesSummary
        }
      }
    });

  } catch (error) {
    console.error("Erro ao buscar dados de serviços:", error);
    return NextResponse.json(
      { success: false, error: "Erro ao buscar dados de serviços" },
      { status: 500 }
    );
  }
}
