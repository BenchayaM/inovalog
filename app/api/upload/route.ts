import { type NextRequest, NextResponse } from "next/server"
import fs from "fs";
import path from "path";
import { query } from "@/lib/database";

export async function POST(request: NextRequest) {
  try {
    console.log("🔄 Iniciando upload via proxy...")

    // Obter o FormData bruto da requisição
    const formData = await request.formData()

    // Enviar diretamente para o endpoint PHP
    const url = "http://localhost/Inovalog/api-bridge/index.php?action=upload"
    console.log(`🌐 Enviando diretamente para: ${url}`)

    // Repassar o FormData exatamente como recebido
    const response = await fetch(url, {
      method: "POST",
      body: formData,
      // Não definir Content-Type para FormData
    })

    const responseText = await response.text()
    console.log(`📤 Resposta do servidor:`, responseText.substring(0, 500))

    // Tentar parsear como JSON
    try {
      const result = JSON.parse(responseText)
      console.log("✅ Upload bem-sucedido!")
      return NextResponse.json(result)
    } catch (parseError) {
      console.error("❌ Erro ao parsear JSON:", parseError)
      return NextResponse.json({
        success: false,
        message: "Resposta inválida do servidor",
        raw_response: responseText.substring(0, 500),
        url: url,
      })
    }
  } catch (error: any) {
    console.error("❌ Erro no upload:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Erro interno no upload",
        error: error.message,
      },
      { status: 500 },
    )
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const file = searchParams.get("file");
    if (!file) {
      return NextResponse.json({ success: false, message: "Arquivo não especificado" }, { status: 400 });
    }
    // Caminho absoluto do arquivo
    const filePath = path.join(process.cwd(), "api-bridge", "uploads", "products", file);
    // Remover arquivo do disco
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
    // Remover do banco de dados
    await query("DELETE FROM product_images WHERE filename = ?", [file]);
    return NextResponse.json({ success: true, message: "Imagem removida com sucesso" });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: "Erro ao remover imagem", error: error.message }, { status: 500 });
  }
}
