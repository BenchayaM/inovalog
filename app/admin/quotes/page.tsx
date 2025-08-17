"use client"

import React, { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { 
  Search, 
  Filter, 
  MessageSquare, 
  Eye, 
  ChevronDown,
  Clock,
  CheckCircle,
  XCircle
} from "lucide-react"
import QuoteChatModal from "@/components/QuoteChatModal"
import { useTranslation } from "@/lib/TranslationProvider"
import { formatDate } from "@/lib/date-utils"

interface Quote {
  id: number
  numero: string
  cliente_nome: string
  data_solicitacao: string
  data_validade: string
  status: string
  valor_total: number | null
  moeda: string
  observacoes: string
  resposta_admin: string | null
  created_at: string
  itens: any[]
  unread_client_messages: number
}

interface QuoteMessage {
  id: number
  quote_id: number
  sender_type: 'admin' | 'client'
  sender_name: string
  message: string
  created_at: string
}

export default function AdminQuotesPage() {
  const { t, currentLanguage } = useTranslation()
  const router = useRouter()
  const [quotes, setQuotes] = useState<Quote[]>([])
  const [loading, setLoading] = useState(true)
  const [searchTerm, setSearchTerm] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [currentPage, setCurrentPage] = useState(1)
  // Novos estados para filtros de data
  const [dateFilter, setDateFilter] = useState("all")
  const [selectedDate, setSelectedDate] = useState("")
  const [chatModal, setChatModal] = useState<{
    open: boolean
    quoteId: number | null
    quoteNumber: string | null
  }>({
    open: false,
    quoteId: null,
    quoteNumber: null
  })

  // Buscar cotações
  const fetchQuotes = async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/quotes")
      const data = await response.json()
      
      if (data.success) {
        setQuotes(data.data)
      } else {
        console.error("Erro ao buscar cotações:", data.error)
      }
    } catch (error) {
      console.error("Erro ao buscar cotações:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchQuotes()
  }, [])

  // Filtrar cotações
  const filteredQuotes = quotes.filter(quote => {
    const matchesSearch = quote.numero.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         quote.cliente_nome.toLowerCase().includes(searchTerm.toLowerCase())
    
    const matchesStatus = statusFilter === "all" || quote.status === statusFilter
    
    // Filtro por data
    let matchesDate = true
    if (dateFilter !== "all") {
      const quoteDate = new Date(quote.data_solicitacao)
      const today = new Date()
      
      switch (dateFilter) {
        case "today":
          const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate())
          const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59)
          matchesDate = quoteDate >= todayStart && quoteDate <= todayEnd
          break
        case "week":
          const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
          matchesDate = quoteDate >= weekAgo
          break
        case "month":
          const monthAgo = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate())
          matchesDate = quoteDate >= monthAgo
          break
        case "year":
          const yearAgo = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate())
          matchesDate = quoteDate >= yearAgo
          break
        case "specific":
          if (selectedDate) {
            const quoteDateString = quoteDate.toISOString().split('T')[0]
            matchesDate = quoteDateString === selectedDate
          }
          break
      }
    }
    
    return matchesSearch && matchesStatus && matchesDate
  })

  // Paginação
  const quotesPerPage = 10
  const totalPages = Math.ceil(filteredQuotes.length / quotesPerPage)
  const startIndex = (currentPage - 1) * quotesPerPage
  const endIndex = startIndex + quotesPerPage
  const currentQuotes = filteredQuotes.slice(startIndex, endIndex)

  // Resetar página quando mudar filtros
  useEffect(() => {
    setCurrentPage(1)
  }, [searchTerm, statusFilter, dateFilter, selectedDate])



  // Função para atualizar cotações quando chat for fechado
  const handleChatClose = () => {
    setChatModal({ open: false, quoteId: null, quoteNumber: null })
    fetchQuotes() // Recarregar para atualizar indicadores
  }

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

  if (loading) {
    return (
      <div className="container mx-auto p-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto"></div>
            <p className="mt-2 text-gray-600">{t("loadingQuotes")}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">{t("quotesAdministrator")}</h1>
          <p className="text-sm text-gray-600">{t("manageAllQuoteRequests")}</p>
        </div>
      </div>

      {/* Card principal */}
              <Card>
          <CardHeader>
            <CardTitle>{t("quoteRequests")}</CardTitle>
          </CardHeader>
        <CardContent>
          {/* Filtros */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder={t("searchNumberClientProduct")}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <div className="flex items-center gap-2">
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-2 text-sm"
              >
                <option value="all">{t("all_statuses")}</option>
                <option value="pendente">{t("pending")}</option>
                <option value="em_analise">{t("analyzing")}</option>
                <option value="finalizada">{t("finished")}</option>
                <option value="cancelada">{t("cancelled")}</option>
              </select>
              <Filter className="h-4 w-4 text-gray-400" />
            </div>
            <div className="flex items-center gap-2">
              <select
                value={dateFilter}
                onChange={(e) => {
                  setDateFilter(e.target.value)
                  if (e.target.value !== 'specific') {
                    setSelectedDate("")
                  }
                }}
                className="border border-gray-300 rounded-md px-3 py-2 text-sm"
              >
                <option value="all">{t("allPeriods")}</option>
                <option value="today">{t("today")}</option>
                <option value="week">{t("thisWeek")}</option>
                <option value="month">{t("thisMonth")}</option>
                <option value="year">{t("thisYear")}</option>
                <option value="specific">{t("specificDate")}</option>
              </select>
              {dateFilter === 'specific' && (
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="border border-gray-300 rounded-md px-3 py-2 text-sm"
                  lang={currentLanguage === 'en-US' ? 'en' : 'pt-BR'}
                />
              )}
            </div>
          </div>

          {/* Tabela */}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-medium text-gray-700">{t("number")}</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">{t("client")}</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">{t("product")}</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">{t("date")}</th>

                  <th className="text-left py-3 px-4 font-medium text-gray-700">{t("status")}</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-700">{t("actions")}</th>
                </tr>
              </thead>
              <tbody>
                {currentQuotes.map((quote) => (
                  <tr key={quote.id} className="border-b hover:bg-gray-50">
                    <td className="py-4 px-4">
                      <span className="font-medium text-gray-900">{quote.numero}</span>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                          <span className="text-xs font-medium text-gray-600">
                            {quote.cliente_nome.charAt(0)}
                          </span>
                        </div>
                        <span className="text-gray-900">{quote.cliente_nome}</span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="max-w-xs">
                        <p className="text-sm text-gray-900 truncate">
                          {quote.itens && quote.itens.length > 0 
                            ? quote.itens[0].descricao 
                            : quote.observacoes || t("descriptionNotAvailable")}
                        </p>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <span className="text-sm text-gray-600">
                        {formatDate(quote.data_solicitacao, currentLanguage)}
                      </span>
                    </td>

                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        {getStatusIcon(quote.status)}
                        <span className="text-sm font-medium">
                          {getStatusText(quote.status)}
                        </span>
                      </div>
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setChatModal({
                            open: true,
                            quoteId: quote.id,
                            quoteNumber: quote.numero
                          })}
                          className={quote.unread_client_messages > 0 ? "border-red-500 text-red-600 hover:bg-red-50" : ""}
                        >
                          <MessageSquare className={`h-4 w-4 mr-1 ${quote.unread_client_messages > 0 ? "text-red-600" : ""}`} />
                          {t("chat")}
                          {quote.unread_client_messages > 0 && (
                            <span className="ml-1 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5">
                              {quote.unread_client_messages}
                            </span>
                          )}
                        </Button>
                                                <Button
                          variant="outline"
                          size="sm"
                          onClick={() => router.push(`/admin/quotes/${quote.id}`)}
                        >
                          <Eye className="h-4 w-4 mr-1" />
                          {t("view")}
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Paginação */}
          {filteredQuotes.length > 0 && (
            <div className="flex justify-between items-center mt-6">
              <p className="text-sm text-gray-600">
                {t("showing")} {startIndex + 1}-{Math.min(endIndex, filteredQuotes.length)} {t("of")} {filteredQuotes.length} {t("quotes")}
              </p>
              {totalPages > 1 && (
                <div className="flex gap-2">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                  >
                    {t("previous")}
                  </Button>
                  
                  {/* Páginas */}
                  {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                    <Button
                      key={page}
                      variant={currentPage === page ? "default" : "outline"}
                      size="sm"
                      onClick={() => setCurrentPage(page)}
                    >
                      {page}
                    </Button>
                  ))}
                  
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                  >
                    {t("next")}
                  </Button>
                </div>
              )}
            </div>
          )}

          {filteredQuotes.length === 0 && (
            <div className="text-center py-8">
              <p className="text-gray-500">{t("noQuotesFound")}</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal de Chat */}
      {chatModal.open && chatModal.quoteId && (
        <QuoteChatModal
          isOpen={chatModal.open}
          onClose={handleChatClose}
          quoteId={chatModal.quoteId}
          quoteNumber={chatModal.quoteNumber}
        />
      )}
    </div>
  )
}
