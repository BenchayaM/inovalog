"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import {
  Search,
  Filter,
  Download,
  CreditCard,
  CheckCircle,
  Clock,
  AlertCircle,
  TrendingUp,
  DollarSign,
  Eye,
  FileText,
  Package,
  Truck,
  ArrowLeft,
} from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"
import { PedidoStatusBadge } from "@/components/PedidoStatusBadge"

export default function ClientPaymentsPage() {
  const { t, currentLanguage } = useTranslation()
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState("all")
  const [activeFilter, setActiveFilter] = useState("todos")
  const [customerId, setCustomerId] = useState<number | null>(null)
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  
  // Estados para filtros
  const [orderStatusFilter, setOrderStatusFilter] = useState("all")
  const [sortBy, setSortBy] = useState("date")
  const [dateFilter, setDateFilter] = useState("all")
  const [selectedDate, setSelectedDate] = useState("")
  
  // Estados para paginação
  const [currentPage, setCurrentPage] = useState(1)
  const [itemsPerPage] = useState(10)

  // Log de acesso à página
  useEffect(() => {
    console.log('=== LOG ACESSO PÁGINA PAGAMENTOS CLIENTE ===')
    console.log('Data/Hora:', new Date().toLocaleString('pt-BR'))
    console.log('URL:', window.location.href)
    console.log('User Agent:', navigator.userAgent)
    console.log('==============================================')
  }, [])

  // Buscar o ID do cliente logado
  useEffect(() => {
    async function fetchCustomerIdAndData() {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch("/api/check-current-auth", { credentials: "include" })
        const json = await res.json()
        if (json.success && json.authenticated && json.user?.id) {
          setCustomerId(json.user.id)
          
          // Log de dados do cliente
          console.log('=== LOG DADOS CLIENTE ===')
          console.log('Customer ID:', json.user.id)
          console.log('Data/Hora:', new Date().toLocaleString('pt-BR'))
          console.log('==========================')
          
          // Buscar extrato financeiro
          const res2 = await fetch(`/api/customers/${json.user.id}/financial-statement`)
          const data2 = await res2.json()
          if (data2.success) {
            setData(data2)
            
            // Log de dados financeiros
            console.log('=== LOG DADOS FINANCEIROS CLIENTE ===')
            console.log('Total de pagamentos:', data2.payments?.length || 0)
            console.log('Crédito disponível:', data2.clientCredit || 0)
            console.log('Total pago:', data2.totalPaid || 0)
            console.log('Dívida total:', data2.totalDebt || 0)
            console.log('Payments com status_finalizado:', data2.payments?.map(p => ({
              orderNumber: p.orderNumber,
              status: p.status,
              status_finalizado: p.status_finalizado
            })))
            console.log('Data/Hora:', new Date().toLocaleString('pt-BR'))
            console.log('=========================================')
          } else {
            setError(data2.error || "Erro ao buscar dados financeiros")
          }
        } else {
          setError("Não autenticado")
        }
      } catch (err) {
        setError("Erro ao buscar dados financeiros")
      } finally {
        setLoading(false)
      }
    }
    fetchCustomerIdAndData()
  }, [])

  // Resetar página quando mudar filtros
  useEffect(() => {
    setCurrentPage(1)
  }, [searchQuery, activeTab, activeFilter, orderStatusFilter, dateFilter, selectedDate, sortBy])

  // Função para renderizar o badge de status - usar o mesmo componente do admin
  const renderStatusBadge = (payment: any) => {
    return <PedidoStatusBadge status={payment.status as any} statusFinalizado={payment.status_finalizado} />
  }

  // Função para formatar valores monetários
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat("pt-BR", {
      style: "currency",
      currency: "USD",
      minimumFractionDigits: 2,
    })
      .format(value)
      .replace("US$", "$")
  }

  // Filtrar pagamentos
  const filteredPayments = data?.payments?.filter((payment: any) => {
    // Aplicar filtro de status baseado no activeFilter
    if (activeFilter !== "todos") {
      const remaining = Number(payment.remaining) || 0;
      const paidAmount = Number(payment.paidAmount) || 0;
      const orderValue = Number(payment.orderValue) || 0;
      
      switch (activeFilter) {
        case "pendente":
          // Pendente: valor restante > 0 e nada foi pago
          if (!(remaining > 0 && paidAmount === 0)) return false;
          break;
        case "parcial":
          // Parcial: valor restante > 0 e algo foi pago
          if (!(remaining > 0 && paidAmount > 0)) return false;
          break;
        case "pago":
          // Pago: valor restante <= 0 (pode ser negativo se há crédito)
          if (!(remaining <= 0 && paidAmount > 0)) return false;
          break;
        case "atrasado":
          // Atrasado: valor restante > 0 (qualquer dívida pendente)
          if (!(remaining > 0)) return false;
          break;
      }
    }

    // Filtro de status do pedido
    if (orderStatusFilter !== "all" && payment.status !== orderStatusFilter) {
      return false
    }

    // Filtro de data
    if (dateFilter !== "all") {
      const paymentDate = new Date(payment.dueDate || payment.orderDate)
      const today = new Date()
      
      switch (dateFilter) {
        case "today":
          const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate())
          const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59)
          if (paymentDate < todayStart || paymentDate > todayEnd) return false
          break
        case "week":
          const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
          if (paymentDate < weekAgo) return false
          break
        case "month":
          const monthAgo = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate())
          if (paymentDate < monthAgo) return false
          break
        case "year":
          const yearAgo = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate())
          if (paymentDate < yearAgo) return false
          break
        case "specific":
          if (selectedDate) {
            const paymentDateString = paymentDate.toISOString().split('T')[0]
            if (paymentDateString !== selectedDate) return false
          }
          break
      }
    }

    // Filtro de pesquisa
    if (
      searchQuery &&
      !payment.reference.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !payment.orderNumber.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false
    }
    // Remover filtros de aba que conflitam com os filtros de status de pagamento
    // Os filtros de status de pagamento já estão sendo aplicados acima
    return true
  }) || []

  // Ordenar pagamentos
  const sortedPayments = [...filteredPayments].sort((a, b) => {
    switch (sortBy) {
      case "date":
        return new Date(b.dueDate || b.orderDate).getTime() - new Date(a.dueDate || a.orderDate).getTime()
      case "reference":
        return a.reference.localeCompare(b.reference)
      case "orderNumber":
        return a.orderNumber.localeCompare(b.orderNumber)
      case "amount":
        return Number(b.orderValue) - Number(a.orderValue)
      default:
        return 0
    }
  })

  // Calcular paginação
  const totalItems = sortedPayments.length
  const totalPages = Math.ceil(totalItems / itemsPerPage)
  const startIndex = (currentPage - 1) * itemsPerPage
  const endIndex = startIndex + itemsPerPage
  const currentPayments = sortedPayments.slice(startIndex, endIndex)

  // Log de navegação
  useEffect(() => {
    console.log('=== LOG NAVEGAÇÃO CLIENTE ===')
    console.log('Página atual:', currentPage)
    console.log('Total de páginas:', totalPages)
    console.log('Itens por página:', itemsPerPage)
    console.log('Total de itens:', totalItems)
    console.log('Itens exibidos:', currentPayments.length)
    console.log('Data/Hora:', new Date().toLocaleString('pt-BR'))
    console.log('=============================')
  }, [currentPage, totalPages, totalItems, currentPayments.length])

  // Função para gerar páginas para exibição
  const getPageNumbers = (): Array<number | 'ellipsis'> => {
    const pages: Array<number | 'ellipsis'> = []
    const maxVisiblePages = 5

    if (totalPages <= maxVisiblePages) {
      // Mostrar todas as páginas se houver 5 ou menos
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i)
      }
    } else {
      // Lógica para mostrar páginas com ellipsis
      if (currentPage <= 3) {
        // Páginas iniciais
        for (let i = 1; i <= 4; i++) {
          pages.push(i)
        }
        pages.push('ellipsis')
        pages.push(totalPages)
      } else if (currentPage >= totalPages - 2) {
        // Páginas finais
        pages.push(1)
        pages.push('ellipsis')
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pages.push(i)
        }
      } else {
        // Páginas do meio
        pages.push(1)
        pages.push('ellipsis')
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i)
        }
        pages.push('ellipsis')
        pages.push(totalPages)
      }
    }

    return pages
  }

  // Função para renderizar tabela de pagamentos
  const renderPaymentsTable = (payments: any[], emptyMessage: string, emptySubMessage?: string) => {
    return (
      <div className="rounded-md border">
        <TooltipProvider>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("order")}</TableHead>
              <TableHead>{t("orderValue")}</TableHead>
              <TableHead>{t("paidAmount")}</TableHead>
              <TableHead>{t("remaining")}</TableHead>
              <TableHead>{t("status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {payments.length > 0 ? (
              payments.map((payment: any) => (
                <TableRow key={payment.id}>
                  <TableCell>
                    <div className="space-y-1">
                      <Link
                        href={`/payments/order/${payment.orderNumber}`}
                        className="text-primary hover:underline font-medium"
                      >
                        {payment.orderNumber}
                      </Link>
                      {payment.proformaNumber && (
                        <Tooltip delayDuration={0}>
                          <TooltipTrigger asChild>
                            <div className="text-xs text-green-600 font-medium cursor-pointer select-none">
                              {payment.proformaNumber}
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            {t("proformaValue")}: {formatCurrency(payment.piValue)}
                          </TooltipContent>
                        </Tooltip>
                      )}
                      {payment.remaining < 0 && (
                        <div className="text-xs text-green-600 font-medium">
                          +{formatCurrency(Math.abs(payment.remaining))} crédito gerado
                        </div>
                      )}
                    </div>
                  </TableCell>
                  <TableCell>{formatCurrency(payment.orderValue)}</TableCell>
                  <TableCell>{formatCurrency(payment.paidAmount)}</TableCell>
                  <TableCell>
                    <span className={`font-medium ${
                      payment.remaining < 0 
                        ? "text-green-600" 
                        : payment.remaining > 0 
                          ? "text-red-600" 
                          : "text-gray-600"
                    }`}>
                      {formatCurrency(payment.remaining)}
                    </span>
                  </TableCell>
                  <TableCell>{renderStatusBadge(payment)}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={6} className="text-center py-6">
                  <div className="flex flex-col items-center justify-center text-muted-foreground">
                    <CreditCard className="h-10 w-10 mb-2" />
                    <p>{emptyMessage}</p>
                    {emptySubMessage && <p className="text-sm">{emptySubMessage}</p>}
                  </div>
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
        </TooltipProvider>
      </div>
    )
  }

  // Função para renderizar paginação
  const renderPagination = () => {
    if (totalPages <= 1) return null

    const pageNumbers = getPageNumbers()

    return (
      <div className="mt-4 flex items-center justify-between">
        <div className="text-sm text-muted-foreground">
          {t("showingPayments").replace("{start}", (startIndex + 1).toString()).replace("{end}", Math.min(endIndex, totalItems).toString()).replace("{total}", totalItems.toString())}
        </div>
        <Pagination>
          <PaginationContent>
            <PaginationItem>
              <PaginationPrevious 
                href="#" 
                onClick={(e) => {
                  e.preventDefault()
                  if (currentPage > 1) setCurrentPage(currentPage - 1)
                }}
                className={currentPage <= 1 ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>
            
            {pageNumbers.map((page, index) => (
              <PaginationItem key={index}>
                {page === 'ellipsis' ? (
                  <PaginationEllipsis />
                ) : (
                  <PaginationLink
                    href="#"
                    onClick={(e) => {
                      e.preventDefault()
                      setCurrentPage(page as number)
                    }}
                    isActive={currentPage === page}
                  >
                    {page}
                  </PaginationLink>
                )}
              </PaginationItem>
            ))}
            
            <PaginationItem>
              <PaginationNext 
                href="#" 
                onClick={(e) => {
                  e.preventDefault()
                  if (currentPage < totalPages) setCurrentPage(currentPage + 1)
                }}
                className={currentPage >= totalPages ? "pointer-events-none opacity-50" : ""}
              />
            </PaginationItem>
          </PaginationContent>
        </Pagination>
      </div>
    )
  }

  if (loading) return <div>{t("loading")}</div>
  if (error) return <div className="text-red-600">{error}</div>
  if (!data) return null

  // Calcular totais
  const totalDebt = data.totalDebt
  const totalPaid = data.totalPaid
  const clientCredit = data.clientCredit

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">{t("payments")}</h1>
            <p className="text-muted-foreground">{t("manageAndTrackPayments")}</p>
          </div>
        </div>
      </div>

      {/* Cards de resumo */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">{t("clientCredit")}</p>
                <p className="text-2xl font-bold text-green-600">{formatCurrency(clientCredit)}</p>
                <p className="text-xs text-muted-foreground">{t("creditAvailableForFuturePurchases")}</p>
              </div>
              <div className="rounded-full bg-green-100 p-3">
                <DollarSign className="h-5 w-5 text-green-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">{t("totalPaid")}</p>
                <p className="text-2xl font-bold text-blue-600">{formatCurrency(totalPaid)}</p>
                <p className="text-xs text-muted-foreground">{t("totalValuePaid")}</p>
              </div>
              <div className="rounded-full bg-blue-100 p-3">
                <CheckCircle className="h-5 w-5 text-blue-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">{t("totalDebt")}</p>
                <p className="text-2xl font-bold text-red-600">{formatCurrency(totalDebt < 0 ? 0 : totalDebt)}</p>
                <p className="text-xs text-muted-foreground">{t("debtPendingToReceive")}</p>
              </div>
              <div className="rounded-full bg-red-100 p-3">
                <AlertCircle className="h-5 w-5 text-red-600" />
              </div>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="space-y-1">
                <p className="text-sm font-medium text-muted-foreground">{t("Total Orders")}</p>
                <p className="text-2xl font-bold text-purple-600">{formatCurrency(data?.payments?.reduce((sum: number, payment: any) => sum + (Number(payment.orderValue) || 0), 0) || 0)}</p>
                <p className="text-xs text-muted-foreground">{t("Total Orders Sum")}</p>
              </div>
              <div className="rounded-full bg-purple-100 p-3">
                <Package className="h-5 w-5 text-purple-600" />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros de Status */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2">
          <div className="bg-gray-100 rounded-lg p-1 flex">
            <button
              onClick={() => setActiveFilter("todos")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeFilter === "todos"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {t("todos")}
            </button>
            <button
              onClick={() => setActiveFilter("pendente")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeFilter === "pendente"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {t("pendente")}
            </button>
            <button
              onClick={() => setActiveFilter("parcial")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeFilter === "parcial"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {t("parcial")}
            </button>
            <button
              onClick={() => setActiveFilter("pago")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeFilter === "pago"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {t("pago")}
            </button>
            <button
              onClick={() => setActiveFilter("atrasado")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeFilter === "atrasado"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {t("atrasado")}
            </button>
          </div>
        </div>
        <div className="text-sm text-gray-600">
          {t("Filtered Payments Count", { filtered: filteredPayments.length, total: data?.payments?.length || 0 })}
        </div>
      </div>

      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-6">
        <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder={t('searchByReferenceOrderOrCli')}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9 w-full md:w-[250px]"
            />
          </div>

          <div className="flex flex-col md:flex-row gap-2">
            {/* Filtro de Status do Pedido */}
            <Select value={orderStatusFilter} onValueChange={setOrderStatusFilter}>
              <SelectTrigger className="w-full md:w-[180px]">
                <SelectValue placeholder={t("orderStatus")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("allStatuses")}</SelectItem>
                <SelectItem value="aguardando_analise">{t("aguardandoAnalise")}</SelectItem>
                <SelectItem value="aguardando_proforma">{t("aguardandoProforma")}</SelectItem>
                <SelectItem value="proforma_disponivel">{t("proformaAvailable")}</SelectItem>
                <SelectItem value="Producao">{t("producao")}</SelectItem>
                <SelectItem value="Carregamento">{t("carregamento")}</SelectItem>
                <SelectItem value="Transporte">{t("transporte")}</SelectItem>
                <SelectItem value="finalizado">{t("orderFinished")}</SelectItem>
              </SelectContent>
            </Select>

            {/* Ordenação */}
            <Select value={sortBy} onValueChange={setSortBy}>
              <SelectTrigger className="w-full md:w-[150px]">
                <SelectValue placeholder={t("sortBy")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="date">{t("date")}</SelectItem>
                <SelectItem value="reference">{t("reference")}</SelectItem>
                <SelectItem value="orderNumber">{t("orderNumber")}</SelectItem>
                <SelectItem value="amount">{t("amount")}</SelectItem>
              </SelectContent>
            </Select>

            {/* Filtro de Data */}
            <Select value={dateFilter} onValueChange={(value) => {
              setDateFilter(value)
              if (value !== 'specific') {
                setSelectedDate("")
              }
            }}>
              <SelectTrigger className="w-full md:w-[180px]">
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

            {/* Campo de Data Específica */}
            {dateFilter === 'specific' && (
              <Input
                type="date"
                value={selectedDate}
                onChange={(e) => setSelectedDate(e.target.value)}
                className="w-full md:w-[180px]"
                lang={currentLanguage === 'en-US' ? 'en' : 'pt-BR'}
              />
            )}

            <Button variant="outline" size="icon">
              <Filter className="h-4 w-4" />
            </Button>
          </div>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>{t("Payment Management")}</CardTitle>
        </CardHeader>
        <CardContent>
          {renderPaymentsTable(
            currentPayments,
            t("noPaymentsFound"),
            t("tryAdjustingFiltersPayments")
          )}
          {renderPagination()}
        </CardContent>
      </Card>
    </div>
  )
}
