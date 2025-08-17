"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Send, MessageCircle } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"

interface PaymentChatProps {
  paymentId: number
  userType: "cliente" | "admin"
}

interface ChatMessage {
  id: number
  payment_id: number
  sender_type: "cliente" | "admin"
  message: string
  created_at: string
}

export default function PaymentChat({ paymentId, userType }: PaymentChatProps) {
  const { t } = useTranslation()
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [loading, setLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  // Normalizar userType para comparação
  const normalizedUserType = userType === "client" ? "cliente" : userType

  // Função para buscar mensagens
  const fetchMessages = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/payments/${paymentId}/chat`)
      const data = await response.json()
      
      if (data.success) {
        setMessages(data.data)
      } else {
        console.error("Erro ao buscar mensagens:", data.error)
      }
    } catch (error) {
      console.error("Erro ao buscar mensagens:", error)
    } finally {
      setLoading(false)
    }
  }

  // Função para enviar mensagem
  const sendMessage = async () => {
    if (!newMessage.trim() || sending) return

    setSending(true)
    
    try {
      const response = await fetch(`/api/payments/${paymentId}/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: newMessage.trim() }),
      })

      const data = await response.json()
      
      if (data.success) {
        // Adicionar a nova mensagem diretamente ao estado (como na cotação)
        setMessages(prev => [...prev, data.data])
        setNewMessage("")
        
        // Scroll para o final
        setTimeout(() => {
          if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: "smooth" })
          }
        }, 100)
      } else {
        console.error("Erro ao enviar mensagem:", data.error)
      }
    } catch (error) {
      console.error("Erro ao enviar mensagem:", error)
    } finally {
      setSending(false)
    }
  }





  // Função para lidar com clique no chat
  const handleChatClick = () => {
    fetchMessages()
  }

  // Buscar mensagens iniciais
  useEffect(() => {
    fetchMessages()
  }, [paymentId])

  // Scroll para o final quando novas mensagens chegarem
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages])

  // Formatar data
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString("pt-BR", {
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  return (
    <div className="space-y-4">
             {/* Área de Mensagens */}
       <div 
         className="h-64 border rounded-lg p-4 overflow-y-auto bg-gray-50 cursor-pointer"
         onClick={handleChatClick}
         title={t("clickToUpdateMessages")}
       >
        {loading ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
          </div>
        ) : messages.length > 0 ? (
          <div className="space-y-3">
            {messages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.sender_type === normalizedUserType ? "justify-end" : "justify-start"}`}
              >
                                 <div
                   className={`max-w-xs lg:max-w-md px-3 py-2 rounded-lg ${
                     msg.sender_type === normalizedUserType
                       ? "bg-blue-500 text-white"
                       : "bg-white border border-gray-200 text-gray-900"
                   }`}
                 >
                   <div className="text-sm">{msg.message}</div>
                   <div className={`text-xs mt-1 ${
                     msg.sender_type === normalizedUserType ? 'text-blue-100' : 'text-gray-500'
                   }`}>
                     {formatDate(msg.created_at)}
                   </div>
                 </div>
              </div>
            ))}
            <div ref={messagesEndRef} />
          </div>
                 ) : (
           <div className="text-center text-gray-500 py-8">
             {t("noMessagesYet")}
           </div>
         )}
      </div>

      {/* Input para Nova Mensagem */}
      <div className="flex gap-2">
                 <Input
           value={newMessage}
           onChange={(e) => setNewMessage(e.target.value)}
                       onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !sending) {
                e.preventDefault()
                sendMessage()
              }
            }}
           placeholder={t("typeYourMessage")}
           disabled={sending}
           className="flex-1"
         />
                                   <Button
            onClick={sendMessage}
            disabled={!newMessage.trim() || sending}
            size="sm"
            className="px-4"
          >
            {t("send")}
          </Button>
      </div>

      
    </div>
  )
}
