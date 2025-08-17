import { NextResponse } from "next/server";
import { query } from "@/lib/database";
import { unlink } from "fs/promises";
import path from "path";
import { RowDataPacket } from "mysql2";

export async function DELETE(
  req: Request,
  { params }: { params: { id: string; imageId: string } }
) {
  try {
    const { id: productId, imageId } = params;
    console.log(`🗑️ Tentando excluir imagem ID: ${imageId} do produto ID: ${productId}`);

    // 1. Buscar informações da imagem para pegar o caminho do arquivo
    const [image] = (await query(
      "SELECT file_path, product_id FROM product_images WHERE id = ?",
      [imageId]
    )) as RowDataPacket[];

    if (!image) {
      return NextResponse.json(
        { success: false, message: "Imagem não encontrada" },
        { status: 404 }
      );
    }

    if (image.product_id !== parseInt(productId, 10)) {
        return NextResponse.json(
            { success: false, message: "Imagem não pertence a este produto." },
            { status: 403 }
        );
    }

    // 2. Apagar o arquivo físico do servidor
    if (image.file_path) {
      const filePath = path.join(process.cwd(), "public", image.file_path);
      try {
        await unlink(filePath);
        console.log(`✔️ Arquivo físico excluído: ${filePath}`);
      } catch (fileError: any) {
        // Se o arquivo não existir, apenas logamos, mas continuamos para apagar do DB
        console.warn(`⚠️  Não foi possível apagar o arquivo físico (pode já ter sido removido): ${fileError.message}`);
      }
    }

    // 3. Apagar o registro da imagem do banco de dados
    await query("DELETE FROM product_images WHERE id = ?", [imageId]);
    console.log(`✔️ Registro da imagem ID: ${imageId} excluído do banco de dados`);

    // 4. [Bônus] Verificar se a imagem excluída era a de capa
    const [product] = await query("SELECT imagem_url FROM products WHERE id = ?", [productId]) as RowDataPacket[];
    if (product && product.imagem_url === image.file_path) {
        await query("UPDATE products SET imagem_url = NULL WHERE id = ?", [productId]);
        console.log(`✔️ Imagem de capa removida do produto ID: ${productId}`);
    }


    return NextResponse.json({
      success: true,
      message: "Imagem excluída com sucesso",
    });

  } catch (error: any) {
    console.error("❌ Erro ao excluir imagem:", error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}