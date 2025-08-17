import { NextResponse } from "next/server";
import { query } from "@/lib/database";
import { RowDataPacket } from "mysql2";

export async function POST(
  req: Request,
  { params }: { params: { id: string; imageId: string } }
) {
  try {
    const { id: productId, imageId } = params;
    console.log(`🖼️ Definindo imagem ID: ${imageId} como capa do produto ID: ${productId}`);

    // 1. Buscar o caminho do arquivo da imagem que será a nova capa
    const [image] = (await query(
      "SELECT file_path FROM product_images WHERE id = ? AND product_id = ?",
      [imageId, productId]
    )) as RowDataPacket[];

    if (!image || !image.file_path) {
      return NextResponse.json(
        { success: false, message: "Imagem não encontrada ou não pertence a este produto." },
        { status: 404 }
      );
    }

    const newCoverUrl = image.file_path;

    // 2. Atualizar a tabela de produtos com a nova URL da imagem de capa
    await query("UPDATE products SET imagem_url = ? WHERE id = ?", [
      newCoverUrl,
      productId,
    ]);

    console.log(`✔️ Imagem de capa do produto ID: ${productId} atualizada para: ${newCoverUrl}`);

    return NextResponse.json({
      success: true,
      message: "Imagem de capa definida com sucesso!",
      newCoverUrl: newCoverUrl,
    });
    
  } catch (error: any) {
    console.error("❌ Erro ao definir imagem de capa:", error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 }
    );
  }
}