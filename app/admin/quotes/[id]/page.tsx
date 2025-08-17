"use client"

import React, { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { 
  ArrowLeft, 
  Clock, 
  CheckCircle, 
  XCircle,
  User,
  Calendar,
  DollarSign,
  Package,
  MessageSquare,
  Image
} from "lucide-react"
import { Input } from "@/components/ui/input"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Send } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"

interface QuoteItem {
  id: number
  quote_id: number
  product_id: number | null
  descricao: string
  quantidade: number
  unidade: string
  preco_unitario: number
  valor_total: number
  observacoes: string
  ordem: number
  produto_nome: string
  produto_codigo: string
  produto_preco_base: number
  produto_moeda: string
}

interface QuoteImage {
  id: number
  quote_id: number
  file_name: string
  file_path: string
  ordem: number
  created_at: string
}

interface Message {
  id: number
  quote_id: number
  sender_type: 'client' | 'admin'
  sender_id: number
  sender_name: string
  message: string
  created_at: string
}

interface Quote {
  id: number
  numero: string
  cliente_nome: string
  cliente_email: string
  data_solicitacao: string
  data_validade: string
  status: string
  valor_total: number | null
  moeda: string
  observacoes: string
  resposta_admin: string | null
  created_at: string
  items: QuoteItem[] // Mudança: itens -> items para corresponder à API
  images: QuoteImage[]
  unread_client_messages: number
}

export default function AdminQuoteDetailPage({ params }: { params: { id: string } }) {
  const { t, currentLanguage } = useTranslation()
  const router = useRouter()
  const [quote, setQuote] = useState<Quote | null>(null)
  const [loading, setLoading] = useState(true)
  const [messages, setMessages] = useState<Message[]>([])
  const [newMessage, setNewMessage] = useState("")
  const [chatLoading, setChatLoading] = useState(false)
  const [sending, setSending] = useState(false)
  const scrollAreaRef = useRef<HTMLDivElement>(null)

  // Buscar detalhes da cotação
  const fetchQuote = async () => {
    setLoading(true)
    try {
      const response = await fetch(`/api/admin/quotes/${params.id}`)
      const data = await response.json()
      
      if (data.success) {
        setQuote(data.data)
      } else {
        console.error("Erro ao buscar cotação:", data.error)
      }
    } catch (error) {
      console.error("Erro ao buscar cotação:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchQuote()
  }, [params.id])

  // Buscar mensagens do chat
  const fetchMessages = async () => {
    setChatLoading(true)
    try {
      const response = await fetch(`/api/quotes/${params.id}/messages`)

      if (response.ok) {
        const data = await response.json()
        setMessages(data.messages || [])
        
        // Marcar mensagens como lidas
        if (data.messages && data.messages.length > 0) {
          try {
            await fetch(`/api/quotes/${params.id}/messages/read`, {
              method: "POST"
            })
          } catch (error) {
            console.error("Erro ao marcar mensagens como lidas:", error)
          }
        }
      } else {
        console.error("Erro ao buscar mensagens")
      }
    } catch (error) {
      console.error("Erro ao buscar mensagens:", error)
    } finally {
      setChatLoading(false)
    }
  }

  // Enviar mensagem
  const sendMessage = async () => {
    if (!newMessage.trim()) return

    setSending(true)
    
    try {
      const response = await fetch(`/api/quotes/${params.id}/messages`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          message: newMessage.trim(),
          sender_type: "admin"
        })
      })

      if (response.ok) {
        const data = await response.json()
        setMessages(prev => [...prev, data.message])
        setNewMessage("")
        
        // Scroll para o final
        setTimeout(() => {
          if (scrollAreaRef.current) {
            scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight
          }
        }, 100)
      } else {
        console.error("Erro ao enviar mensagem")
      }
    } catch (error) {
      console.error("Erro ao enviar mensagem:", error)
    } finally {
      setSending(false)
    }
  }

  // Formatar hora
  const formatTime = (dateString: string) => {
    return new Date(dateString).toLocaleTimeString(currentLanguage === 'en' ? 'en-US' : 'pt-BR', {
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  // Carregar mensagens quando a cotação for carregada
  useEffect(() => {
    if (quote) {
      fetchMessages()
    }
  }, [quote])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pendente":
        return <Clock className="h-4 w-4 text-yellow-600" />
      case "em_analise":
        return <CheckCircle className="h-4 w-4 text-blue-600" />
      case "finalizada":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "cancelada":
        return <XCircle className="h-4 w-4 text-red-600" />
      default:
        return <Clock className="h-4 w-4 text-gray-600" />
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case "pendente":
        return t("pending")
      case "em_analise":
        return t("analyzing")
      case "finalizada":
        return t("finished")
      case "cancelada":
        return t("cancelled")
      default:
        return status
    }
  }

  const formatCurrency = (value: number, currency: string = "USD") => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(value)
  }

    if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600">{t("loadingQuote")}</p>
          </div>
        </div>
      </div>
    )
  }

  if (!quote) {
    return (
      <div className="container mx-auto p-6">
        <div className="text-center">
          <p className="text-gray-500">{t("quoteNotFound")}</p>
          <Button variant="outline" size="icon" onClick={() => router.back()} className="mt-4">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-4">
          <Button variant="outline" size="icon" onClick={() => router.back()}>
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{quote.numero}</h1>
            <p className="text-sm text-gray-600">{t("quoteDetails")}</p>
          </div>
        </div>
        
        
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Informações Principais */}
        <div className="lg:col-span-2 space-y-6">
          {/* Status e Informações Básicas */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                {getStatusIcon(quote.status)}
                {getStatusText(quote.status)}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-gray-500" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">{quote.cliente_nome}</p>
                    <p className="text-xs text-gray-500">{quote.cliente_email}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-gray-500" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {new Date(quote.data_solicitacao).toLocaleDateString('pt-BR')}
                    </p>
                    <p className="text-xs text-gray-500">{t("requestDate")}</p>
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-gray-500" />
                  <div>
                    <p className="text-sm font-medium text-gray-900">
                      {new Date(quote.data_validade).toLocaleDateString('pt-BR')}
                    </p>
                    <p className="text-xs text-gray-500">{t("validityDate")}</p>
                  </div>
                </div>
                
                {quote.valor_total && (
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-gray-500" />
                    <div>
                      <p className="text-sm font-medium text-gray-900">
                        {formatCurrency(quote.valor_total, quote.moeda)}
                      </p>
                      <p className="text-xs text-gray-500">{t("totalValue")}</p>
                    </div>
                  </div>
                )}
              </div>
              
              {quote.observacoes && (
                <div>
                  <p className="text-sm font-medium text-gray-900 mb-1">{t("observations")}:</p>
                  <p className="text-sm text-gray-600">{quote.observacoes}</p>
                </div>
              )}
              
              {quote.resposta_admin && (
                <div>
                  <p className="text-sm font-medium text-gray-900 mb-1">{t("adminResponse")}:</p>
                  <p className="text-sm text-gray-600">{quote.resposta_admin}</p>
                </div>
              )}
            </CardContent>
          </Card>

                     {/* Itens da Cotação */}
           <Card>
             <CardHeader>
               <CardTitle className="flex items-center gap-2">
                 <Package className="h-4 w-4" />
                 {t("quoteItems")}
               </CardTitle>
             </CardHeader>
                           <CardContent>
                <div className="space-y-4">
                  {quote.items && quote.items.length > 0 ? (
                    quote.items.map((item, index) => (
                      <div key={item.id} className="border rounded-lg p-4">
                                                 <div className="flex justify-between items-start mb-2">
                           <div>
                             <p className="font-medium text-gray-900">
                               {item.descricao || item.produto_nome || t("clientDescription")}
                             </p>
                             {item.produto_codigo && item.produto_codigo !== 'N/A' && (
                               <p className="text-sm text-gray-500">
                                 {t("code")}: {item.produto_codigo}
                               </p>
                             )}
                           </div>
                           <Badge variant="outline">
                             {t("quantity")}: {item.quantidade} {item.unidade}
                           </Badge>
                         </div>
                        
                                                 <div className="flex flex-wrap gap-4 mt-2">
                           {item.preco_unitario > 0 && (
                             <p className="text-sm text-gray-600">
                               {t("unitPrice")}: {formatCurrency(item.preco_unitario, quote.moeda)}
                             </p>
                           )}
                           {item.produto_preco_base && item.produto_preco_base > 0 && (
                             <p className="text-sm text-gray-600">
                               {t("basePrice")}: {formatCurrency(item.produto_preco_base, item.produto_moeda)}
                             </p>
                           )}
                           {item.valor_total > 0 && (
                             <p className="text-sm text-gray-600">
                               {t("totalValue")}: {formatCurrency(item.valor_total, quote.moeda)}
                             </p>
                           )}
                         </div>
                        
                        {item.observacoes && (
                          <p className="text-sm text-gray-600 mt-2">
                            <strong>{t("observations")}:</strong> {item.observacoes}
                          </p>
                        )}
                      </div>
                    ))
                  ) : (
                    <p className="text-gray-500 text-center py-4">
                      {t("noItemsFoundInQuote")}
                    </p>
                  )}
                </div>
              </CardContent>
           </Card>

           {/* Imagens da Cotação */}
           <Card>
             <CardHeader>
               <CardTitle className="flex items-center gap-2">
                 <Image className="h-4 w-4" />
                 {t("quoteImages")}
               </CardTitle>
             </CardHeader>
             <CardContent>
               <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                 {quote.images && quote.images.length > 0 ? (
                   quote.images.map((image) => (
                     <div key={image.id} className="border rounded-lg overflow-hidden">
                       <img
                         src={image.file_path}
                         alt={image.file_name}
                         className="w-full h-48 object-cover"
                         onError={(e) => {
                           e.currentTarget.src = '/placeholder-image.png'
                         }}
                       />
                       <div className="p-3">
                         <p className="text-sm text-gray-600 truncate">{image.file_name}</p>
                         <p className="text-xs text-gray-500">
                           {new Date(image.created_at).toLocaleDateString('pt-BR')}
                         </p>
                       </div>
                     </div>
                   ))
                 ) : (
                   <p className="text-gray-500 text-center py-4 col-span-full">
                     {t("noImagesFoundInQuote")}
                   </p>
                 )}
               </div>
             </CardContent>
                       </Card>

            {/* Chat da Cotação */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquare className="h-4 w-4" />
                  {t("quoteChat")}
                  {quote.unread_client_messages > 0 && (
                    <span className="ml-1 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5">
                      {quote.unread_client_messages}
                    </span>
                  )}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {/* Área de mensagens */}
                  <div 
                    ref={scrollAreaRef}
                    className="h-64 border rounded-lg p-4 overflow-y-auto bg-gray-50"
                  >
                    {chatLoading ? (
                      <div className="flex items-center justify-center h-full">
                        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900"></div>
                      </div>
                    ) : messages.length > 0 ? (
                      <div className="space-y-3">
                        {messages.map((message) => (
                          <div
                            key={message.id}
                            className={`flex ${message.sender_type === 'admin' ? 'justify-end' : 'justify-start'}`}
                          >
                            <div
                              className={`max-w-xs lg:max-w-md px-3 py-2 rounded-lg ${
                                message.sender_type === 'admin'
                                  ? 'bg-blue-500 text-white'
                                  : 'bg-white border border-gray-200 text-gray-900'
                              }`}
                            >
                              <div className="text-sm">{message.message}</div>
                              <div className={`text-xs mt-1 ${
                                message.sender_type === 'admin' ? 'text-blue-100' : 'text-gray-500'
                              }`}>
                                {formatTime(message.created_at)}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <div className="text-center text-gray-500 py-8">
                        {t("noMessagesYet")}. {t("startConversation")}!
                      </div>
                    )}
                  </div>

                  {/* Campo de envio */}
                  <div className="flex gap-2">
                    <Input
                      value={newMessage}
                      onChange={(e) => setNewMessage(e.target.value)}
                      placeholder={t("typeYourMessage")}
                      onKeyPress={(e) => {
                        if (e.key === 'Enter' && !sending) {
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
              </CardContent>
            </Card>
         </div>

         {/* Sidebar */}
         <div className="space-y-6">
           {/* Informações Adicionais */}
           <Card>
             <CardHeader>
               <CardTitle>{t("information")}</CardTitle>
             </CardHeader>
             <CardContent className="space-y-3">
               <div>
                 <p className="text-xs text-gray-500">{t("quoteId")}</p>
                 <p className="text-sm font-medium">{quote.id}</p>
               </div>
               <div>
                 <p className="text-xs text-gray-500">{t("createdAt")}</p>
                 <p className="text-sm font-medium">
                   {new Date(quote.created_at).toLocaleString(currentLanguage === 'en' ? 'en-US' : 'pt-BR')}
                 </p>
               </div>
                               <div>
                  <p className="text-xs text-gray-500">{t("totalItems")}</p>
                  <p className="text-sm font-medium">{quote.items?.length || 0}</p>
                </div>
               <div>
                 <p className="text-xs text-gray-500">{t("totalImages")}</p>
                 <p className="text-sm font-medium">{quote.images?.length || 0}</p>
               </div>
             </CardContent>
           </Card>
         </div>
      </div>

      
    </div>
  )
} 