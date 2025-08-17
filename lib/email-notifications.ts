import sgMail from "@sendgrid/mail"

// Configurar SendGrid com API Key
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY)
}

export interface EmailNotification {
  to: string
  subject: string
  html: string
  type: "new_account" | "suspicious_login" | "account_blocked"
}

// Função para enviar email usando SendGrid
export async function sendEmail(notification: EmailNotification) {
  try {
    // Verificar se a API Key está configurada
    if (!process.env.SENDGRID_API_KEY) {
      console.warn("SENDGRID_API_KEY não configurada. Email não enviado.")
      return { success: false, error: "API Key não configurada" }
    }

    // Verificar se o email de origem está configurado
    if (!process.env.EMAIL_FROM) {
      console.warn("EMAIL_FROM não configurado. Email não enviado.")
      return { success: false, error: "Email de origem não configurado" }
    }

    // Preparar mensagem
    const msg = {
      to: notification.to,
      from: process.env.EMAIL_FROM, // Email verificado no SendGrid
      subject: notification.subject,
      html: notification.html,
      categories: [notification.type, "inova-log"],
    }

    // Enviar email
    const response = await sgMail.send(msg)

    console.log(`📧 Email enviado: ${notification.type} para ${notification.to}`)

    return {
      success: true,
      messageId: response[0]?.headers["x-message-id"] || `sg_${Date.now()}`,
      statusCode: response[0]?.statusCode,
    }
  } catch (error) {
    console.error("Erro ao enviar email:", error)
    return {
      success: false,
      error: error.message,
      code: error.code,
    }
  }
}

// Os templates de email permanecem os mesmos
export function createNewAccountEmail(customerData: {
  nome: string
  email: string
  login: string
}) {
  return {
    to: customerData.email,
    subject: "Bem-vindo ao Sistema Inova-Log",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #2563eb;">Bem-vindo ao Sistema Inova-Log</h2>
        
        <p>Olá <strong>${customerData.nome}</strong>,</p>
        
        <p>Sua conta foi criada com sucesso no sistema Inova-Log!</p>
        
        <div style="background: #f3f4f6; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0;">Dados de Acesso:</h3>
          <p><strong>Login:</strong> ${customerData.login}</p>
          <p><strong>Email:</strong> ${customerData.email}</p>
          <p><em>Sua senha foi definida durante o cadastro.</em></p>
        </div>
        
        <p>Você pode acessar o sistema através do link:</p>
        <p><a href="${process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000"}/login" 
              style="background: #2563eb; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px;">
           Acessar Sistema
        </a></p>
        
        <p>Se você tiver alguma dúvida, entre em contato conosco.</p>
        
        <hr style="margin: 30px 0;">
        <p style="color: #6b7280; font-size: 12px;">
          Este é um email automático do sistema Inova-Log. Não responda este email.
        </p>
      </div>
    `,
    type: "new_account" as const,
  }
}

// Os outros templates permanecem iguais...
export function createSuspiciousLoginEmail(data: {
  nome: string
  email: string
  ipAddress: string
  userAgent: string
  timestamp: Date
}) {
  // Mesmo código que você já tem
  return {
    to: data.email,
    subject: "🚨 Tentativa de Login Suspeita - Inova-Log",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc2626;">🚨 Tentativa de Login Suspeita</h2>
        
        <p>Olá <strong>${data.nome}</strong>,</p>
        
        <p>Detectamos uma tentativa de login suspeita em sua conta:</p>
        
        <div style="background: #fef2f2; border: 1px solid #fecaca; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #dc2626;">Detalhes da Tentativa:</h3>
          <p><strong>Data/Hora:</strong> ${data.timestamp.toLocaleString("pt-BR")}</p>
          <p><strong>IP:</strong> ${data.ipAddress}</p>
          <p><strong>Navegador:</strong> ${data.userAgent}</p>
        </div>
        
        <p><strong>Se foi você:</strong> Ignore este email.</p>
        <p><strong>Se NÃO foi você:</strong> Entre em contato conosco imediatamente.</p>
        
        <p>Por segurança, recomendamos que você altere sua senha.</p>
        
        <hr style="margin: 30px 0;">
        <p style="color: #6b7280; font-size: 12px;">
          Este é um email automático do sistema Inova-Log. Não responda este email.
        </p>
      </div>
    `,
    type: "suspicious_login" as const,
  }
}

export function createAccountBlockedEmail(data: {
  nome: string
  email: string
  attemptsCount: number
  blockedUntil: Date
}) {
  // Mesmo código que você já tem
  return {
    to: data.email,
    subject: "🔒 Conta Temporariamente Bloqueada - Inova-Log",
    html: `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #dc2626;">🔒 Conta Temporariamente Bloqueada</h2>
        
        <p>Olá <strong>${data.nome}</strong>,</p>
        
        <p>Sua conta foi temporariamente bloqueada devido a múltiplas tentativas de login incorretas.</p>
        
        <div style="background: #fef2f2; border: 1px solid #fecaca; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="margin-top: 0; color: #dc2626;">Informações do Bloqueio:</h3>
          <p><strong>Tentativas:</strong> ${data.attemptsCount}</p>
          <p><strong>Bloqueado até:</strong> ${data.blockedUntil.toLocaleString("pt-BR")}</p>
        </div>
        
        <p>Por segurança, sua conta ficará bloqueada por 30 minutos.</p>
        <p>Após esse período, você poderá tentar fazer login novamente.</p>
        
        <p>Se você esqueceu sua senha, entre em contato com o administrador do sistema.</p>
        
        <hr style="margin: 30px 0;">
        <p style="color: #6b7280; font-size: 12px;">
          Este é um email automático do sistema Inova-Log. Não responda este email.
        </p>
      </div>
    `,
    type: "account_blocked" as const,
  }
}
