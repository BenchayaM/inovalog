import { NextRequest, NextResponse } from "next/server"
import { query } from "@/lib/database"
import { ResultSetHeader } from "mysql2"
import { writeFile } from 'fs/promises'
import path from 'path'
import fs from 'fs'

// GET - Buscar imagens de um produto
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = await params
    const productId = Number.parseInt(id)

    const images = await query(
      `
      SELECT * FROM product_images 
      WHERE product_id = ? 
      ORDER BY is_primary DESC, created_at ASC
    `,
      [productId],
    )

    return NextResponse.json({
      success: true,
      data: images,
    })
  } catch (error: any) {
    console.error("❌ Erro ao buscar imagens:", error)
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 },
    )
  }
}

// POST - Adicionar imagens a um produto
export async function POST(req: NextRequest, context: { params: { id: string } }) {
  const { id } = context.params
  const productId = parseInt(id, 10)
  if (isNaN(productId)) {
    return NextResponse.json({ message: 'ID de produto inválido' }, { status: 400 })
  }

  try {
    const formData = await req.formData()
    const files = formData.getAll('images') as File[]
    console.log('🟡 [UPLOAD] Recebidos', files.length, 'arquivos')

    if (files.length === 0) {
      console.log('🔴 [UPLOAD] Nenhum arquivo recebido!')
      return NextResponse.json({ message: 'Nenhuma imagem enviada' }, { status: 400 })
    }

    // Buscar o código do produto para usar no nome do arquivo
    const productResult = await query('SELECT codigo FROM products WHERE id = ?', [productId]) as any[]
    let productCode = 'PROD_' + productId
    
    if (productResult && productResult.length > 0) {
      productCode = productResult[0].codigo || productCode
    }

    // Contar quantas imagens já existem para este produto
    const imageCountResult = await query('SELECT COUNT(*) as count FROM product_images WHERE product_id = ?', [productId]) as any[]
    const currentImageCount = imageCountResult[0]?.count || 0

    const uploadedFilePaths = []

    for (let i = 0; i < files.length; i++) {
      const file = files[i]
      const bytes = await file.arrayBuffer()
      const buffer = Buffer.from(bytes)

      // Gerar nome único baseado no código do produto + sufixo numérico
      const fileExtension = path.extname(file.name)
      const suffix = currentImageCount + i + 1
      let fileName = `${productCode}_${suffix}${fileExtension}`
      
      // Verificar se o arquivo já existe e incrementar o sufixo se necessário
      let counter = 1
      const uploadDir = path.join(process.cwd(), 'public', 'uploads', 'products')
      while (fs.existsSync(path.join(uploadDir, fileName))) {
        fileName = `${productCode}_${suffix + counter}${fileExtension}`
        counter++
      }
      
      // Caminho para salvar o arquivo
      const filePath = path.join(uploadDir, fileName)
      console.log('🟢 [UPLOAD] Process.cwd():', process.cwd())
      console.log('🟢 [UPLOAD] Salvando arquivo em:', filePath)
      console.log('🟢 [UPLOAD] Diretório existe?', fs.existsSync(uploadDir))

      // Garante que o diretório de upload exista
      if (!fs.existsSync(uploadDir)) {
        fs.mkdirSync(uploadDir, { recursive: true })
        console.log('🟢 [UPLOAD] Diretório criado:', uploadDir)
      }

      try {
        await writeFile(filePath, buffer)
        console.log('🟢 [UPLOAD] Arquivo salvo com sucesso:', filePath)
        console.log('🟢 [UPLOAD] Arquivo existe após salvar?', fs.existsSync(filePath))
      } catch (writeError) {
        console.error('🔴 [UPLOAD] Erro ao salvar arquivo:', writeError)
        throw writeError
      }
      
      const publicPath = `/uploads/products/${fileName}`
      uploadedFilePaths.push(publicPath)

      // Salva no banco de dados
      const insertParams = [
        productId, 
        fileName, 
        file.name, 
        publicPath, 
        file.size, 
        file.type, 
        currentImageCount + i + 1
      ]
      
      const result = await query(
        'INSERT INTO product_images (product_id, filename, original_name, file_path, file_size, mime_type, ordem, ativo, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 1, NOW(), NOW())',
        insertParams as any[]
      )
      console.log('📝 Imagem registrada no banco:', fileName)
    }
    
    // Atualiza a flag `tem_imagens` na tabela de produtos
    const updateResult = await query('UPDATE products SET tem_imagens = 1, imagem_url = ? WHERE id = ?', [uploadedFilePaths[0], productId]);
    console.log('🟢 [UPLOAD] Atualização da tabela products:', updateResult);

    return NextResponse.json({ 
      success: true, 
      message: 'Imagens enviadas com sucesso!', 
      files: uploadedFilePaths 
    });

  } catch (error) {
    console.error('Erro no upload de imagem:', error);
    return NextResponse.json({ message: 'Erro interno do servidor' }, { status: 500 });
  }
}

// DELETE - Remover imagem
export async function DELETE(request: NextRequest, context: { params: { id: string } }) {
  try {
    const { searchParams } = new URL(request.url);
    const imageId = searchParams.get("imageId");
    const imageUrl = searchParams.get("imageUrl");

    if (!imageId && !imageUrl) {
      return NextResponse.json(
        {
          success: false,
          message: "ID ou URL da imagem é obrigatório",
        },
        { status: 400 },
      );
    }

    let whereClause = "";
    let params: (string | number)[] = [];

    if (imageId) {
      whereClause = "id = ?";
      params = [Number.parseInt(imageId)];
    } else if (imageUrl) {
      whereClause = "file_path = ?";
      params = [imageUrl];
    }

    const result = await query(
      `
      DELETE FROM product_images 
      WHERE ${whereClause}
    `,
      params,
    ) as ResultSetHeader;

    if (result.affectedRows === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Imagem não encontrada",
        },
        { status: 404 },
      );
    }

    // Opcional: Verificar se restaram imagens e atualizar a flag `tem_imagens`
    const remainingImages = await query('SELECT COUNT(*) as count FROM product_images WHERE product_id = ?', [context.params.id]) as any[];
    if (remainingImages[0].count === 0) {
      await query('UPDATE products SET tem_imagens = 0, imagem_url = NULL WHERE id = ?', [context.params.id]);
    }


    return NextResponse.json({
      success: true,
      message: "Imagem removida com sucesso",
    });
  } catch (error: any) {
    console.error("❌ Erro ao remover imagem:", error);
    return NextResponse.json(
      {
        success: false,
        error: error.message,
      },
      { status: 500 },
    );
  }
}