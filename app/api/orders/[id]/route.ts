import { NextRequest, NextResponse } from "next/server";
import { query } from "@/lib/database";

export async function GET(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const orderId = id;
  // Buscar pedido + cliente
  const orders = await query(`
    SELECT o.*, 
      c.nome as cliente_nome, 
      c.endereco as cliente_endereco, 
      c.telefone as cliente_telefone, 
      c.email as cliente_email,
      c.cep as cliente_cep,
      c.cidade as cliente_cidade,
      c.estado as cliente_estado,
      c.pais as cliente_pais,
      c.nome_contato as cliente_attn,
      c.documento as cliente_documento
    FROM orders o
    LEFT JOIN customers c ON o.customer_id = c.id
    WHERE o.id = ?
  `, [orderId]) as any[];
  if (!orders || orders.length === 0) {
    return NextResponse.json({ success: false, error: "Pedido não encontrado" }, { status: 404 });
  }
  const order = orders[0];

  // Buscar itens do pedido (JOIN para pegar nome, código do produto e imagem principal)
  const items = await query(`
    SELECT oi.id, oi.descricao, oi.quantidade, oi.unidade, oi.preco_unitario, oi.valor_total, oi.valor_proforma, oi.ncm, oi.observacoes, oi.incluir_na_proforma, p.nome as produto_nome, p.codigo as produto_codigo, p.preco_base, p.categoria_id, (
      SELECT pi.file_path FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.id ASC LIMIT 1
    ) as file_path
    FROM order_items oi
    LEFT JOIN products p ON oi.product_id = p.id
    WHERE oi.order_id = ?
    ORDER BY oi.ordem, oi.id
  `, [orderId]) as any[];

  // SEMPRE usar os valores gravados do pedido (congelados no momento da criação)
  // Não recalcular preços baseado em regras atuais do cliente
  console.log(`🔒 Pedido ${order.numero}: Usando valores gravados (congelados no momento da criação)`);
  
  // Função que retorna o preço gravado sem modificação
  const calculatePersonalizedPrice = (basePrice: number, categoryName: string) => basePrice;

  // Buscar categorias dos produtos
  const categoryIds = items.map(item => item.categoria_id).filter(Boolean);
  let categories: any[] = [];
  if (categoryIds.length > 0) {
    const categoriesQuery = `SELECT id, nome FROM product_categories WHERE id IN (${categoryIds.map(() => '?').join(',')})`;
    categories = await query(categoriesQuery, categoryIds) as any[];
  }

  // Mapear itens para os campos esperados pelo frontend
  const mappedItems = (items ?? []).map(item => {
    const basePrice = Number.parseFloat(item.preco_unitario) || 0;
    const categoryName = categories.find(cat => cat.id === item.categoria_id)?.nome || 'Sem Categoria';
    const personalizedPrice = calculatePersonalizedPrice(basePrice, categoryName);
    const personalizedTotal = personalizedPrice * (item.quantidade || 0);
    
    console.log(`💰 Item ${item.produto_codigo}: Categoria ${categoryName}, Preço Original: ${basePrice}, Preço Personalizado: ${personalizedPrice}`);
    
    return {
      id: item.id,
      code: item.produto_codigo || "",
      name: item.produto_nome || item.descricao || "",
      quantity: item.quantidade || 0,
      unit: item.unidade || "",
      unitPrice: personalizedPrice,
      totalPrice: personalizedTotal,
      valorProforma: item.valor_proforma || null,
      ncm: item.ncm || "",
      notes: item.observacoes || "",
      incluir_na_proforma: item.incluir_na_proforma !== undefined ? item.incluir_na_proforma : 1,
      imageUrl: item.file_path || "/placeholder.svg",
    };
  });

  // Buscar serviços extras
  const services = await query("SELECT * FROM order_services WHERE order_id = ?", [orderId]) as any[];
  const mappedServices = (services ?? []).map(service => ({
    id: service.id,
    name: service.nome,
    value: service.valor,
    quantity: service.quantidade,
  }));

  // Buscar proforma associada ao pedido
  const proforma = await query(`
    SELECT numero FROM proforma_invoices 
    WHERE order_id = ? 
    ORDER BY created_at DESC 
    LIMIT 1
  `, [orderId]) as any[];

  const subtotal = mappedItems.reduce((sum, item) => sum + Number(item.totalPrice || 0), 0);
  const totalServices = mappedServices.reduce((sum, service) => sum + (Number(service.value || 0) * Number(service.quantity || 1)), 0);
  const total = subtotal + totalServices; // Remover shipping e taxes para ser consistente com a página de pagamentos

  return NextResponse.json({
    success: true,
    data: {
      number: order.numero,
      date: order.data_pedido ? String(order.data_pedido).slice(0, 10) : '',
      approvalDate: order.data_aprovacao ? String(order.data_aprovacao).slice(0, 10) : '',
      estimatedDelivery: order.data_entrega_prevista ? String(order.data_entrega_prevista).slice(0, 10) : '',
      status_finalizado: order.status_finalizado, // <-- garantir que está presente
      ...order,
      cliente: {
        nome: order.cliente_nome || '',
        endereco: order.cliente_endereco || '',
        telefone: order.cliente_telefone || '',
        email: order.cliente_email || '',
        cep: order.cliente_cep || '',
        cidade: order.cliente_cidade || '',
        estado: order.cliente_estado || '',
        pais: order.cliente_pais || '',
        attn: order.cliente_attn || '',
        documento: order.cliente_documento || '',
      },
      items: mappedItems,
      services: mappedServices,
      subtotal,
      total,
      // Adicionar informação da proforma
      proforma: proforma && proforma.length > 0 ? {
        numero: proforma[0].numero,
        url: `/admin/documents/proforma/${proforma[0].numero}`,
        downloadUrl: `/admin/documents/proforma/${proforma[0].numero}/download`
      } : null,
    },
  });
}

export async function PUT(req: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const orderId = id;
  const body = await req.json();

  // LOG: Body recebido
  console.log('[PUT /api/orders/[id]] Body recebido:', JSON.stringify(body, null, 2));

  // Atualizar campo is_frozen do pedido
  if (body.is_frozen !== undefined) {
    await query("UPDATE orders SET is_frozen = ? WHERE id = ?", [body.is_frozen, orderId]);
  }

  // Atualizar observações do pedido
  if (body.observacoes !== undefined) {
    await query("UPDATE orders SET observacoes = ? WHERE id = ?", [body.observacoes, orderId]);
  }

  // Atualizar quantidades dos itens
  if (Array.isArray(body.items)) {
    console.log('[PUT /api/orders/[id]] Itens recebidos:', JSON.stringify(body.items, null, 2));
    for (const item of body.items) {
      const quantidade = item.quantity !== undefined ? item.quantity : item.quantidade;
      if (item.id && quantidade !== undefined) {
        const incluirNaProforma = item.incluir_na_proforma !== undefined ? item.incluir_na_proforma : 1;
        await query("UPDATE order_items SET quantidade = ?, incluir_na_proforma = ?, valor_proforma = ? WHERE id = ?", [
          quantidade, 
          incluirNaProforma, 
          item.valorProforma !== undefined ? item.valorProforma : null,
          item.id
        ]);
      }
    }
    
    // Atualizar valor_total dos itens
    await query(`
      UPDATE order_items 
      SET valor_total = quantidade * preco_unitario 
      WHERE order_id = ?
    `, [orderId]);
    
    // Atualizar o valor_total do pedido
    const itemsTotal = await query(`
      SELECT SUM(valor_total) as total 
      FROM order_items 
      WHERE order_id = ?
    `, [orderId]) as any[];
    
    const servicesTotal = await query(`
      SELECT SUM(valor * quantidade) as total 
      FROM order_services 
      WHERE order_id = ?
    `, [orderId]) as any[];
    
    const itemsSum = itemsTotal[0]?.total || 0;
    const servicesSum = servicesTotal[0]?.total || 0;
    const newTotal = itemsSum + servicesSum;
    
    await query("UPDATE orders SET valor_total = ? WHERE id = ?", [newTotal, orderId]);
  }

  // Atualizar serviços extras
  if (Array.isArray(body.services)) {
    // Remove todos os serviços antigos do pedido
    await query("DELETE FROM order_services WHERE order_id = ?", [orderId]);
    // Insere os novos serviços
    for (const service of body.services) {
      if (service.name && service.value !== undefined && service.quantity !== undefined) {
        await query(
          "INSERT INTO order_services (order_id, nome, valor, quantidade) VALUES (?, ?, ?, ?)",
          [orderId, service.name, service.value, service.quantity]
        );
      }
    }
    
    // Atualizar o valor_total do pedido para incluir os serviços
    const itemsTotal = await query(`
      SELECT SUM(valor_total) as total 
      FROM order_items 
      WHERE order_id = ?
    `, [orderId]) as any[];
    
    const servicesTotal = await query(`
      SELECT SUM(valor * quantidade) as total 
      FROM order_services 
      WHERE order_id = ?
    `, [orderId]) as any[];
    
    const itemsSum = itemsTotal[0]?.total || 0;
    const servicesSum = servicesTotal[0]?.total || 0;
    const newTotal = itemsSum + servicesSum;
    
    await query("UPDATE orders SET valor_total = ? WHERE id = ?", [newTotal, orderId]);
  }

  // Atualizar status_finalizado do pedido
  if (body.status_finalizado !== undefined) {
    await query("UPDATE orders SET status_finalizado = ? WHERE id = ?", [body.status_finalizado, orderId]);
  }

  // Atualizar status_pedido do pedido
  if (body.status_pedido !== undefined) {
    await query("UPDATE orders SET status_pedido = ? WHERE id = ?", [body.status_pedido, orderId]);
  }

  // Buscar pedido + cliente (igual ao GET)
  const orders = await query(`
    SELECT o.*, 
      c.nome as cliente_nome, 
      c.endereco as cliente_endereco, 
      c.telefone as cliente_telefone, 
      c.email as cliente_email,
      c.cep as cliente_cep,
      c.cidade as cliente_cidade,
      c.estado as cliente_estado,
      c.pais as cliente_pais,
      c.nome_contato as cliente_attn,
      c.documento as cliente_documento
    FROM orders o
    LEFT JOIN customers c ON o.customer_id = c.id
    WHERE o.id = ?
  `, [orderId]) as any[];
  if (!orders || orders.length === 0) {
    return NextResponse.json({ success: false, error: "Pedido não encontrado" }, { status: 404 });
  }
  const order = orders[0];

  // Criar notificações para mudanças importantes de status
  if (body.status_finalizado === 'finalizado') {
    try {
      await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/api/notifications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: order.customer_id,
          type: "finalizado",
          message: `Seu pedido ${order.numero} foi finalizado.`,
          related_id: orderId
        })
      });
    } catch (e) {
      console.error("Erro ao criar notificação de pedido finalizado:", e);
    }
  }

  if (body.status_pedido === 'aprovado') {
    try {
      await fetch(`${process.env.NEXT_PUBLIC_BASE_URL || "http://localhost:3000"}/api/notifications`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          user_id: order.customer_id,
          type: "aprovado",
          message: `Seu pedido ${order.numero} foi aprovado.`,
          related_id: orderId
        })
      });
    } catch (e) {
      console.error("Erro ao criar notificação de pedido aprovado:", e);
    }
  }

  // Buscar itens do pedido (JOIN para pegar nome, código e imagem do produto)
  const items = await query(`
    SELECT oi.id, oi.descricao, oi.quantidade, oi.unidade, oi.preco_unitario, oi.valor_total, oi.valor_proforma, oi.ncm, oi.observacoes, oi.incluir_na_proforma, p.nome as produto_nome, p.codigo as produto_codigo, pi.file_path
    FROM order_items oi
    LEFT JOIN products p ON oi.product_id = p.id
    LEFT JOIN product_images pi ON pi.product_id = p.id AND pi.ativo = 1
    WHERE oi.order_id = ?
    GROUP BY oi.id
    ORDER BY oi.ordem, oi.id
  `, [orderId]) as any[];

  // Mapear itens para os campos esperados pelo frontend
  const mappedItems = (items ?? []).map(item => ({
    id: item.id,
    code: item.produto_codigo || "",
    name: item.produto_nome || item.descricao || "",
    quantity: item.quantidade || 0,
    unit: item.unidade || "",
    unitPrice: item.preco_unitario || 0,
    totalPrice: item.valor_total || 0,
    valorProforma: item.valor_proforma || null,
    ncm: item.ncm || "",
    notes: item.observacoes || "",
    incluir_na_proforma: item.incluir_na_proforma !== undefined ? item.incluir_na_proforma : 1,
    imageUrl: item.file_path || "/placeholder.svg",
  }));

  // Buscar serviços extras
  const services = await query("SELECT * FROM order_services WHERE order_id = ?", [orderId]) as any[];
  const mappedServices = (services ?? []).map(service => ({
    id: service.id,
    name: service.nome,
    value: service.valor,
    quantity: service.quantidade,
  }));

  const subtotal = mappedItems.reduce((sum, item) => sum + Number(item.totalPrice || 0), 0);
  const shipping = order.frete || order.shipping || 0;
  const taxes = order.impostos || order.taxes || 0;
  const totalServices = mappedServices.reduce((sum, service) => sum + (Number(service.value || 0) * Number(service.quantity || 1)), 0);
  const total = subtotal + shipping + taxes + totalServices;

  return NextResponse.json({
    success: true,
    data: {
      number: order.numero,
      date: order.data_pedido ? String(order.data_pedido).slice(0, 10) : '',
      approvalDate: order.data_aprovacao ? String(order.data_aprovacao).slice(0, 10) : '',
      estimatedDelivery: order.data_entrega_prevista ? String(order.data_entrega_prevista).slice(0, 10) : '',
      status_finalizado: order.status_finalizado, // <-- garantir que está presente
      ...order,
      cliente: {
        nome: order.cliente_nome || '',
        endereco: order.cliente_endereco || '',
        telefone: order.cliente_telefone || '',
        email: order.cliente_email || '',
        cep: order.cliente_cep || '',
        cidade: order.cliente_cidade || '',
        estado: order.cliente_estado || '',
        pais: order.cliente_pais || '',
        attn: order.cliente_attn || '',
        documento: order.cliente_documento || '',
      },
      items: mappedItems,
      services: mappedServices,
      subtotal,
      shipping,
      taxes,
      total,
    },
  });
}

export async function DELETE(req: NextRequest, { params }: { params: { id: string } }) {
  const orderId = params.id;
  // Buscar status do pedido
  const orders = await query("SELECT status FROM orders WHERE id = ?", [orderId]) as any[];
  if (!orders || orders.length === 0) {
    return NextResponse.json({ success: false, error: "Pedido não encontrado" }, { status: 404 });
  }
  const status = orders[0].status;
  if (status !== "pendente") {
    return NextResponse.json({ success: false, error: "Só é possível excluir pedidos pendentes." }, { status: 403 });
  }
  // Deletar pedido
  await query("DELETE FROM orders WHERE id = ?", [orderId]);
  return NextResponse.json({ success: true });
}
