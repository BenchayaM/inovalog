import { NextRequest, NextResponse } from "next/server";
import { executeQuery } from "@/lib/database";
import { RowDataPacket } from 'mysql2';

// Funções utilitárias para pegar o valor unitário e quantidade de forma robusta
function getPrecoUnitario(item) {
  return (
    (item.valor_proforma !== undefined && item.valor_proforma !== null && item.valor_proforma !== '' && Number(item.valor_proforma) !== 0)
      ? Number(item.valor_proforma)
    : (item.valorProforma !== undefined && item.valorProforma !== null && item.valorProforma !== '' && Number(item.valorProforma) !== 0)
      ? Number(item.valorProforma)
    : (item.preco_unitario !== undefined && item.preco_unitario !== null && item.preco_unitario !== '' && Number(item.preco_unitario) !== 0)
      ? Number(item.preco_unitario)
    : (item.precoUnitario !== undefined && item.precoUnitario !== null && item.precoUnitario !== '' && Number(item.precoUnitario) !== 0)
      ? Number(item.precoUnitario)
    : (item.unit_price !== undefined && item.unit_price !== null && item.unit_price !== '' && Number(item.unit_price) !== 0)
      ? Number(item.unit_price)
    : (item.unitPrice !== undefined && item.unitPrice !== null && item.unitPrice !== '' && Number(item.unitPrice) !== 0)
      ? Number(item.unitPrice)
    : 0
  );
}
function getQuantidade(item) {
  return (
    item.quantidade !== undefined ? item.quantidade
    : item.quantity !== undefined ? item.quantity
    : 1
  );
}

export async function POST(req: NextRequest) {
  try {
    const data = await req.json();
    console.log("[PROFORMA POST] Dados recebidos:", JSON.stringify(data, null, 2));
    // Validar dados mínimos necessários
    if (!data.orderId) {
      console.log("[PROFORMA] orderId ausente!");
      return NextResponse.json({ success: false, error: "orderId é obrigatório" }, { status: 400 });
    }

    // Gerar número de proforma único (exemplo: PI-YYYY-NNNNN)
    const year = new Date().getFullYear();
    // Buscar o maior número já existente para o ano
    const maxResult = await executeQuery(
      "SELECT MAX(CAST(SUBSTRING(numero, 10) AS UNSIGNED)) as max_seq FROM proforma_invoices WHERE numero LIKE ?",
      [`PI-${year}-%`]
    );
    const maxSeq = (maxResult && maxResult[0] && maxResult[0].max_seq) ? Number(maxResult[0].max_seq) : 0;
    const sequence = maxSeq + 1;
    const proformaNumber = `PI-${year}-${sequence.toString().padStart(5, "0")}`;
    console.log("[PROFORMA] proformaNumber gerado:", proformaNumber);

    // Mapear campos do cliente do objeto data.cliente
    const cliente = data.cliente || {};
    // Mapear campos de configuracao
    const configuracao = data.configuracao || {};
    // Mapear campos de observacoes e termos
    const observacoes = configuracao.observacoes || data.observacoes || '';
    const termosEspeciais = configuracao.termosEspeciais || data.specialTerms || '';
    // Mapear moeda
    const moeda = configuracao.moeda || data.currency || 'USD';
    // Mapear datas
    const dataEmissao = data.dataEmissao ? new Date(data.dataEmissao) : new Date();
    const dataValidade = data.dataValidade ? new Date(data.dataValidade) : new Date(dataEmissao.getTime() + 30 * 24 * 60 * 60 * 1000);
    // Mapear IDs de condições comerciais (precisa garantir que o frontend envie ou faça o mapeamento antes)
    // Aqui mantemos o que já existe, mas pode ser melhorado depois
    // Calcular totais dos itens e serviços (apenas itens selecionados)
    let subtotal = 0;
    let pesoTotal = 0;
    let cbmTotal = 0;
    let quantidadeTotal = 0;
    const itemsForCalculation = (data.items || []).filter(item => item.incluir_na_proforma !== 0);
    if (itemsForCalculation.length > 0) {
      for (const item of itemsForCalculation) {
        // Usar valorProforma se existir, senão precoUnitario
        const valorUnitario = (item.valorProforma !== undefined && item.valorProforma !== null)
          ? Number(item.valorProforma)
          : (item.precoUnitario !== undefined && item.precoUnitario !== null)
            ? Number(item.precoUnitario)
            : 0;
        const valorItem = valorUnitario * (item.quantidade || 1);
        subtotal += valorItem;
        pesoTotal += (item.pesoUnitario || 0) * (item.quantidade || 1);
        cbmTotal += (item.cbmUnitario || 0) * (item.quantidade || 1);
        quantidadeTotal += item.quantidade || 1;
      }
    }
    let totalServicos = 0;
    if (data.servicos && Array.isArray(data.servicos)) {
      for (const servico of data.servicos) {
        totalServicos += (servico.precoUnitario || 0) * (servico.quantidade || 1);
      }
    }
    const valorTotal = subtotal + totalServicos;
    

    // Montar array de valores para o insert
    const proformaValues = [
      proformaNumber,                // 1
      data.orderId,                  // 2
      data.exporterId || null,       // 3
      data.modelId || null,          // 4
      cliente.nome || '',            // 5
      cliente.endereco || '',        // 6
      cliente.telefone || '',        // 7
      cliente.email || '',           // 8
      cliente.documento || '',       // 9
      dataEmissao,                   // 10
      dataValidade,                  // 11
      moeda,                         // 12
      1.0,                           // 13 (taxa_cambio)
      data.incotermId || null,       // 14
      data.shippingPortId || null,   // 15
      data.destinationPortId || null,// 16
      data.paymentTypeId || null,    // 17
      data.deliveryConditionId || null, // 18
      data.packagingTypeId || null,  // 19
      subtotal,                      // 20
      pesoTotal,                     // 21
      cbmTotal,                      // 22
      quantidadeTotal,               // 23
      observacoes,                   // 24
      termosEspeciais,               // 25
      'draft',                       // 26 (status)
      0,                             // 27 (visivel_cliente)
      1,                             // 28 (visivel_admin)
      null                           // 29 (created_by)
    ];
    console.log("[PROFORMA][DEBUG] Valores do insert em proforma_invoices:", proformaValues, "COUNT:", proformaValues.length);
    // Inserir proforma na tabela proforma_invoices
    const proformaResult = await executeQuery(
      `INSERT INTO proforma_invoices (
        numero, order_id, exporter_id, template_id, cliente_nome, cliente_endereco, cliente_telefone, cliente_email, cliente_documento,
        data_emissao, data_validade, moeda, taxa_cambio, incoterm_id, shipping_port_id, destination_port_id, payment_type_id, delivery_condition_id, packaging_type_id,
        subtotal, peso_total, cbm_total, quantidade_total, observacoes, termos_especiais, status, visivel_cliente, visivel_admin, created_by
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      proformaValues
    );
    console.log("[PROFORMA] Resultado do insert:", proformaResult);

    const proformaId = (proformaResult as any).insertId;
    console.log("[PROFORMA] proformaId:", proformaId);

    // Montar dados para o snapshot (preservar todos os dados do preview mas com o número real)
    const snapshotData = {
      numero: proformaNumber, // USAR O NÚMERO REAL DA PROFORMA
      dataEmissao: dataEmissao.toLocaleDateString(),
      dataValidade: dataValidade.toLocaleDateString(),
      exportador: {
        nome: data.exportador?.nome || '',
        endereco: data.exportador?.endereco || '',
        telefone: data.exportador?.telefone || '',
        email: data.exportador?.email || '',
        website: data.exportador?.website || '',
        logo: data.exportador?.logo || '',
        logo_url: data.exportador?.logo_url || '',
        carimbo_url: data.exportador?.carimbo_url || '',
        pais: data.exportador?.pais || '',
        cnpj: data.exportador?.cnpj || '',
        razaoSocial: data.exportador?.razaoSocial || '',
        bank_details: data.exportador?.bank_details || {}
      },
      cliente: {
        nome: data.cliente?.nome || '',
        endereco: data.cliente?.endereco || '',
        telefone: data.cliente?.telefone || '',
        email: data.cliente?.email || '',
        attn: data.cliente?.attn || '',
        documento: data.cliente?.documento || '',
        cep: data.cliente?.cep || '',
        pais: data.cliente?.pais || '',
        cidade: data.cliente?.cidade || '',
        estado: data.cliente?.estado || ''
      },
      configuracao: {
        moeda: data.configuracao?.moeda || 'USD',
        incoterm: data.configuracao?.incoterm || '',
        porto: data.configuracao?.porto || '',
        portoEmbarque: data.configuracao?.portoEmbarque || '',
        portoDestino: data.configuracao?.portoDestino || '',
        condicaoEntrega: data.configuracao?.condicaoEntrega || '',
        tipoPagamento: data.configuracao?.tipoPagamento || '',
        observacoes: data.configuracao?.observacoes || ''
      },
      items: (data.items || []).filter(item => item.incluir_na_proforma !== 0),
      servicos: data.servicos || [],
      dadosBancarios: {
        bankingInformation: data.dadosBancarios?.bankingInformation || ''
      },
      orderNumber: data.orderNumber || '',
      totais: data.totais || {
        subtotal: subtotal,
        totalServicos: totalServicos,
        valorTotal: valorTotal,
        pesoTotal: pesoTotal,
        cbmTotal: cbmTotal
      },
      // Preservar todos os dados originais do preview
      ...data
    };
    
    console.log("[DEBUG] Salvando snapshot_json completo:", JSON.stringify(snapshotData, null, 2));
    await executeQuery(
      `UPDATE proforma_invoices SET snapshot_json = ? WHERE id = ?`,
      [JSON.stringify(snapshotData), proformaId]
    );
    console.log("[DEBUG] snapshot_json salvo com sucesso para proforma ID:", proformaId);

    // Inserir itens da proforma (apenas os selecionados)
    const itemsToInsert = (data.items || []).filter(item => item.incluir_na_proforma !== 0);
    if (itemsToInsert.length > 0) {

      
      for (let idx = 0; idx < itemsToInsert.length; idx++) {
        const item = itemsToInsert[idx];
        console.log(`[PROFORMA][DEBUG] Processando item ${idx + 1}:`, {
          descricao: item.descricao,
          quantidade: item.quantidade,
          valorProforma: item.valorProforma,
          precoUnitario: item.precoUnitario,
          unitPrice: item.unitPrice,
          preco_unitario: item.preco_unitario
        });
        
        // Usar valorProforma se existir, senão precoUnitario
        const valorUnitario = (item.valorProforma !== undefined && item.valorProforma !== null)
          ? Number(item.valorProforma)
          : (item.precoUnitario !== undefined && item.precoUnitario !== null)
            ? Number(item.precoUnitario)
            : 0;
        const valorTotalItem = valorUnitario * (item.quantidade || 1);
        
        console.log(`[PROFORMA][DEBUG] Cálculo item ${idx + 1}:`, {
          valorUnitario,
          quantidade: item.quantidade || 1,
          valorTotalItem,
          formula: `${valorUnitario} x ${item.quantidade || 1} = ${valorTotalItem}`
        });
        await executeQuery(
          `INSERT INTO proforma_items (
            proforma_id, order_item_id, product_id, descricao, modelo, especificacoes, ncm,
            quantidade, unidade, peso_unitario, cbm_unitario, dimensoes,
            altura_mm, largura_mm, espessura_mm, area_m2,
            sheets_per_crate, crates_per_container, total_sheets, total_area_m2,
            preco_unitario, valor_proforma, valor_total, peso_total_item, cbm_total_item, peso_liquido, peso_bruto,
            observacoes, ordem
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            proformaId,                        // 1
            item.id || null,                   // 2 (order_item_id)
            item.product_id || null,           // 3 (product_id)
            item.descricao || item.name || '', // 4 (descricao)
            item.modelo || '',                 // 5
            item.especificacoes || '',         // 6
            item.ncm || '',                    // 7
            item.quantidade || 1,              // 8
            item.unidade || 'UN',              // 9
            item.pesoUnitario || null,         // 10
            item.cbmUnitario || null,          // 11
            item.dimensoes || '',              // 12
            item.altura_mm || null,            // 13
            item.largura_mm || null,           // 14
            item.espessura_mm || null,         // 15
            item.area_m2 || null,              // 16
            item.sheets_per_crate || null,     // 17
            item.crates_per_container || null, // 18
            item.total_sheets || null,         // 19
            item.total_area_m2 || null,        // 20
            valorUnitario,                     // 21 (preco_unitario) - AGORA IGUAL AO valor_proforma
            valorUnitario,                     // 22 (valor_proforma) - AGORA IGUAL AO preco_unitario
            valorTotalItem,                    // 23 (valor_total)
            (item.pesoUnitario ? Number(item.pesoUnitario) : 0) * (item.quantidade || 1), // 24 (peso_total_item)
            (item.cbmUnitario ? Number(item.cbmUnitario) : 0) * (item.quantidade || 1),   // 25 (cbm_total_item)
            item.pesoLiquido || null,          // 26
            item.pesoBruto || null,            // 27
            item.observacoes || '',            // 28
            idx                                // 29
          ]
        );
      }
    }

    // Criar tabela para serviços da proforma se não existir
    await executeQuery(`
      CREATE TABLE IF NOT EXISTS proforma_services (
        id INT AUTO_INCREMENT PRIMARY KEY,
        proforma_id INT NOT NULL,
        codigo VARCHAR(20),
        descricao TEXT NOT NULL,
        quantidade INT NOT NULL DEFAULT 1,
        preco_unitario DECIMAL(15,2) NOT NULL,
        valor_total DECIMAL(15,2) NOT NULL,
        observacoes TEXT,
        ordem INT DEFAULT 0,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (proforma_id) REFERENCES proforma_invoices(id) ON DELETE CASCADE
      ) ENGINE=InnoDB
    `);

    // Inserir serviços extras da proforma
    if (data.servicos && Array.isArray(data.servicos)) {
      console.log("[PROFORMA][DEBUG] Serviços recebidos:", JSON.stringify(data.servicos, null, 2));
      
      for (let idx = 0; idx < data.servicos.length; idx++) {
        const servico = data.servicos[idx];
        console.log(`[PROFORMA][DEBUG] Processando serviço ${idx + 1}:`, {
          descricao: servico.descricao,
          quantidade: servico.quantidade,
          precoUnitario: servico.precoUnitario,
          total: servico.total
        });
        
        const valorTotalServico = (servico.precoUnitario || 0) * (servico.quantidade || 1);
        
        console.log(`[PROFORMA][DEBUG] Cálculo serviço ${idx + 1}:`, {
          precoUnitario: servico.precoUnitario || 0,
          quantidade: servico.quantidade || 1,
          valorTotalServico,
          formula: `${servico.precoUnitario || 0} x ${servico.quantidade || 1} = ${valorTotalServico}`
        });
        await executeQuery(
          `INSERT INTO proforma_services (
            proforma_id, codigo, descricao, quantidade, preco_unitario, valor_total, observacoes, ordem
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
          [
            proformaId,
            servico.codigo || `S${idx + 1}`,
            servico.descricao || servico.name || '',
            servico.quantidade || 1,
            servico.precoUnitario || 0,
            valorTotalServico,
            servico.observacoes || '',
            idx,
          ]
        );
      }
    }

    // Atualizar o subtotal da proforma com base nos itens e serviços reais inseridos
    const itemsTotalResult = await executeQuery(
      "SELECT SUM(valor_total) as total FROM proforma_items WHERE proforma_id = ?",
      [proformaId]
    );
    const itemsTotal = (itemsTotalResult as any[])[0]?.total || 0;
    
    const servicesTotalResult = await executeQuery(
      "SELECT SUM(valor_total) as total FROM proforma_services WHERE proforma_id = ?",
      [proformaId]
    );
    const servicesTotal = (servicesTotalResult as any[])[0]?.total || 0;
    
    const totalSubtotal = itemsTotal + servicesTotal;
    
    await executeQuery(
      "UPDATE proforma_invoices SET subtotal = ? WHERE id = ?",
      [totalSubtotal, proformaId]
    );
    
    console.log("[PROFORMA] Subtotal atualizado para:", totalSubtotal, "(itens:", itemsTotal, "+ serviços:", servicesTotal, ")");

    // Atualizar status_proforma e status_pedido do pedido
    await executeQuery(
      "UPDATE orders SET status_pedido = 'proforma_disponivel', status_proforma = 'gerada', proforma_gerada_em = NOW() WHERE id = ?",
      [data.orderId]
    );

    // Notificação para o cliente: proforma disponível
    try {
      // Buscar o user_id e o número do pedido
      const orderInfo = await executeQuery("SELECT customer_id, numero FROM orders WHERE id = ?", [data.orderId]) as any[];
      const customerId = orderInfo[0]?.customer_id;
      const numeroPedido = orderInfo[0]?.numero;
      if (customerId && numeroPedido) {
        await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/api/notifications`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            user_id: customerId,
            type: "proforma",
            message: `Sua proforma do pedido ${numeroPedido} está disponível na aba Documentos do pedido.`,
            related_id: data.orderId
          })
        });
      }
    } catch (e) {
      console.error("Erro ao criar notificação de proforma:", e);
    }

    return NextResponse.json({
      success: true,
      proformaNumber,
      message: "Proforma gerada com sucesso!",
      data: {
        proformaId,
        valorTotal,
        subtotal,
        totalServicos,
        itemsCount: data.items?.length || 0,
        servicesCount: data.servicos?.length || 0,
      }
    });
  } catch (error) {
    console.error("[PROFORMA] Erro ao processar proforma:", error);
    return NextResponse.json({
      success: false,
      error: "Erro ao processar proforma",
      details: error instanceof Error ? error.message : error
    }, { status: 500 });
  }
}

// Adicionar método GET para buscar proforma pelo número
export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const number = searchParams.get("number");
    const orderId = searchParams.get("orderId");
    
    if (!number && !orderId) {
      return NextResponse.json({ success: false, error: "Número da proforma ou ID do pedido é obrigatório" }, { status: 400 });
    }

    let query = `
      SELECT 
        p.*, 
        e.nome_empresa as exporter_nome_empresa,
        e.endereco as exporter_endereco, e.telefone as exporter_telefone, e.email as exporter_email, e.website as exporter_website, e.logo_url as exporter_logo_url, e.carimbo_url as exporter_carimbo_url, e.pais as exporter_pais, e.cnpj as exporter_cnpj,
        inc.nome as incoterm_nome,
        sp.nome as shipping_port_nome,
        dp.nome as destination_port_nome,
        pt.nome as payment_type_nome,
        dc.nome as delivery_condition_nome
      FROM proforma_invoices p
      LEFT JOIN exporters e ON p.exporter_id = e.id
      LEFT JOIN incoterms inc ON p.incoterm_id = inc.id
      LEFT JOIN shipping_ports sp ON p.shipping_port_id = sp.id
      LEFT JOIN shipping_ports dp ON p.destination_port_id = dp.id
      LEFT JOIN payment_types pt ON p.payment_type_id = pt.id
      LEFT JOIN delivery_conditions dc ON p.delivery_condition_id = dc.id
      WHERE `;
    
    let params: any[] = [];
    
    if (number) {
      query += `p.numero = ?`;
      params.push(number);
    } else {
      query += `p.order_id = ?`;
      params.push(orderId);
    }
    
    query += ` LIMIT 1`;

    // Buscar proforma principal com todos os nomes comerciais e dados do exportador
    const proformaRows = await executeQuery(query, params);

    if (!Array.isArray(proformaRows) || proformaRows.length === 0) {
      return NextResponse.json({ success: false, error: "Proforma não encontrada" }, { status: 404 });
    }
    const proforma = proformaRows[0] as any;

    // Buscar dados bancários do exportador
    let bankingInfo = "";
    if (proforma.exporter_id) {
      const bankDetailsRows = await executeQuery(
        "SELECT * FROM exporter_bank_details WHERE exporter_id = ? AND ativo = 1 LIMIT 1",
        [proforma.exporter_id]
      );
      
      if (Array.isArray(bankDetailsRows) && bankDetailsRows.length > 0) {
        const bankDetails = bankDetailsRows[0] as any;
        
        // Construir informações bancárias formatadas
        const bankingParts: string[] = [];
        if (bankDetails.informacoes_bancarias) {
          bankingParts.push(bankDetails.informacoes_bancarias);
        } else {
          if (bankDetails.nome_beneficiario) bankingParts.push(`Beneficiary: ${bankDetails.nome_beneficiario}`);
          if (bankDetails.nome_banco) bankingParts.push(`Bank Name: ${bankDetails.nome_banco}`);
          if (bankDetails.endereco_banco) bankingParts.push(`Bank Address: ${bankDetails.endereco_banco}`);
          if (bankDetails.numero_conta) bankingParts.push(`Account Number: ${bankDetails.numero_conta}`);
          if (bankDetails.swift_code) bankingParts.push(`SWIFT Code: ${bankDetails.swift_code}`);
          if (bankDetails.iban) bankingParts.push(`IBAN: ${bankDetails.iban}`);
          if (bankDetails.banco_correspondente) bankingParts.push(`Correspondent Bank: ${bankDetails.banco_correspondente}`);
          if (bankDetails.swift_correspondente) bankingParts.push(`Correspondent SWIFT: ${bankDetails.swift_correspondente}`);
        }
        
        bankingInfo = bankingParts.join('\n');
      }
    }

    // Buscar número do pedido
    let orderNumber = '';
    if (proforma.order_id) {
      const orderRowsRaw = await executeQuery(
        'SELECT numero FROM orders WHERE id = ? LIMIT 1',
        [proforma.order_id]
      );
      const orderRows = Array.isArray(orderRowsRaw) ? (orderRowsRaw as any[]) : [];
      if (orderRows.length > 0 && orderRows[0].numero) {
        orderNumber = orderRows[0].numero;
      }
    }

    // Buscar itens da proforma
    const itemsRaw = await executeQuery(
      'SELECT * FROM proforma_items WHERE proforma_id = ? ORDER BY ordem, id',
      [proforma.id]
    );
    const items = Array.isArray(itemsRaw) ? (itemsRaw as any[]) : [];

    // Buscar serviços extras
    const servicosRaw = await executeQuery(
      'SELECT * FROM proforma_services WHERE proforma_id = ? ORDER BY ordem, id',
      [proforma.id]
    );
    const servicos = Array.isArray(servicosRaw) ? (servicosRaw as any[]) : [];

    // Calcular totais dos itens
    let subtotal = 0;
    let pesoTotal = 0;
    let cbmTotal = 0;
    let quantidadeTotal = 0;
    items.forEach(item => {
      subtotal += (Number(item.valor_proforma) || Number(item.preco_unitario) || 0) * (item.quantidade || 1);
      pesoTotal += (Number(item.peso_unitario) || 0) * (item.quantidade || 1);
      cbmTotal += (Number(item.cbm_unitario) || 0) * (item.quantidade || 1);
      quantidadeTotal += item.quantidade || 1;
    });
    // Calcular totais dos serviços
    let totalServicos = 0;
    if (servicos.length > 0) {
      totalServicos = servicos.reduce((acc, servico) => acc + (Number(servico.valor_total) || 0), 0);
    }
    // Total geral
    const valorTotal = subtotal + totalServicos;
    // Mapear itens para o formato esperado pelo frontend
    const itemsMapped = items.map(item => {
      const precoUnitario = getPrecoUnitario(item);
      const quantidade = getQuantidade(item);
      const valorTotal = (item.valor_total !== undefined && item.valor_total !== null)
        ? Number(item.valor_total)
        : (item.totalPrice !== undefined && item.totalPrice !== null)
          ? Number(item.totalPrice)
          : precoUnitario * quantidade;
      return {
        itemNo: item.id,
        descricao: item.descricao || item.name || '',
        quantidade,
        quantity: quantidade,
        unidade: item.unidade || item.unit || '',
        precoUnitario,
        unitPrice: precoUnitario,
        valorTotal,
        totalPrice: valorTotal,
        ncm: item.ncm || '',
        observacoes: item.observacoes || item.notes || '',
      };
    });
    // Mapear serviços para o formato esperado
    const servicosMapped = servicos.map(servico => ({
      codigo: servico.codigo || '',
      descricao: servico.descricao,
      quantidade: servico.quantidade,
      precoUnitario: Number(servico.preco_unitario) || 0,
      total: Number(servico.valor_total) || 0,
      observacoes: servico.observacoes || '',
    }));
    // Montar objeto exportador estruturado
    const exportador = {
      nome: proforma.exporter_nome_empresa || '',
      nome_empresa: proforma.exporter_nome_empresa || '',
      endereco: proforma.exporter_endereco || '',
      telefone: proforma.exporter_telefone || '',
      email: proforma.exporter_email || '',
      website: proforma.exporter_website || '',
      logo: proforma.exporter_logo_url || '',
      logo_url: proforma.exporter_logo_url || '',
      carimbo_url: proforma.exporter_carimbo_url || '',
      pais: proforma.exporter_pais || '',
      cnpj: proforma.exporter_cnpj || '',
      razaoSocial: '',
      companyName: '',
    };
    // Montar objeto configuracao estruturado
    const configuracao = {
      moeda: proforma.moeda || 'USD',
      incoterm: proforma.incoterm_nome || '',
      porto: proforma.shipping_port_nome || '',
      portoEmbarque: proforma.shipping_port_nome || '',
      portoDestino: proforma.destination_port_nome || '',
      condicaoEntrega: proforma.delivery_condition_nome || '',
      tipoPagamento: proforma.payment_type_nome || '',
      observacoes: proforma.observacoes || '',
      termosEspeciais: proforma.termos_especiais || '',
    };
    // Montar objeto dadosBancarios (se desejar, pode expandir com mais campos)
    // Aqui usamos o bankingInfo já montado
    const dadosBancarios = {
      bankingInformation: bankingInfo,
      beneficiario: '',
      nomeBanco: '',
      enderecoBanco: '',
      numeroConta: '',
      swift: '',
      iban: '',
      routingNumber: '',
      bankCode: '',
      branchCode: '',
    };
    // Montar objeto cliente estruturado
    const cliente = {
      nome: proforma.cliente_nome || '',
      endereco: proforma.cliente_endereco || '',
      telefone: proforma.cliente_telefone || '',
      email: proforma.cliente_email || '',
      attn: proforma.cliente_nome || '', // Usar o nome como attn por padrão
      documento: proforma.cliente_documento || '',
      cep: proforma.cliente_cep || '',
      pais: proforma.cliente_pais || '',
      cidade: '',
      estado: '',
    };
    // No GET, se snapshot_json existir, recalcular totais antes de retornar
    if (proforma.snapshot_json) {
      const snap = JSON.parse(proforma.snapshot_json);
      if (snap && Array.isArray(snap.items)) {
        // Filtrar apenas itens que devem aparecer na proforma
        const itensProforma = snap.items.filter(item => item.incluir_na_proforma !== 0);
        console.log("[DEBUG] Filtragem de itens na leitura:", {
          totalItems: snap.items.length,
          itemsIncluidos: itensProforma.length,
          itemsExcluidos: snap.items.filter(item => item.incluir_na_proforma === 0).map(item => ({
            id: item.id,
            nome: item.name || item.descricao,
            incluir_na_proforma: item.incluir_na_proforma
          }))
        });
        let subtotal = 0;
        let quantidadeTotal = 0;
        itensProforma.forEach(item => {
          // Fallback robusto para quantidade
          const quantidade = Number(item.quantidade ?? item.quantity ?? 0);
          // Fallback robusto para valor unitário
          let precoUnitario = Number(item.precoUnitario ?? item.unitPrice ?? item.preco_unitario ?? item.unit_price ?? 0);
          if (!precoUnitario && item.totalPrice && quantidade) {
            precoUnitario = Number(item.totalPrice) / quantidade;
          }
          // Fallback robusto para valor total
          const valorTotal = Number(item.valorTotal ?? item.totalPrice ?? (quantidade * precoUnitario));
          subtotal += valorTotal;
          quantidadeTotal += quantidade;
        });
        let totalServicos = 0;
        if (snap.servicos && Array.isArray(snap.servicos)) {
          totalServicos = snap.servicos.reduce((acc, servico) => acc + (Number(servico.total) || 0), 0);
        }
        snap.totais = {
          subtotal,
          totalServicos,
          valorTotal: subtotal + totalServicos,
          pesoTotal: snap.totais?.pesoTotal || 0,
          cbmTotal: snap.totais?.cbmTotal || 0,
          quantidadeTotal
        };
        
        // Retornar apenas os itens filtrados
        const filteredSnap = {
          ...snap,
          items: itensProforma
        };
        return NextResponse.json({ success: true, data: filteredSnap });
      }
    }
    return NextResponse.json({
      success: true,
      data: {
        numero: proforma.numero || 'PREVIEW',
        dataEmissao: proforma.data_emissao ? new Date(proforma.data_emissao).toLocaleDateString() : new Date().toLocaleDateString(),
        dataValidade: proforma.data_validade ? new Date(proforma.data_validade).toLocaleDateString() : new Date().toLocaleDateString(),
        exportador: exportador || {},
        cliente: cliente || {},
        configuracao: configuracao || {},
        dadosBancarios: dadosBancarios || {},
        items: itemsMapped || [],
        servicos: servicosMapped || [],
        totais: {
          subtotal,
          pesoTotal,
          cbmTotal,
          quantidadeTotal,
          totalServicos,
          valorTotal,
        },
        orderNumber: orderNumber || '',
        frete: null, // Campo vazio para compatibilidade
        loadingPortName: proforma.shipping_port_nome || '',
        destinationPortName: proforma.destination_port_nome || '',
      },
    });
  } catch (error) {
    console.error("[PROFORMA GET] Erro ao buscar proforma:", error);
    return NextResponse.json({ 
      success: false, 
      error: "Erro ao buscar proforma", 
      details: error instanceof Error ? error.message : error 
    }, { status: 500 });
  }
}

// ROTA DE DEBUG: Retorna o snapshot_json puro para depuração
export async function GET_DEBUG_PREVIEW(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const number = searchParams.get("number");
    if (!number) {
      return NextResponse.json({ success: false, error: "Número da proforma é obrigatório" }, { status: 400 });
    }
    const proformaRows = await executeQuery(
      "SELECT snapshot_json FROM proforma_invoices WHERE numero = ? LIMIT 1",
      [number]
    );
    const rows = proformaRows as RowDataPacket[];
    if (!Array.isArray(rows) || rows.length === 0) {
      return NextResponse.json({ success: false, error: "Proforma não encontrada" }, { status: 404 });
    }
    const snapshot = rows[0]?.snapshot_json;
    if (!snapshot) {
      return NextResponse.json({ success: false, error: "snapshot_json não encontrado" }, { status: 404 });
    }
    return NextResponse.json({ success: true, data: JSON.parse(snapshot) });
  } catch (error) {
    return NextResponse.json({ success: false, error: "Erro ao buscar snapshot_json", details: error instanceof Error ? error.message : error }, { status: 500 });
  }
}