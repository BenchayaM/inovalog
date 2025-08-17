import { NextRequest, NextResponse } from 'next/server'
import { query } from '@/lib/database'
import formidable from 'formidable'
import fs from 'fs'
import path from 'path'



async function getTotalProducts(
  whereClause: string,
  params: (string | number)[]
) {
  const totalQuery = `SELECT COUNT(*) as total FROM products p ${whereClause}`
  const totalResult = (await query(totalQuery, params)) as any[]
  return totalResult[0]?.total || 0
}

async function getProducts(
  whereClause: string,
  params: (string | number)[],
  limit: number,
  offset: number
) {
  const dataQuery = `
      SELECT 
        p.*,
        c.nome AS category_name,
        g.nome AS group_name,
        sg.nome AS subgroup_name,
        s.nome_empresa AS supplier_nome
      FROM products p
      LEFT JOIN product_categories c ON p.categoria_id = c.id
      LEFT JOIN product_groups g ON p.grupo_id = g.id
      LEFT JOIN product_subgroups sg ON p.subgrupo_id = sg.id
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      ${whereClause}
      ORDER BY p.created_at DESC
      LIMIT ? OFFSET ?
    `

  const dataParams = [...params, limit, offset]
  return query(dataQuery, dataParams)
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)

    const page = parseInt(searchParams.get('page') || '1', 10)
    const limit = parseInt(searchParams.get('limit') || '1000', 10)
    const offset = (page - 1) * limit

    const name = searchParams.get('name') || ''
    const categoryId = searchParams.get('categoryId') || 'all'
    const groupId = searchParams.get('groupId') || 'all'
    const subgroupId = searchParams.get('subgroupId') || 'all'

    let whereClause = ''
    const params: (string | number)[] = []
    const countParams: (string | number)[] = []

    if (name) {
      whereClause += (whereClause ? ' AND' : ' WHERE') + ' p.nome LIKE ?'
      params.push(`%${name}%`)
      countParams.push(`%${name}%`)
    }

    if (categoryId && categoryId !== 'all') {
      whereClause +=
        (whereClause ? ' AND' : ' WHERE') + ' p.categoria_id = ?'
      params.push(categoryId)
      countParams.push(categoryId)
    }

    if (groupId && groupId !== 'all') {
      whereClause += (whereClause ? ' AND' : ' WHERE') + ' p.grupo_id = ?'
      params.push(groupId)
      countParams.push(groupId)
    }

    if (subgroupId && subgroupId !== 'all') {
      whereClause += (whereClause ? ' AND' : ' WHERE') + ' p.subgrupo_id = ?'
      params.push(subgroupId)
      countParams.push(subgroupId)
    }

    const totalProducts = await getTotalProducts(whereClause, countParams)

    const products = await getProducts(whereClause, params, limit, offset)

    const productsWithImages = await Promise.all(
      (products as any[]).map(async product => {
        let images: any[] = []
        try {
          const imageResults = await query(
            'SELECT * FROM product_images WHERE product_id = ?',
            [product.id]
          )
          images = imageResults as any[]
        } catch (e) {
          console.error(
            `Erro ao buscar imagens para o produto ${product.id}:`,
            e
          )
        }
        return {
          ...product,
          images,
        }
      })
    )

    return NextResponse.json({
      products: productsWithImages,
      total: totalProducts,
      page,
      limit,
    })
  } catch (error) {
    console.error('Erro ao buscar produtos:', error)
    return NextResponse.json(
      { message: 'Erro ao buscar produtos.', error: (error as Error).message },
      { status: 500 }
    )
  }
}

export async function POST(request: Request) {
  try {
    // Verificar se é multipart/form-data
    const contentType = request.headers.get('content-type') || ''
    console.log('🔍 Content-Type:', contentType)
    
    if (contentType.includes('multipart/form-data')) {
      console.log('📁 Processando multipart/form-data')
      // Processar upload de arquivos
      return await handleMultipartUpload(request)
    } else {
      console.log('📄 Processando JSON')
      // Processar dados JSON
      return await handleJsonData(request)
    }
  } catch (error: any) {
    console.error('❌ Erro ao cadastrar produto:', error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

async function handleJsonData(request: Request) {
  const body = await request.json()
  
  console.log('📄 Dados JSON recebidos:', body)
  
  const {
    nome,
    codigo,
    descricao,
    categoria_id,
    grupo_id,
    subgrupo_id,
    supplier_id,
    preco_base,
    preco_aquisicao,
    peso_unitario,
    dimensoes,
    material,
    cor,
    tamanho,
    unidade,
    estoque_minimo,
    estoque_atual,
    ativo,
    marca,
    modelo,
    origem,
    comprimento,
    largura,
    altura,
    ncm,
    codigo_barras,
    descricao_ncm,
    ex_tarifario,
    espessura,
    moeda,
    cbm_unitario,
    imagens = [],
    // Campos com nomes diferentes do formulário
    categoryId,
    groupId,
    subgroupId,
    supplierId,
    espessura_mm,
    especificacoes,
    imagem_url,
    imagem_principal,
    tem_imagens,
    status
  } = body

  console.log('🔍 Valores extraídos do JSON:')
  console.log('  nome:', nome)
  console.log('  codigo:', codigo)
  console.log('  categoria_id:', categoria_id, 'categoryId:', categoryId)
  console.log('  ativo:', ativo)

  // Validações básicas
  if (!nome || !codigo) {
    console.log('❌ Validação falhou: nome ou código vazio')
    console.log('  nome:', nome)
    console.log('  codigo:', codigo)
    return NextResponse.json({ 
      success: false, 
      message: 'Nome e código são obrigatórios.' 
    }, { status: 400 })
  }

  // Verificar se o código já existe
  const existingProduct = await query(
    'SELECT id FROM products WHERE codigo = ?',
    [codigo]
  ) as any[]

  if (existingProduct.length > 0) {
    return NextResponse.json({ 
      success: false, 
      message: 'Código do produto já existe.' 
    }, { status: 400 })
  }

  // Mapear campos do formulário para colunas do banco (usando os nomes corretos)
  const productData = {
    nome: nome || null,
    codigo: codigo || null,
    categoria_id: categoria_id || categoryId || null,
    grupo_id: grupo_id || groupId || null,
    subgrupo_id: subgrupo_id || subgroupId || null,
    supplier_id: supplier_id || supplierId || null,
    descricao: descricao || null,
    especificacoes: especificacoes || null,
    unidade: unidade || 'UN',
    preco_base: preco_base || 0,
    moeda: moeda || 'USD',
    peso_unitario: peso_unitario || 0,
    dimensoes: dimensoes || null,
    cbm_unitario: cbm_unitario || 0,
    estoque_minimo: estoque_minimo || 0,
    estoque_atual: estoque_atual || 0,
    imagem_url: imagem_url || null,
    ncm: ncm || null,
    ativo: ativo === false ? 0 : 1,
    marca: marca || null,
    modelo: modelo || null,
    preco_aquisicao: preco_aquisicao || 0,
    comprimento: comprimento || 0,
    largura: largura || 0,
    altura: altura || 0,
    codigo_barras: codigo_barras || null,
    origem: origem || 'Nacional',
    status: status || 'ativo',
    imagem_principal: imagem_principal || null,
    tem_imagens: tem_imagens ? 1 : 0,
    descricao_ncm: descricao_ncm || null,
    ex_tarifario: ex_tarifario || null,
    espessura_mm: espessura_mm || 0
  }

  // Garante que o produto seja ativo por padrão, se não especificado
  if (productData.ativo === undefined || productData.ativo === null) {
    productData.ativo = 1;
  } else {
    // Converte booleano (true/false) para inteiro (1/0)
    productData.ativo = productData.ativo ? 1 : 0;
  }

  // Converte os campos 'id' para números, se existirem e forem necessários
  if (productData.categoria_id) productData.categoria_id = Number(productData.categoria_id);
  if (productData.grupo_id) productData.grupo_id = Number(productData.grupo_id);
  if (productData.subgrupo_id) productData.subgrupo_id = Number(productData.subgrupo_id);
  if (productData.supplier_id) productData.supplier_id = Number(productData.supplier_id);
  
  console.log('💾 Dados mapeados para inserção:', productData)

  // Inserir produto no banco - colunas reais e ordem correta
  const columns = Object.keys(productData);
  const values = Object.values(productData);
  const placeholders = columns.map(() => '?').join(', ');

  const sql = `INSERT INTO products (${columns.join(', ')}) VALUES (${placeholders})`;

  const productResult = await query(sql, values) as any;
  const productId = productResult.insertId;

  if (!productId) {
    throw new Error('Falha ao obter o ID do produto após a inserção.');
  }

  // Salvar imagens se fornecidas
  if (imagens && imagens.length > 0) {
    for (const imageUrl of imagens) {
      await query(
        'INSERT INTO product_images (product_id, file_path) VALUES (?, ?)',
        [productId, imageUrl]
      )
    }
  }

  return NextResponse.json({ 
    success: true, 
    message: 'Produto cadastrado com sucesso!',
    productId 
  })
}

async function handleMultipartUpload(request: Request) {
  try {
    const formData = await request.formData();
    
    const fields: { [key: string]: any } = {};
    const imageFiles: File[] = [];

    // Usando forEach para evitar problemas de iteração com a versão do TypeScript
    formData.forEach((value, key) => {
      if (key === 'images' && value instanceof File) {
        if (value.size > 0) {
          imageFiles.push(value);
        }
      } else {
        fields[key] = value;
      }
    });

    const productData = fields;

    // Renomeia o campo 'espessura' para 'espessura_mm' para corresponder à coluna do banco de dados
    if (productData.espessura !== undefined) {
      productData.espessura_mm = productData.espessura;
      delete productData.espessura;
    }

    // Garante que o produto seja ativo por padrão, se não especificado
    if (productData.ativo === undefined || productData.ativo === null) {
      productData.ativo = 1;
    } else {
      // Converte booleano (true/false) para inteiro (1/0)
      productData.ativo = productData.ativo ? 1 : 0;
    }

    // Converte os campos 'id' para números, se existirem e forem necessários
    if (productData.categoria_id) productData.categoria_id = Number(productData.categoria_id);
    if (productData.grupo_id) productData.grupo_id = Number(productData.grupo_id);
    if (productData.subgrupo_id) productData.subgrupo_id = Number(productData.subgrupo_id);
    if (productData.supplier_id) productData.supplier_id = Number(productData.supplier_id);
    
    // Constrói a query de inserção dinamicamente
    const columns = Object.keys(productData);
    const values = Object.values(productData);
    const placeholders = columns.map(() => '?').join(', ');

    const sql = `INSERT INTO products (${columns.join(', ')}) VALUES (${placeholders})`;

    const productResult = await query(sql, values) as any;
    const productId = productResult.insertId;

    if (!productId) {
      throw new Error('Falha ao obter o ID do produto após a inserção.');
    }

    // Lida com o upload de arquivos
    console.log(`🖼️ Encontrados ${imageFiles.length} arquivos de imagem para o produto ID: ${productId}.`);
    const imageUrls: string[] = [];
    for (const imageFile of imageFiles) {
      console.log(`  - Processando imagem: ${imageFile.name}`);
      const bytes = await imageFile.arrayBuffer();
      const buffer = Buffer.from(bytes);

      const newFileName = `product_${productId}_${Date.now()}${path.extname(imageFile.name || '.jpg')}`;
      const newPath = path.join(process.cwd(), 'public', 'uploads', 'products', newFileName);
      
      console.log(`    💾 Tentando salvar em: ${newPath}`);
      await fs.promises.writeFile(newPath, buffer);
      console.log(`    ✅ Imagem salva no disco.`);
      
      const imageUrl = `/uploads/products/${newFileName}`;
      imageUrls.push(imageUrl);

      const originalName = imageFile.name || 'unknown_filename';

      console.log(`    📝 Inserindo no banco de dados: product_images...`);
      await query(
        'INSERT INTO product_images (product_id, filename, original_name, file_path) VALUES (?, ?, ?, ?)', 
        [productId, newFileName, originalName, imageUrl]
      );
      console.log(`    ✅ Registro da imagem inserido.`);
    }

    // Atualiza a URL da imagem principal do produto
    if (imageUrls.length > 0) {
      console.log(`🔄 Atualizando imagem principal do produto...`);
      await query('UPDATE products SET imagem_url = ? WHERE id = ?', [imageUrls[0], productId]);
      console.log(`✅ Imagem principal atualizada.`);
    }
    
    return NextResponse.json({
        success: true,
        message: 'Produto cadastrado com sucesso!',
        product: { id: productId, ...productData, imageUrls }
    });

  } catch (error: any) {
    console.error('❌ Erro em handleMultipartUpload:', error);
    return NextResponse.json({ success: false, message: error.message || 'Erro ao processar formulário.' }, { status: 500 });
  }
}

async function handleProductUpdate(request: Request, productId: string) {
  // ... existing code ...
}
