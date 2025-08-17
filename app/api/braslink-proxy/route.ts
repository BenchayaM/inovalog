import { type NextRequest, NextResponse } from "next/server"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log("🔄 Proxy POST para Braslink:", body)
    return await makeRequest(body)
  } catch (error: any) {
    console.error("❌ Erro no proxy POST:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Erro interno do proxy POST",
        error: error.message,
      },
      { status: 500 },
    )
  }
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const action = searchParams.get("action") || "status"

    console.log("🔄 Proxy GET para Braslink, action:", action)

    // Para GET, vamos fazer uma requisição direta
    const braslinkUrls = [
      `http://187.109.36.173/~inovalog/api-bridge/index.php?action=${action}`,
      `http://187.109.36.173/~inovalog/braslink-api/index.php?action=${action}`,
    ]

    let lastError = ""

    for (const url of braslinkUrls) {
      try {
        console.log(`🌐 Tentando GET: ${url}`)

        const response = await fetch(url, {
          method: "GET",
          headers: {
            Accept: "application/json",
            "User-Agent": "Vercel-Proxy/1.0",
          },
        })

        const responseText = await response.text()
        console.log(`📤 Resposta GET de ${url}:`, responseText.substring(0, 200))

        // Tentar parsear como JSON
        try {
          const result = JSON.parse(responseText)
          return NextResponse.json(result)
        } catch {
          // Se não for JSON válido, retornar como texto
          return NextResponse.json({
            success: false,
            message: "Resposta inválida do servidor",
            raw_response: responseText.substring(0, 500),
            url: url,
            status: response.status,
          })
        }
      } catch (error: any) {
        console.error(`❌ Erro GET em ${url}:`, error)
        lastError = error.message
        continue
      }
    }

    return NextResponse.json({
      success: false,
      message: "Falha em todas as URLs GET",
      error: lastError,
      urls_tested: braslinkUrls,
    })
  } catch (error: any) {
    console.error("❌ Erro no proxy GET:", error)
    return NextResponse.json(
      {
        success: false,
        message: "Erro interno do proxy GET",
        error: error.message,
      },
      { status: 500 },
    )
  }
}

async function makeRequest(body: any) {
  const braslinkUrls = [
    "http://187.109.36.173/~inovalog/api-bridge/index.php",
    "http://187.109.36.173/~inovalog/braslink-api/index.php",
  ]

  let lastError = ""

  for (const url of braslinkUrls) {
    try {
      console.log(`🌐 Tentando POST: ${url}`)

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
        },
        body: JSON.stringify(body),
      })

      const responseText = await response.text()
      console.log(`📤 Resposta POST de ${url}:`, responseText.substring(0, 200))

      // Tentar parsear como JSON
      try {
        const result = JSON.parse(responseText)
        return NextResponse.json(result)
      } catch {
        // Se não for JSON válido, retornar como texto
        return NextResponse.json({
          success: false,
          message: "Resposta inválida do servidor",
          raw_response: responseText.substring(0, 500),
          url: url,
          status: response.status,
        })
      }
    } catch (error: any) {
      console.error(`❌ Erro POST em ${url}:`, error)
      lastError = error.message
      continue
    }
  }

  return NextResponse.json({
    success: false,
    message: "Falha em todas as URLs POST",
    error: lastError,
    urls_tested: braslinkUrls,
  })
}
