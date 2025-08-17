import { NextResponse } from "next/server"
import { query } from "@/lib/database"
import bcrypt from "bcryptjs"
import {
  logLoginAttempt,
  checkLoginAttempts,
  incrementLoginAttempts,
  clearLoginAttempts,
  createSession,
} from "@/lib/auth-utils"
import { sendEmail, createSuspiciousLoginEmail, createAccountBlockedEmail } from "@/lib/email-notifications"

function getClientIP(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for")
  const realIP = request.headers.get("x-real-ip")

  if (forwarded) {
    return forwarded.split(",")[0].trim()
  }

  if (realIP) {
    return realIP
  }

  return "unknown"
}

export async function POST(request: Request) {
  const ipAddress = getClientIP(request)
  const userAgent = request.headers.get("user-agent") || "unknown"
  let email: string | null = null
  let password: string | null = null

  try {
    const { email: receivedEmail, password: receivedPassword } = await request.json()

    email = receivedEmail
    password = receivedPassword

    if (!email || !password) {
      await logLoginAttempt({
        userType: "cliente",
        email: email || "unknown",
        ipAddress,
        userAgent,
        status: "failed",
        failureReason: "Email e senha são obrigatórios",
      })

      return NextResponse.json({ error: "Email e senha são obrigatórios" }, { status: 400 })
    }

    console.log("Tentativa de login para:", email, "IP:", ipAddress)

    // Verificar tentativas de login
    const loginCheck = await checkLoginAttempts(email, ipAddress)

    if (loginCheck.blocked) {
      await logLoginAttempt({
        userType: "cliente",
        email,
        ipAddress,
        userAgent,
        status: "blocked",
        failureReason: `Conta bloqueada até ${loginCheck.blockedUntil}`,
      })

      return NextResponse.json(
        {
          error: "Muitas tentativas de login. Conta temporariamente bloqueada.",
          blockedUntil: loginCheck.blockedUntil,
        },
        { status: 429 },
      )
    }

    // Verificação simples para admin (temporária)
    if (email === "admin@inova-log.com" && password === "admin123") {
      await clearLoginAttempts(email, ipAddress)

      const sessionToken = await createSession({
        userType: "admin",
        userId: 1,
        email: "admin@inova-log.com",
        ipAddress,
        userAgent,
      })

      await logLoginAttempt({
        userType: "admin",
        userId: 1,
        email: "admin@inova-log.com",
        ipAddress,
        userAgent,
        status: "success",
      })

      const response = NextResponse.json({
        success: true,
        message: "Login realizado com sucesso",
        user: {
          id: 1,
          nome: "Administrador",
          email: "admin@inova-log.com",
          tipo: "admin",
        },
      })

      if (sessionToken) {
        response.cookies.set("session-token", sessionToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: 24 * 60 * 60, // 24 horas
        })
      }

      return response
    }

    // Verificação para cliente de teste
    if (email === "cliente@inova-log.com" && password === "cliente123") {
      await clearLoginAttempts(email, ipAddress)

      const sessionToken = await createSession({
        userType: "cliente",
        userId: 2,
        email: "cliente@inova-log.com",
        ipAddress,
        userAgent,
      })

      await logLoginAttempt({
        userType: "cliente",
        userId: 2,
        email: "cliente@inova-log.com",
        ipAddress,
        userAgent,
        status: "success",
      })

      const response = NextResponse.json({
        success: true,
        message: "Login realizado com sucesso",
        user: {
          id: 2,
          nome: "Cliente Teste",
          email: "cliente@inova-log.com",
          tipo: "cliente",
        },
      })

      if (sessionToken) {
        response.cookies.set("session-token", sessionToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: 24 * 60 * 60, // 24 horas
        })
      }

      return response
    }

    // Buscar usuário no banco de dados (tabela users)
    try {
      const users = await query("SELECT * FROM users WHERE email = ? AND ativo = 1", [email])

      if (users && (users as any[]).length > 0) {
        const user = (users as any[])[0]

        // Verificação simples de senha (sem hash por enquanto)
        if (user.senha_hash === password) {
          await clearLoginAttempts(email, ipAddress)

          const sessionToken = await createSession({
            userType: "admin",
            userId: user.id,
            email: user.email,
            ipAddress,
            userAgent,
          })

          await logLoginAttempt({
            userType: "admin",
            userId: user.id,
            email: user.email,
            ipAddress,
            userAgent,
            status: "success",
          })

          const response = NextResponse.json({
            success: true,
            message: "Login realizado com sucesso",
            user: {
              id: user.id,
              nome: user.nome,
              email: user.email,
              tipo: user.tipo,
            },
          })

          if (sessionToken) {
            response.cookies.set("session-token", sessionToken, {
              httpOnly: true,
              secure: process.env.NODE_ENV === "production",
              sameSite: "lax",
              maxAge: 24 * 60 * 60, // 24 horas
            })
          }

          return response
        }
      }

      // Buscar customers por email, login ou ID
      console.log("Buscando customer com email/login:", email)

      const customers = await query(
        `SELECT * FROM customers 
         WHERE (email = ? OR login = ?) 
         AND ativo = 1`,
        [email, email],
      )

      console.log("Customers encontrados:", customers?.length || 0)

      if (!customers || (customers as any[]).length === 0) {
        console.log("Customer não encontrado para:", email)

        await incrementLoginAttempts(email, ipAddress)
        await logLoginAttempt({
          userType: "cliente",
          email,
          ipAddress,
          userAgent,
          status: "failed",
          failureReason: "Customer não encontrado ou sem acesso",
        })

        return NextResponse.json({ error: "Credenciais inválidas ou acesso não autorizado" }, { status: 401 })
      }

      const customer = (customers as any[])[0]
      console.log("Customer encontrado:", {
        id: customer.id,
        login: customer.login,
        email: customer.email,
        ativo: customer.ativo,
        ativo_sistema: customer.ativo_sistema,
        status: customer.status,
        tem_senha: !!customer.senha_hash,
      })

      if (!customer.senha_hash) {
        console.log("Customer sem senha definida:", customer.login)

        await logLoginAttempt({
          userType: "cliente",
          userId: customer.id,
          email,
          loginAttempt: customer.login,
          ipAddress,
          userAgent,
          status: "failed",
          failureReason: "Senha não definida",
        })

        return NextResponse.json({ error: "Acesso ao sistema não configurado" }, { status: 401 })
      }

      // Verificar se o cliente está ativo no sistema
      if (customer.ativo_sistema !== 1) {
        console.log("Customer não ativo no sistema:", customer.login)
        return NextResponse.json({ error: "Acesso ao sistema não autorizado" }, { status: 401 })
      }

      // Verificar se o status está correto
      if (customer.status !== 'ativo') {
        console.log("Customer com status incorreto:", customer.login, "Status:", customer.status)
        return NextResponse.json({ error: "Acesso ao sistema não autorizado" }, { status: 401 })
      }

      // Verificação de senha com bcrypt
      console.log("🔍 Verificando senha para customer:", customer.login)
      console.log("🔍 Senha fornecida:", password)
      console.log("🔍 Hash da senha:", customer.senha_hash)
      
      const senhaValida = await bcrypt.compare(password, customer.senha_hash)
      console.log("✅ Senha válida:", senhaValida)

      if (!senhaValida) {
        console.log("Senha inválida para customer:", customer.login)

        await incrementLoginAttempts(email, ipAddress)

        // Verificar se deve enviar email de tentativa suspeita
        const updatedCheck = await checkLoginAttempts(email, ipAddress)
        if (updatedCheck.attemptsCount >= 3) {
          try {
            await sendEmail(
              createSuspiciousLoginEmail({
                nome: customer.nome,
                email: customer.email,
                ipAddress,
                userAgent,
                timestamp: new Date(),
              }),
            )
          } catch (emailError) {
            console.error("Erro ao enviar email de tentativa suspeita:", emailError)
          }
        }

        // Se foi bloqueado, enviar email de bloqueio
        if (updatedCheck.blocked) {
          try {
            await sendEmail(
              createAccountBlockedEmail({
                nome: customer.nome,
                email: customer.email,
                attemptsCount: updatedCheck.attemptsCount,
                blockedUntil: new Date(updatedCheck.blockedUntil),
              }),
            )
          } catch (emailError) {
            console.error("Erro ao enviar email de bloqueio:", emailError)
          }
        }

        await logLoginAttempt({
          userType: "cliente",
          userId: customer.id,
          email,
          loginAttempt: customer.login,
          ipAddress,
          userAgent,
          status: "failed",
          failureReason: "Senha inválida",
        })

        return NextResponse.json({ error: "Credenciais inválidas" }, { status: 401 })
      }

      // Login bem-sucedido
      await clearLoginAttempts(email, ipAddress)

      const sessionToken = await createSession({
        userType: "cliente",
        userId: customer.id,
        email: customer.email,
        ipAddress,
        userAgent,
      })

      // Atualiza último acesso
      await query("UPDATE customers SET ultimo_acesso = NOW(), primeiro_acesso = 0 WHERE id = ?", [customer.id])

      await logLoginAttempt({
        userType: "cliente",
        userId: customer.id,
        email: customer.email,
        loginAttempt: customer.login,
        ipAddress,
        userAgent,
        status: "success",
      })

      console.log("Login bem-sucedido para customer:", customer.login)

      const response = NextResponse.json({
        success: true,
        message: "Login realizado com sucesso",
        user: {
          id: customer.id,
          nome: customer.nome,
          email: customer.email,
          tipo: "cliente",
          cliente_id: customer.id,
        },
      })

      if (sessionToken) {
        response.cookies.set("session-token", sessionToken, {
          httpOnly: true,
          secure: process.env.NODE_ENV === "production",
          sameSite: "lax",
          maxAge: 24 * 60 * 60, // 24 horas
        })
      }

      return response
    } catch (dbError) {
      console.error("Erro no banco:", dbError)

      await logLoginAttempt({
        userType: "cliente",
        email: email || "unknown",
        ipAddress,
        userAgent,
        status: "failed",
        failureReason: "Erro no banco de dados",
      })

      // Fallback para admin se banco falhar
      if (email === "admin@inova-log.com" && password === "admin123") {
        const response = NextResponse.json({
          success: true,
          message: "Login realizado com sucesso",
          user: {
            id: 1,
            nome: "Administrador",
            email: "admin@inova-log.com",
            tipo: "admin",
          },
        })

        return response
      }
      return NextResponse.json({ error: "Erro de conexão com o banco de dados" }, { status: 500 })
    }
  } catch (error) {
    console.error("Erro no login:", error)

    await logLoginAttempt({
      userType: "cliente",
      email: email || "unknown",
      ipAddress,
      userAgent,
      status: "failed",
      failureReason: "Erro interno do servidor",
    })

    return NextResponse.json({ error: "Erro interno do servidor" }, { status: 500 })
  }
}
