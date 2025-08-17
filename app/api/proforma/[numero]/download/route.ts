import { NextRequest, NextResponse } from "next/server";
import { executeQuery } from "@/lib/database";

export async function GET(req: NextRequest, context: { params: Promise<{ numero: string }> }) {
  try {
    const { numero } = await context.params;
    
    // Buscar proforma pelo número
    const proformaRows = await executeQuery(
      `SELECT * FROM proforma_invoices WHERE numero = ? LIMIT 1`,
      [numero]
    );
    
    if (!Array.isArray(proformaRows) || proformaRows.length === 0) {
      return NextResponse.json({ success: false, error: "Proforma não encontrada" }, { status: 404 });
    }
    
    const proforma = (proformaRows as any[])[0];
    
    // Buscar dados do exportador
    let exporter: any = null;
    if (proforma.exporter_id) {
      const exporterRows = await executeQuery(
        `SELECT * FROM exporters WHERE id = ? LIMIT 1`,
        [proforma.exporter_id]
      );
      if (Array.isArray(exporterRows) && exporterRows.length > 0) {
        exporter = exporterRows[0];
        
        // Buscar dados bancários do exportador
        const bankDetailsRows = await executeQuery(
          "SELECT * FROM exporter_bank_details WHERE exporter_id = ? AND ativo = 1 LIMIT 1",
          [proforma.exporter_id]
        );
        
        if (Array.isArray(bankDetailsRows) && bankDetailsRows.length > 0) {
          exporter.bank_details = bankDetailsRows[0];
        }
      }
    }
    
    // Buscar dados das condições comerciais
    let incoterm: any = null;
    if (proforma.incoterm_id) {
      const incotermRows = await executeQuery(
        `SELECT * FROM incoterms WHERE id = ? LIMIT 1`,
        [proforma.incoterm_id]
      );
      if (Array.isArray(incotermRows) && incotermRows.length > 0) {
        incoterm = incotermRows[0];
      }
    }
    
    let paymentType: any = null;
    if (proforma.payment_type_id) {
      const paymentTypeRows = await executeQuery(
        `SELECT * FROM payment_types WHERE id = ? LIMIT 1`,
        [proforma.payment_type_id]
      );
      if (Array.isArray(paymentTypeRows) && paymentTypeRows.length > 0) {
        paymentType = paymentTypeRows[0];
      }
    }
    
    let shippingPort: any = null;
    if (proforma.shipping_port_id) {
      const shippingPortRows = await executeQuery(
        `SELECT * FROM shipping_ports WHERE id = ? LIMIT 1`,
        [proforma.shipping_port_id]
      );
      if (Array.isArray(shippingPortRows) && shippingPortRows.length > 0) {
        shippingPort = shippingPortRows[0];
      }
    }
    
    let deliveryCondition: any = null;
    if (proforma.delivery_condition_id) {
      const deliveryConditionRows = await executeQuery(
        `SELECT * FROM delivery_conditions WHERE id = ? LIMIT 1`,
        [proforma.delivery_condition_id]
      );
      if (Array.isArray(deliveryConditionRows) && deliveryConditionRows.length > 0) {
        deliveryCondition = deliveryConditionRows[0];
      }
    }
    
    // Buscar itens da proforma
    const itemsRows = await executeQuery(
      `SELECT * FROM proforma_items WHERE proforma_id = ? ORDER BY ordem, id`,
      [proforma.id]
    );
    const items = Array.isArray(itemsRows) ? itemsRows : [];
    
    // Buscar serviços da proforma
    const servicesRows = await executeQuery(
      `SELECT * FROM proforma_services WHERE proforma_id = ? ORDER BY ordem, id`,
      [proforma.id]
    );
    const services = Array.isArray(servicesRows) ? servicesRows : [];
    
    // Buscar dados do pedido
    let order: any = null;
    if (proforma.order_id) {
      const orderRows = await executeQuery(
        `SELECT * FROM orders WHERE id = ? LIMIT 1`,
        [proforma.order_id]
      );
      if (Array.isArray(orderRows) && orderRows.length > 0) {
        order = orderRows[0];
      }
    }
    
    // Buscar dados do cliente
    let customer: any = null;
    if (order && order.customer_id) {
      const customerRows = await executeQuery(
        `SELECT * FROM customers WHERE id = ? LIMIT 1`,
        [order.customer_id]
      );
      if (Array.isArray(customerRows) && customerRows.length > 0) {
        customer = customerRows[0];
      }
    }
    
    // Montar dados da proforma no formato esperado pelo componente
    const proformaData = {
      numero: proforma.numero,
      dataEmissao: proforma.data_emissao ? new Date(proforma.data_emissao).toLocaleDateString() : new Date().toLocaleDateString(),
      dataValidade: proforma.data_validade ? new Date(proforma.data_validade).toLocaleDateString() : '',
      exportador: {
        nome: exporter?.nome_empresa || '',
        endereco: exporter?.endereco || '',
        telefone: exporter?.telefone || '',
        email: exporter?.email || '',
        website: exporter?.website || '',
        logo: exporter?.logo_url || '',
        logo_url: exporter?.logo_url || '',
        carimbo_url: exporter?.carimbo_url || '',
        cnpj: exporter?.cnpj || '',
        pais: exporter?.pais || '',
        razaoSocial: exporter?.nome_empresa || '',
        bank_details: exporter?.bank_details || {},
      },
      cliente: {
        nome: customer?.nome || proforma.cliente_nome || '',
        endereco: customer?.endereco || proforma.cliente_endereco || '',
        telefone: customer?.telefone || proforma.cliente_telefone || '',
        email: customer?.email || proforma.cliente_email || '',
        attn: customer?.nome_contato || '',
        documento: customer?.documento || '',
        cep: customer?.cep || '',
        pais: customer?.pais || '',
        cidade: customer?.cidade || '',
        estado: customer?.estado || '',
      },
      configuracao: {
        moeda: proforma.moeda || 'USD',
        incoterm: incoterm?.codigo || '',
        porto: shippingPort?.nome || '',
        portoEmbarque: shippingPort?.nome || '',
        portoDestino: '',
        condicaoEntrega: deliveryCondition?.nome || '',
        tipoPagamento: paymentType?.nome || '',
        observacoes: proforma.observacoes || '',
      },
      items: items.map((item: any, idx: number) => ({
        itemNo: String(idx + 1),
        descricao: item.descricao || '',
        modelo: item.modelo || '',
        quantidade: Number(item.quantidade) || 0,
        unidade: item.unidade || '',
        precoUnitario: Number(item.preco_unitario) || 0,
        valorProforma: Number(item.preco_unitario) || 0,
        ncm: item.ncm || '',
        pesoUnitario: Number(item.peso_unitario) || 0,
        cbmUnitario: Number(item.cbm_unitario) || 0,
        pesoTotal: Number(item.peso_total_item) || 0,
        name: item.descricao || '',
        unitPrice: Number(item.preco_unitario) || 0,
        totalPrice: Number(item.valor_total) || 0,
        quantity: Number(item.quantidade) || 0,
        observacoes: item.observacoes || '',
      })),
      servicos: services.map((service: any, idx: number) => ({
        codigo: service.codigo || `S${idx + 1}`,
        descricao: service.descricao || '',
        quantidade: Number(service.quantidade) || 1,
        precoUnitario: Number(service.preco_unitario) || 0,
        total: Number(service.valor_total) || 0,
      })),
      dadosBancarios: {
        bankingInformation: exporter?.bank_details?.informacoes_bancarias || '',
      },
      orderNumber: order?.numero || '',
      totais: {
        subtotal: Number(proforma.subtotal) || 0,
        totalServicos: services.reduce((sum: number, s: any) => sum + Number(s.valor_total || 0), 0),
        valorTotal: Number(proforma.subtotal) || 0,
        pesoTotal: Number(proforma.peso_total) || 0,
        cbmTotal: Number(proforma.cbm_total) || 0,
      }
    };
    
    // Retornar os dados da proforma para renderização
    return NextResponse.json({
      success: true,
      data: proformaData
    });
    
  } catch (error) {
    console.error("[PROFORMA DOWNLOAD] Erro:", error);
    return NextResponse.json({ success: false, error: "Erro interno do servidor" }, { status: 500 });
  }
} 