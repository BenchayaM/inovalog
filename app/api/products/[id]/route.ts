import { NextResponse } from "next/server"
import { query } from "@/lib/database"
import { writeFile } from "fs/promises"
import path from "path"
import { format } from 'date-fns';
import { RowDataPacket } from "mysql2";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    console.log("🔍 Buscando produto ID:", id)

    const result = await query(
      `
      SELECT 
        p.*,
        c.nome as categoria_nome,
        g.nome as grupo_nome,
        sg.nome as subgrupo_nome,
        s.nome_empresa as fornecedor_nome
      FROM products p
      LEFT JOIN product_categories c ON p.categoria_id = c.id
      LEFT JOIN product_groups g ON p.grupo_id = g.id
      LEFT JOIN product_subgroups sg ON p.subgrupo_id = sg.id
      LEFT JOIN suppliers s ON p.supplier_id = s.id
      WHERE p.id = ?
    `,
      [id],
    ) as RowDataPacket[];

    if (!Array.isArray(result) || result.length === 0) {
      console.log("❌ Produto não encontrado para ID:", id)
      return NextResponse.json({ success: false, message: "Produto não encontrado" }, { status: 404 })
    }

    const product = result[0];
    
    const imageResults = await query(
      `SELECT id, file_path, original_name FROM product_images WHERE product_id = ?`,
      [id]
    );

    const images = Array.isArray(imageResults) ? imageResults.map((img: any) => ({
      id: img.id,
      url: img.file_path,
      name: img.original_name,
      is_cover: product.imagem_url === img.file_path,
    })) : [];

    console.log("✅ Produto encontrado:", product.nome);
    console.log("🖼️ Imagens encontradas:", images.length);

    return NextResponse.json({
      success: true,
      product: { ...product, images },
    });
  } catch (error: any) {
    console.error("❌ Erro ao buscar produto:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}

export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    const formData = await req.formData();
    console.log("📝 Atualizando produto ID:", id);

    const productData: { [key: string]: any } = {};
    const imageFiles: File[] = [];

    formData.forEach((value, key) => {
      if (key === 'imagens') {
        if (value instanceof File) {
          imageFiles.push(value);
        }
      } else if (key === 'ativo') {
         productData[key] = value === 'true' || value === '1';
      } else if (value !== 'null' && value !== 'undefined') {
        // Converter campos numéricos
        const numericFields = ['preco_base', 'preco_aquisicao', 'peso_unitario', 'comprimento', 'largura', 'altura', 'cbm_unitario', 'estoque_minimo', 'estoque_atual', 'espessura'];
        if (numericFields.includes(key)) {
          productData[key] = value === '' ? null : Number(value);
        } else {
          productData[key] = value;
        }
      }
    });

    // Validar e filtrar os dados do produto para garantir que apenas colunas existentes sejam atualizadas
    const validColumns = [
      'nome', 'codigo', 'categoria_id', 'grupo_id', 'subgrupo_id', 'imagem_url', 'supplier_id', 
      'descricao', 'especificacoes', 'unidade', 'preco_base', 'moeda', 'peso_unitario', 'dimensoes', 
      'cbm_unitario', 'estoque_minimo', 'estoque_atual', 'ncm', 'descricao_ncm', 'ex_tarifario', 
      'ativo', 'marca', 'modelo', 'preco_aquisicao', 'comprimento', 'largura', 'altura', 
      'espessura_mm', 'codigo_barras', 'origem', 'status', 'imagem_principal', 'tem_imagens'
    ];
    
    const productDataToUpdate: { [key: string]: any } = {};
    for (const col of validColumns) {
      if (productData.hasOwnProperty(col)) {
        productDataToUpdate[col] = productData[col];
      }
    }

    // Validação básica
    if (!productDataToUpdate.nome || !productDataToUpdate.codigo) {
      return NextResponse.json({ success: false, message: "Nome e código são obrigatórios" }, { status: 400 });
    }
    
    // Construir a query de atualização apenas com os campos válidos
    const updateFields = Object.keys(productDataToUpdate)
      .map(key => `${key} = ?`)
      .join(', ');

    if (!updateFields) {
      // Se não houver campos para atualizar (além das imagens), apenas loga e continua
      console.log("✔️ Nenhum campo do produto para atualizar, processando apenas imagens.");
    } else {
      const updateValues = Object.values(productDataToUpdate);
      const sql = `UPDATE products SET ${updateFields}, updated_at = NOW() WHERE id = ?`;
      updateValues.push(id);
      
      console.log("💾 Executando SQL de atualização:", sql, updateValues);
      await query(sql, updateValues);
    }

    // Lógica de upload de novas imagens - simplificada por enquanto
    if (imageFiles.length > 0) {
      console.log(`🖼️  Salvando ${imageFiles.length} novas imagens...`);
      for (const file of imageFiles) {
        try {
          const buffer = Buffer.from(await file.arrayBuffer());
          const originalFilename = file.name.replace(/ /g, "_");
          const timestamp = Date.now();
          const fileExtension = path.extname(originalFilename);
          const newFilename = `product_${timestamp}_${Math.random().toString(36).substring(2, 10)}${fileExtension}`;
          const savePath = path.join(process.cwd(), "public/uploads/products", newFilename);
          
          await writeFile(savePath, buffer);

          const imageUrl = `/uploads/products/${newFilename}`;

          await query(
            'INSERT INTO product_images (product_id, filename, original_name, file_path, mime_type) VALUES (?, ?, ?, ?, ?)',
            [id, newFilename, file.name, imageUrl, file.type]
          );
          console.log(`✔️ Imagem salva: ${newFilename}`);

        } catch (uploadError) {
          console.error(`❌ Erro ao salvar a imagem ${file.name}:`, uploadError);
          // Decide se quer continuar ou retornar um erro. Por enquanto, continua.
        }
      }
      // Opcional: Definir a primeira imagem enviada como capa se não houver uma.
      const productResult = await query("SELECT imagem_url FROM products WHERE id = ?", [id]) as RowDataPacket[];
      if (productResult[0] && !productResult[0].imagem_url) {
        const firstImageUrl = `/uploads/products/${path.basename(imageFiles[0].name)}`;
        await query("UPDATE products SET imagem_url = ? WHERE id = ?", [firstImageUrl, id]);
        console.log("⭐ Primeira imagem definida como capa.");
      }
    }

    return NextResponse.json({
      success: true,
      message: "Produto atualizado com sucesso!",
    });

  } catch (error: any) {
    console.error("❌ Erro ao atualizar produto:", error)
    // Se for erro de SQL, pode ser útil mostrar mais detalhes em dev
    if (error.code) {
        return NextResponse.json({ success: false, error: `Erro de banco de dados: ${error.code}`, details: error.message }, { status: 500 });
    }
    return NextResponse.json({ success: false, error: error.message }, { status: 500 });
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params
    console.log("🗑️ Excluindo produto ID:", id)

    // Verificar se produto existe
    const existingProduct = await query("SELECT nome FROM products WHERE id = ?", [id]) as RowDataPacket[]

    if (existingProduct.length === 0) {
      return NextResponse.json({ success: false, message: "Produto não encontrado" }, { status: 404 })
    }

    // Excluir produto
    await query("DELETE FROM products WHERE id = ?", [id])

    console.log("✅ Produto excluído:", existingProduct[0].nome)

    return NextResponse.json({
      success: true,
      message: "Produto excluído com sucesso!",
    })
  } catch (error: any) {
    console.error("❌ Erro ao excluir produto:", error)
    return NextResponse.json({ success: false, error: error.message }, { status: 500 })
  }
}
