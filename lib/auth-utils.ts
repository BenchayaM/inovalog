import { executeQuery } from "@/lib/database"
import crypto from "crypto"

// Função para registrar tentativas de login
export async function logLoginAttempt(data: {
  userType: "admin" | "cliente"
  userId?: number
  email: string
  loginAttempt?: string
  ipAddress?: string
  userAgent?: string
  status: "success" | "failed" | "blocked"
  failureReason?: string
}) {
  try {
    await executeQuery(
      `INSERT INTO access_logs (
        user_type, user_id, email, login_attempt, ip_address, 
        user_agent, status, failure_reason, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
      [
        data.userType,
        data.userId || null,
        data.email,
        data.loginAttempt || data.email,
        data.ipAddress || null,
        data.userAgent || null,
        data.status,
        data.failureReason || null,
      ],
    )
  } catch (error) {
    console.error("Erro ao registrar log de acesso:", error)
  }
}

// Função para controlar tentativas de login
export async function checkLoginAttempts(email: string, ipAddress?: string) {
  try {
    const result = await executeQuery(
      `SELECT * FROM login_attempts 
       WHERE email = ? AND ip_address = ? 
       AND (blocked_until IS NULL OR blocked_until > NOW())`,
      [email, ipAddress || ""],
    )

    const attempts = result as any[]

    if (attempts.length > 0) {
      const attempt = attempts[0]

      // Se está bloqueado
      if (attempt.blocked_until && new Date(attempt.blocked_until) > new Date()) {
        return {
          blocked: true,
          attemptsCount: attempt.attempts_count,
          blockedUntil: attempt.blocked_until,
        }
      }

      // Se passou de 5 tentativas em 15 minutos
      if (attempt.attempts_count >= 5) {
        const blockedUntil = new Date(Date.now() + 30 * 60 * 1000) // 30 minutos

        await executeQuery(
          `UPDATE login_attempts 
           SET blocked_until = ?, attempts_count = attempts_count + 1 
           WHERE email = ? AND ip_address = ?`,
          [blockedUntil, email, ipAddress || ""],
        )

        return {
          blocked: true,
          attemptsCount: attempt.attempts_count + 1,
          blockedUntil,
        }
      }

      return {
        blocked: false,
        attemptsCount: attempt.attempts_count,
      }
    }

    return {
      blocked: false,
      attemptsCount: 0,
    }
  } catch (error) {
    console.error("Erro ao verificar tentativas de login:", error)
    return { blocked: false, attemptsCount: 0 }
  }
}

// Função para incrementar tentativas de login
export async function incrementLoginAttempts(email: string, ipAddress?: string) {
  try {
    await executeQuery(
      `INSERT INTO login_attempts (email, ip_address, attempts_count, last_attempt)
       VALUES (?, ?, 1, NOW())
       ON DUPLICATE KEY UPDATE 
       attempts_count = attempts_count + 1, 
       last_attempt = NOW()`,
      [email, ipAddress || ""],
    )
  } catch (error) {
    console.error("Erro ao incrementar tentativas de login:", error)
  }
}

// Função para limpar tentativas de login após sucesso
export async function clearLoginAttempts(email: string, ipAddress?: string) {
  try {
    await executeQuery(`DELETE FROM login_attempts WHERE email = ? AND ip_address = ?`, [email, ipAddress || ""])
  } catch (error) {
    console.error("Erro ao limpar tentativas de login:", error)
  }
}

// Função para criar sessão
export async function createSession(data: {
  userType: "admin" | "cliente"
  userId: number
  email: string
  ipAddress?: string
  userAgent?: string
}) {
  try {
    const sessionToken = crypto.randomBytes(32).toString("hex")
    const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 horas
    // Garantir formato UTC compatível com MySQL DATETIME/TIMESTAMP
    const expiresAtUTC = expiresAt.toISOString().slice(0, 19).replace('T', ' ')

    await executeQuery(
      `INSERT INTO user_sessions (
        session_token, user_type, user_id, email, ip_address, 
        user_agent, expires_at, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, NOW())`,
      [sessionToken, data.userType, data.userId, data.email, data.ipAddress || null, data.userAgent || null, expiresAtUTC],
    )

    return sessionToken
  } catch (error) {
    console.error("Erro ao criar sessão:", error)
    return null
  }
}

// Função para validar sessão
export async function validateSession(sessionToken: string) {
  try {
    const result = await executeQuery(
      `SELECT * FROM user_sessions 
       WHERE session_token = ? AND expires_at > NOW()`,
      [sessionToken],
    )

    const sessions = result as any[]
    console.log("DEBUG: validateSession - resultado da busca:", sessions)

    if (sessions.length > 0) {
      const session = sessions[0]
      console.log("DEBUG: validateSession - sessão encontrada:", session)
      // Atualizar última atividade
      await executeQuery(`UPDATE user_sessions SET last_activity = NOW() WHERE id = ?`, [session.id])
      return session
    }

    console.log("DEBUG: validateSession - sessão não encontrada ou expirada para token:", sessionToken)
    return null
  } catch (error) {
    console.error("Erro ao validar sessão:", error)
    return null
  }
}

// Função para limpar sessões expiradas
export async function cleanExpiredSessions() {
  try {
    await executeQuery(`DELETE FROM user_sessions WHERE expires_at < NOW()`)
  } catch (error) {
    console.error("Erro ao limpar sessões expiradas:", error)
  }
}

// Função para logout (invalidar sessão)
export async function invalidateSession(sessionToken: string) {
  try {
    await executeQuery(`DELETE FROM user_sessions WHERE session_token = ?`, [sessionToken])
  } catch (error) {
    console.error("Erro ao invalidar sessão:", error)
  }
}
