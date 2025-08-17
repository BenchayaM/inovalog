import { NextRequest, NextResponse } from "next/server";
import fs from "fs";
import path from "path";

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    if (!file || typeof file === "string") {
      return NextResponse.json({ success: false, message: "Arquivo não enviado" }, { status: 400 });
    }
    // Verifica se é imagem
    if (!file.type.startsWith("image/")) {
      return NextResponse.json({ success: false, message: "Apenas imagens são permitidas" }, { status: 400 });
    }
    // Gera nome único
    const ext = file.name.split('.').pop();
    const fileName = `exporter_stamp_${Date.now()}.${ext}`;
    const savePath = path.join(process.cwd(), "public", "exporters-stamps", fileName);
    // Salva arquivo
    const arrayBuffer = await file.arrayBuffer();
    fs.writeFileSync(savePath, Buffer.from(arrayBuffer));
    // URL relativa para salvar no banco
    const url = `/exporters-stamps/${fileName}`;
    return NextResponse.json({ success: true, url });
  } catch (error: any) {
    return NextResponse.json({ success: false, message: "Erro ao fazer upload", error: error.message }, { status: 500 });
  }
} 