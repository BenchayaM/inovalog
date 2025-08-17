"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { useSearchParams, useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Clock,
  TrendingUp,
  CheckCircle,
  AlertCircle,
  Search,
  FileText,
  Filter,
  Upload,
  ImageIcon,
  Calendar,
  Eye,
  Camera,
  ArrowLeft,
  MessageSquare,
  X,
} from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"
import { formatDate } from "@/lib/date-utils"
import QuoteChatModal from "@/components/QuoteChatModal"


export default function QuotesPage() {
  const { t, currentLanguage } = useTranslation()
  const searchParams = useSearchParams()
  const router = useRouter()
  const action = searchParams.get("action")

  const [activeTab, setActiveTab] = useState("enviadas")
  const [statusFilter, setStatusFilter] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  // Novos estados para filtros de data
  const [dateFilter, setDateFilter] = useState("all")
  const [selectedDate, setSelectedDate] = useState("")
  const [showNewQuoteForm, setShowNewQuoteForm] = useState(false)
  const [editingQuote, setEditingQuote] = useState<any>(null)
  const [selectedImages, setSelectedImages] = useState<File[]>([])
  const [imagePreviews, setImagePreviews] = useState<string[]>([])

  // Estados para dados reais
  const [quotes, setQuotes] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [totalPages, setTotalPages] = useState(1)
  const [totalQuotes, setTotalQuotes] = useState(0)

  // Estados para o formulário
  const [formData, setFormData] = useState({
    descricao: "",
    observacoes: ""
  })
  const [sendingQuote, setSendingQuote] = useState(false)

  // Estados para o chat
  const [chatModal, setChatModal] = useState<{
    open: boolean
    quoteId: number | null
    quoteNumber: string | null
  }>({
    open: false,
    quoteId: null,
    quoteNumber: null
  })

  // Função para atualizar cotações quando chat for fechado
  const handleChatClose = () => {
    setChatModal({ open: false, quoteId: null, quoteNumber: null })
    // Recarregar cotações para atualizar indicadores
    fetchQuotes()
  }

  // Detectar ação pela URL
  useEffect(() => {
    if (action === "new") {
      setShowNewQuoteForm(true)
    }
  }, [action])

  // Buscar cotações da API
  useEffect(() => {
    fetchQuotes()
  }, [currentPage, statusFilter, searchQuery, activeTab, dateFilter, selectedDate])

  const fetchQuotes = async () => {
    setLoading(true)
    setError(null)
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: "10",
        tipo: activeTab // enviadas ou recebidas
      })

      if (statusFilter !== "all") {
        params.append("status", statusFilter)
      }

      if (searchQuery) {
        params.append("search", searchQuery)
      }

      if (dateFilter !== "all") {
        params.append("dateFilter", dateFilter)
        if (dateFilter === "specific" && selectedDate) {
          params.append("selectedDate", selectedDate)
        }
      }

      console.log("Buscando cotações com params:", params.toString())
      const response = await fetch(`/api/quotes/client?${params.toString()}`)
      const data = await response.json()

      console.log("Resposta da API:", data)

      if (data.success) {
        setQuotes(data.data)
        setTotalPages(data.pagination.totalPages)
        setTotalQuotes(data.pagination.total)
        console.log("Cotações carregadas:", data.data.length)
      } else {
        setError(data.error || "Erro ao carregar cotações")
      }
    } catch (err: any) {
      setError(err.message || "Erro ao carregar cotações")
      console.error("Erro ao buscar cotações:", err)
    } finally {
      setLoading(false)
    }
  }

  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || [])
    const newImages = [...selectedImages, ...files]
    setSelectedImages(newImages)

    // Criar previews
    files.forEach(file => {
      const reader = new FileReader()
      reader.onload = (e) => {
        setImagePreviews(prev => [...prev, e.target?.result as string])
      }
      reader.readAsDataURL(file)
    })
  }

  const removeImage = (index: number) => {
    const newImages = selectedImages.filter((_, i) => i !== index)
    const newPreviews = imagePreviews.filter((_, i) => i !== index)
    setSelectedImages(newImages)
    setImagePreviews(newPreviews)
  }

  // Funções para o formulário
  const handleFormChange = (field: string, value: string) => {
    setFormData(prev => ({ ...prev, [field]: value }))
  }

  const handleSubmitQuote = async () => {
    if (!formData.descricao.trim()) {
      alert(t("pleaseDescribeProductsYouNeed"))
      return
    }

    setSendingQuote(true)
    try {
      const submitData = new FormData()
      submitData.append("tipo", "unified") // Tipo unificado
      submitData.append("descricao", formData.descricao)
      submitData.append("observacoes", formData.observacoes)

      // Adicionar imagens se houver
      selectedImages.forEach((image, index) => {
        submitData.append("images", image)
      })

      const response = await fetch("/api/quotes", {
        method: "POST",
        body: submitData
      })

      const result = await response.json()

      if (result.success) {
        alert(t("quoteSentSuccessfully"))
        setShowNewQuoteForm(false)
        setFormData({ descricao: "", observacoes: "" })
        setSelectedImages([])
        setImagePreviews([])
        fetchQuotes() // Recarregar lista
      } else {
        alert(t("errorSendingQuote") + ": " + (result.error || t("unknownError")))
      }
    } catch (error) {
      console.error("Erro ao enviar cotação:", error)
      alert(t("errorSendingQuoteTryAgain"))
    } finally {
      setSendingQuote(false)
    }
  }

  const renderStatusBadge = (status: string) => {
    const statusConfig = {
      pendente: { label: t("pending"), color: "bg-yellow-100 text-yellow-800" },
      em_analise: { label: t("analyzing"), color: "bg-blue-100 text-blue-800" },
      respondida: { label: t("responded"), color: "bg-green-100 text-green-800" },
      aprovada: { label: t("approved"), color: "bg-green-100 text-green-800" },
      rejeitada: { label: t("rejected"), color: "bg-red-100 text-red-800" },
      expirada: { label: t("expired"), color: "bg-gray-100 text-gray-800" },
    }

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pendente

    return (
      <Badge className={config.color}>
        {config.label}
      </Badge>
    )
  }

  const formatDateLocal = (dateString: string) => {
    if (!dateString) return "-"
    return formatDate(dateString, currentLanguage)
  }

  const formatCurrency = (value: number, currency: string = "USD") => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: currency,
    }).format(value)
  }

  const renderQuoteForm = () => {
    return (
      <div className="container mx-auto p-4 md:p-6 space-y-6">
        <div className="flex items-center gap-4">
          <Button
            variant="outline"
            onClick={() => {
              setShowNewQuoteForm(false)
              setEditingQuote(null)
              setSelectedImages([])
              setImagePreviews([])
            }}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            {t("back")}
          </Button>
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-blue-100">
              <FileText className="h-6 w-6 text-blue-600" />
            </div>
            <div>
              <h1 className="text-2xl font-bold">{t("newQuoteRequest")}</h1>
              <p className="text-muted-foreground">{t("describeProductsYouNeed")}</p>
            </div>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>{t("requestDetails")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Descrição geral */}
            <div>
                              <label className="block text-sm font-medium mb-2">
                  {t("productDescription")}
                </label>
              <Textarea
                placeholder={t("describeProductsPlaceholder")}
                rows={4}
                value={formData.descricao}
                onChange={(e) => handleFormChange("descricao", e.target.value)}
              />
            </div>

            {/* Upload de imagens (opcional) */}
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  {t("productPhotos")} ({t("optional")})
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                  <Upload className="h-8 w-8 mx-auto mb-2 text-gray-400" />
                  <p className="text-sm text-gray-600 mb-2">
                    {t("dragPhotosHereOrClickToSelect")}
                  </p>
                  <input
                    type="file"
                    multiple
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                    id="image-upload"
                  />
                  <label
                    htmlFor="image-upload"
                    className="cursor-pointer bg-primary text-primary-foreground px-4 py-2 rounded-md hover:bg-primary/90"
                  >
                    {t("selectPhotos")}
                  </label>
                </div>
              </div>

              {/* Preview das imagens */}
              {imagePreviews.length > 0 && (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  {imagePreviews.map((preview, index) => (
                    <div key={index} className="relative">
                      <img
                        src={preview}
                        alt={`Preview ${index + 1}`}
                        className="w-full h-24 object-cover rounded-lg"
                      />
                      <Button
                        variant="destructive"
                        size="sm"
                        className="absolute -top-2 -right-2 h-6 w-6 p-0"
                        onClick={() => removeImage(index)}
                      >
                        <X className="h-3 w-3" />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Observações adicionais */}
            <div>
                              <label className="block text-sm font-medium mb-2">
                  {t("messageForAdministrator")}
                </label>
              <Textarea
                placeholder={t("additionalDetailsPlaceholder")}
                rows={4}
                value={formData.observacoes}
                onChange={(e) => handleFormChange("observacoes", e.target.value)}
              />
              <p className="text-xs text-gray-500 mt-1">
                {t("administratorCanRespondBeforeFinalizing")}
              </p>
            </div>

            {/* Botão de envio */}
            <div className="flex justify-end">
              <Button 
                className="w-full md:w-auto"
                onClick={handleSubmitQuote}
                disabled={sendingQuote}
              >
                {sendingQuote ? t("sending") : t("sendRequest")}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Lista de cotações
  const renderQuotesList = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">{t("loadingQuotes")}</p>
          </div>
        </div>
      )
    }

    if (error) {
      return (
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <AlertCircle className="h-8 w-8 text-destructive mx-auto mb-4" />
            <p className="text-destructive">{error}</p>
            <Button 
              onClick={fetchQuotes} 
              className="mt-4"
              variant="outline"
            >
              {t("tryAgain")}
            </Button>
          </div>
        </div>
      )
    }

    return (
      <div className="space-y-6">
        {/* Filtros */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
              <Input
                placeholder={t("searchByNumberOrProduct")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full md:w-48">
              <SelectValue placeholder={t("filterByStatus")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("allStatuses")}</SelectItem>
              <SelectItem value="pendente">{t("pending")}</SelectItem>
              <SelectItem value="em_analise">{t("analyzing")}</SelectItem>
              <SelectItem value="respondida">{t("responded")}</SelectItem>
              <SelectItem value="aprovada">{t("approved")}</SelectItem>
              <SelectItem value="rejeitada">{t("rejected")}</SelectItem>
              <SelectItem value="expirada">{t("expired")}</SelectItem>
            </SelectContent>
          </Select>
          <Select value={dateFilter} onValueChange={(value) => {
            setDateFilter(value)
            if (value !== 'specific') {
              setSelectedDate("")
            }
          }}>
            <SelectTrigger className="w-full md:w-48">
              <SelectValue placeholder={t("filterByDate")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("allPeriods")}</SelectItem>
              <SelectItem value="today">{t("today")}</SelectItem>
              <SelectItem value="week">{t("thisWeek")}</SelectItem>
              <SelectItem value="month">{t("thisMonth")}</SelectItem>
              <SelectItem value="year">{t("thisYear")}</SelectItem>
              <SelectItem value="specific">{t("specificDate")}</SelectItem>
            </SelectContent>
          </Select>
                        {dateFilter === 'specific' && (
                <Input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full md:w-40"
                  lang={currentLanguage === 'en-US' ? 'en' : 'pt-BR'}
                />
              )}
        </div>

        {/* Lista de cotações */}
        <div className="space-y-4">
          {quotes.map((quote) => (
            <Card key={quote.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="font-semibold text-lg">{quote.numero}</h3>
                      {renderStatusBadge(quote.status)}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm text-muted-foreground">
                      <div>
                        <p><strong>{t("date")}:</strong> {formatDateLocal(quote.data_solicitacao)}</p>
                        <p><strong>{t("items")}:</strong> {quote.total_items}</p>
                        {quote.valor_total && (
                                                      <p><strong>{t("value")}:</strong> {formatCurrency(quote.valor_total, quote.moeda)}</p>
                        )}
                      </div>
                      <div>
                        {quote.data_validade && (
                          <p><strong>{t("validUntil")}:</strong> {formatDateLocal(quote.data_validade)}</p>
                        )}
                        {quote.observacoes && (
                                                      <p><strong>{t("observations")}:</strong> {quote.observacoes.substring(0, 100)}...</p>
                        )}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    <Button 
                      variant="outline" 
                      size="sm"
                      onClick={() => router.push(`/quotes/${quote.id}`)}
                    >
                      <Eye className="h-4 w-4 mr-1" />
                      {t("viewDetails")}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setChatModal({
                        open: true,
                        quoteId: quote.id,
                        quoteNumber: quote.numero
                      })}
                      className={quote.unread_admin_messages > 0 ? "border-red-500 text-red-600 hover:bg-red-50" : ""}
                    >
                      <MessageSquare className={`h-4 w-4 mr-1 ${quote.unread_admin_messages > 0 ? "text-red-600" : ""}`} />
                      {t("chat")}
                      {quote.unread_admin_messages > 0 && (
                        <span className="ml-1 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5">
                          {quote.unread_admin_messages}
                        </span>
                      )}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}

          {quotes.length === 0 && !loading && (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">{t("noQuotesFound")}</h3>
              <p className="text-gray-500 mb-4">
                {searchQuery || statusFilter !== "all" 
                  ? t("tryAdjustingSearchFilters")
                  : t("startByCreatingYourFirstQuote")
                }
              </p>
              {!searchQuery && statusFilter === "all" && (
                <Button onClick={() => setShowNewQuoteForm(true)}>
                  {t("createFirstQuote")}
                </Button>
              )}
            </div>
          )}
        </div>

        {/* Paginação */}
        {totalPages > 1 && (
          <div className="flex justify-center">
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                disabled={currentPage === 1}
              >
                {t("previous")}
              </Button>
              <span className="flex items-center px-4">
                                  {t("page")} {currentPage} {t("of")} {totalPages}
              </span>
              <Button
                variant="outline"
                onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage === totalPages}
              >
                {t("next")}
              </Button>
            </div>
          </div>
        )}
      </div>
    )
  }

  if (showNewQuoteForm) {
    return renderQuoteForm()
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">{t("quoteRequests")}</h1>
          <p className="text-muted-foreground">{t("manageYourQuoteRequests")}</p>
        </div>
        <Button onClick={() => setShowNewQuoteForm(true)}>
          <FileText className="h-4 w-4 mr-2" />
          {t("newQuote")}
        </Button>
      </div>

      {/* Tabs para Enviadas e Recebidas */}
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="enviadas">{t("sent")}</TabsTrigger>
          <TabsTrigger value="recebidas">{t("received")}</TabsTrigger>
        </TabsList>
        
        <TabsContent value="enviadas">
          {renderQuotesList()}
        </TabsContent>
        
        <TabsContent value="recebidas">
          {renderQuotesList()}
        </TabsContent>
      </Tabs>

      {/* Modal de Chat */}
      {chatModal.open && chatModal.quoteId && chatModal.quoteNumber && (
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
