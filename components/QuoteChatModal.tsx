"use client"

import { useState, useEffect, useRef } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Send, MessageSquare, X } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"

interface Message {
  id: number
  quote_id: number
  sender_type: 'client' | 'admin'
  sender_id: number
  sender_name: string
  message: string
  created_at: string
}

interface QuoteChatModalProps {
  isOpen: boolean
  onClose: () => void
  quoteId: number
  quoteNumber: string | null
}

export default function QuoteChatModal({ isOpen, onClose, quoteId, quoteNumber }: QuoteChatModalProps) {
  const { t, currentLanguage } = useTranslation()
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  // Buscar mensagens
  const fetchMessages = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/quotes/${quoteId}/messages`)

      if (response.ok) {
        const data = await response.json()
        setMessages(data.messages || [])
        
        // Marcar mensagens como lidas (para o cliente)
        if (data.messages && data.messages.length > 0) {
          // Verificar se há mensagens do admin ou do cliente (dependendo do contexto)
          const hasMessages = data.messages.some((msg: any) => 
            msg.sender_type === 'admin' || msg.sender_type === 'client'
          )
          
          if (hasMessages) {
            // Marcar como lidas
            try {
              await fetch(`/api/quotes/${quoteId}/messages/read`, {
                method: "POST"
              })
            } catch (error) {
              console.error("Erro ao marcar mensagens como lidas:", error)
            }
          }
        }
      } else {
        console.error("Erro ao buscar mensagens")
      }
    } catch (error) {
      console.error("Erro ao buscar mensagens:", error)
    } finally {
      setLoading(false)
    }
  }

  // Enviar mensagem
  const sendMessage = async () => {
    if (!newMessage.trim()) {
      console.log("Debug: Não pode enviar mensagem", { 
        hasMessage: !!newMessage.trim(), 
        message: newMessage
      })
      return
    }

    setSending(true)
    console.log("Debug: Enviando mensagem", { quoteId, message: newMessage.trim() })
    
    try {
      const response = await fetch(`/api/quotes/${quoteId}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: newMessage.trim(),
          sender_type: "client"
        })
      })

      console.log("Debug: Resposta da API", { status: response.status, ok: response.ok })

      if (response.ok) {
        const data = await response.json()
        console.log("Debug: Dados da resposta", data)
        setMessages(prev => [...prev, data.message])
        setNewMessage("")
      } else {
        const errorData = await response.json()
        console.error("Erro ao enviar mensagem:", errorData)
        alert(`Erro ao enviar mensagem: ${errorData.error || 'Erro desconhecido'}`)
      }
    } catch (error) {
      console.error("Erro ao enviar mensagem:", error)
      alert(`Erro de conexão: ${error}`)
    } finally {
      setSending(false)
    }
  }

  // Auto-scroll para última mensagem
  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight
    }
  }, [messages])

  // Buscar mensagens quando modal abrir
  useEffect(() => {
    if (isOpen && quoteId) {
      fetchMessages()
    }
  }, [isOpen, quoteId])

  const formatTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString(currentLanguage === 'en' ? 'en-US' : 'pt-BR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[80vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare className="h-5 w-5" />
            {t("chat")} - {t("quote")} {quoteNumber || `#${quoteId}`}
          </DialogTitle>
        </DialogHeader>

        {/* Área de mensagens */}
        <div className="flex-1 min-h-0">
          <ScrollArea ref={scrollAreaRef} className="h-96">
            <div className="space-y-4 p-4">
              {loading ? (
                <div className="text-center py-8">
                  <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary mx-auto mb-2"></div>
                  <p className="text-sm text-muted-foreground">{t("loadingMessages")}</p>
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center py-8">
                  <MessageSquare className="h-8 w-8 mx-auto mb-2 text-muted-foreground" />
                  <p className="text-sm text-muted-foreground">{t("noMessagesYet")}</p>
                  <p className="text-xs text-muted-foreground">{t("startConversationBySendingMessage")}</p>
                </div>
              ) : (
                messages.map((message) => (
                  <div
                    key={message.id}
                    className={`flex ${message.sender_type === 'client' ? 'justify-end' : 'justify-start'}`}
                  >
                    <div
                      className={`max-w-xs lg:max-w-md px-4 py-2 rounded-lg ${
                        message.sender_type === 'client'
                          ? 'bg-primary text-primary-foreground'
                          : 'bg-muted'
                      }`}
                    >
                      <div className="text-sm font-medium mb-1">
                        {message.sender_name}
                      </div>
                      <div className="text-sm whitespace-pre-wrap">
                        {message.message}
                      </div>
                      <div className={`text-xs mt-1 ${
                        message.sender_type === 'client' ? 'text-primary-foreground/70' : 'text-muted-foreground'
                      }`}>
                        {formatTime(message.created_at)}
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Área de input */}
        <div className="border-t pt-4">
          <div className="flex gap-2">
            <Input
              placeholder={t("typeYourMessage")}
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              onKeyPress={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) {
                  e.preventDefault()
                  sendMessage()
                }
              }}
              disabled={sending}
            />
            <Button
              onClick={sendMessage}
              disabled={!newMessage.trim() || sending}
              size="sm"
            >
              <Send className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
} 