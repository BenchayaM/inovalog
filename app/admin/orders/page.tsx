"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination"
import { Clock, CheckCircle, AlertCircle, Search, ShoppingCart, Filter, Package, Truck, FileText, Lock, RefreshCw } from 'lucide-react'
import { useTranslation } from "@/lib/TranslationProvider"
import { formatDate } from "@/lib/date-utils"
import ProformaPopup from "./proforma-popup"
import { PedidoStatusBadge, PedidoStatus } from "@/components/PedidoStatusBadge"

// Definindo a interface para um pedido
interface Order {
  id: number;
  numero: string;
  customer_nome: string;
  data_pedido: string;
  status: 'pendente' | 'confirmado' | 'producao' | 'pronto' | 'enviado' | 'entregue' | 'cancelado';
  valor_total: number;
  valor_total_calculado?: number;
  moeda: string;
  status_proforma: 'pendente' | 'gerada' | 'disponivel';
  status_analise?: PedidoStatus;
  proforma_numero?: string;
  total_items: number;
  customer_id: number;
  is_frozen?: boolean;
  status_pedido?: string;
  status_finalizado?: boolean;
}

// Função utilitária para formatar labels/status
function formatLabel(label: string) {
  if (!label) return "";
  // Remove underscores e capitaliza cada palavra
  return label
    .replace(/_/g, ' ')
    .replace(/\b\w/g, l => l.toUpperCase());
}

export default function AdminOrdersPage() {
  const { t, currentLanguage } = useTranslation()
  const [statusFilter, setStatusFilter] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [dateFilter, setDateFilter] = useState("all")
  const [selectedDate, setSelectedDate] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10); // Limite de 10 pedidos por página
  const [totalPages, setTotalPages] = useState(1);
  const [proformaPopup, setProformaPopup] = useState<{ isOpen: boolean; pedido: any | null }>({ isOpen: false, pedido: null })
  const [orders, setOrders] = useState<Order[]>([])
  const [totalOrders, setTotalOrders] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Buscar todos os pedidos para aplicar filtros
  const fetchAllOrders = async () => {
    try {
      setLoading(true)
      const response = await fetch(`/api/orders?limit=1000`) // Buscar todos os pedidos
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || "Falha ao carregar pedidos")
      }
      const data = await response.json()
      setOrders(data.data || [])
      setTotalOrders(data.data?.length || 0)
    } catch (err: any) {
      console.error("Erro ao carregar pedidos:", err)
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // Atualizar status do pedido
  const handleStatusChange = async (orderId: number, newStatus: string) => {
    try {
      const response = await fetch(`/api/orders/${orderId}/status`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: newStatus }),
      });

      if (response.ok) {
        // Atualizar o estado local
        setOrders(prev => prev.map(order => 
          order.id === orderId 
            ? { ...order, status_pedido: newStatus }
            : order
        ));
        alert(t('statusUpdatedSuccessfully'));
      } else {
        const error = await response.json();
        alert(t('errorUpdatingStatus', { error: error.message }));
      }
    } catch (error) {
      alert(t('errorUpdatingStatusGeneric'));
    }
  }

  // Carregar todos os pedidos uma vez
  useEffect(() => {
    fetchAllOrders()
  }, [])

  // Resetar página quando mudar filtros
  useEffect(() => {
    setCurrentPage(1)
  }, [statusFilter, searchQuery, dateFilter, selectedDate])

  // Filtrar pedidos
  const filteredOrders = orders.filter((order: Order) => {
    // Filtro por status
    if (statusFilter !== "all" && order.status_pedido !== statusFilter) {
      return false
    }
    
    // Filtro por busca
    if (
      searchQuery &&
      !order.numero.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !order.customer_nome.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false
    }
    
    // Filtro por data
    if (dateFilter !== "all") {
      const orderDate = new Date(order.data_pedido)
      const today = new Date()
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate())
      const startOfWeek = new Date(today.getFullYear(), today.getMonth(), today.getDate() - today.getDay())
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1)
      const startOfYear = new Date(today.getFullYear(), 0, 1)
      
      switch (dateFilter) {
        case "today":
          if (orderDate < startOfDay) return false
          break
        case "week":
          if (orderDate < startOfWeek) return false
          break
        case "month":
          if (orderDate < startOfMonth) return false
          break
        case "year":
          if (orderDate < startOfYear) return false
          break
        case "specific":
          if (selectedDate) {
            // Converter para string no formato YYYY-MM-DD para comparação exata
            const orderDateString = orderDate.toISOString().split('T')[0]
            const selectedDateString = selectedDate
            
            if (orderDateString !== selectedDateString) return false
          }
          break
      }
    }
    
    return true
  })

  // Calcular paginação dos dados filtrados
  const totalFilteredOrders = filteredOrders.length
  const totalPagesFiltered = Math.ceil(totalFilteredOrders / pageSize)
  const startIndex = (currentPage - 1) * pageSize
  const endIndex = startIndex + pageSize
  const currentOrders = filteredOrders.slice(startIndex, endIndex)

  // Função para renderizar o badge de status e ações
  const renderStatusBadge = (order: any) => {
    if (order.is_frozen) {
      return (
        <div className="flex items-center justify-center gap-2 px-3 h-9 rounded-md font-medium text-sm bg-gray-400 text-white min-w-[220px]">
          <Lock className="h-4 w-4" />
          Congelado pelo Cliente
        </div>
      );
    }
    switch (order.status_pedido) {
      case "aguardando_analise":
        return (
          <div className="flex items-center justify-center gap-2 px-3 h-9 rounded-md font-medium text-sm bg-blue-600 text-white min-w-[220px]">
            <Clock className="h-4 w-4" />
            Aguardando Análise
          </div>
        );
      case "aguardando_proforma":
        return (
          <div className="flex items-center justify-center gap-2 px-3 h-9 rounded-md font-medium text-sm bg-orange-500 text-white min-w-[220px]">
            <FileText className="h-4 w-4" />
            Gerar Proforma
          </div>
        );
      case "confirmado":
        return (
          <div className="flex items-center justify-center gap-2 px-3 h-9 rounded-md font-medium text-sm bg-green-600 text-white min-w-[220px]">
            <CheckCircle className="h-4 w-4" />
            Confirmado
          </div>
        );
      // Adicione outros status conforme necessário
      default:
        // Se status_proforma for 'disponivel', mostrar etiqueta de proforma
        if (order.status_proforma === "disponivel") {
          return (
            <div className="flex items-center justify-center gap-2 px-3 h-9 rounded-md font-medium text-sm bg-purple-600 text-white min-w-[220px]">
              <FileText className="h-4 w-4" />
              Proforma Disponível
            </div>
          );
        }
        return null;
    }
  }

  // Função para abrir o popup de proforma
  const handleOpenProformaPopup = async (order: Order) => {
    try {
      // Carregar detalhes do pedido incluindo itens
      const response = await fetch(`/api/orders/${order.id}/items`)
      
      if (!response.ok) {
        throw new Error('Falha ao carregar itens do pedido')
      }
      
      const data = await response.json()
      
      // Carregar dados do cliente
      const clientResponse = await fetch(`/api/customers/${order.customer_id}`)
      const clientData = await clientResponse.json()
      
      setProformaPopup({
        isOpen: true,
        pedido: {
          id: order.id,
          numero: order.numero,
          cliente: {
            nome: clientData.data.nome || order.customer_nome || '',
            id: clientData.data.id,
            endereco: clientData.data.endereco,
            telefone: clientData.data.telefone,
            email: clientData.data.email,
          },
          items: data.data || [],
          total: order.valor_total,
          data: order.data_pedido,
        },
      })
    } catch (err) {
      console.error('Erro ao preparar popup de proforma:', err)
      alert('Erro ao carregar dados para geração de proforma')
    }
  }

  // Função para lidar com a geração da proforma
  const handleProformaGenerated = async (pedidoId: number, proformaData: any) => {
    try {
      const response = await fetch('/api/proforma', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(proformaData),
      })
      if (!response.ok) {
        throw new Error('Falha ao gerar proforma')
      }
      const result = await response.json()
      // Recarregar pedidos do backend para garantir dados atualizados
      fetchOrders();
      setProformaPopup({ isOpen: false, pedido: null })
      alert(`Proforma Invoice ${result.proformaNumber} gerada com sucesso!`)
    } catch (err: any) {
      console.error('Erro ao gerar proforma:', err)
      alert('Erro ao gerar proforma: ' + err.message)
    }
  }

  // Nova função para renderizar badge de status de análise
  const renderStatusAnaliseBadge = (order: Order) => {
    if (order.status_analise) {
      return <PedidoStatusBadge status={order.status_analise} />;
    }
    // fallback para status antigo
    return null;
  };

  if (loading) {
    return (
      <div className="container mx-auto p-4 md:p-6 space-y-6">
        <div className="flex justify-center items-center h-64">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto p-4 md:p-6 space-y-6">
        <div className="bg-red-50 p-4 rounded-md text-red-800">
          <h2 className="text-lg font-bold">Erro</h2>
          <p>{error}</p>
          <Button 
            className="mt-4" 
            onClick={() => window.location.reload()}
          >
            Tentar Novamente
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">
            {t("ordersAdministrator")}
          </h1>
          <p className="text-muted-foreground">
            {t("manageAndTrackAllCustomerOrders")}
            <span className="ml-2 font-medium text-blue-600">
              • {totalOrders} {totalOrders === 1 ? t("order") : t("orders")} {t("total")}
            </span>
          </p>
        </div>
        <Button 
          variant="outline" 
          onClick={() => {
            console.log('🔄 Forçando recarregamento dos pedidos...')
            fetchOrders()
          }}
          className="flex items-center gap-2"
        >
          <RefreshCw className="h-4 w-4" />
          {t("refresh")}
        </Button>
      </div>



      <Card>
        <CardHeader className="pb-3">
          <CardTitle>{t("orders")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t("searchByNumberOrCustomer")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-full md:w-[180px]">
                  <SelectValue placeholder={t("status")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("allStatuses")}</SelectItem>
                  <SelectItem value="aguardando_analise">{t("awaitingAnalysis")}</SelectItem>
                  <SelectItem value="aguardando_proforma">{t("awaitingProforma")}</SelectItem>
                  <SelectItem value="proforma_disponivel">{t("proformaAvailable")}</SelectItem>
                  <SelectItem value="Producao">{t("inProduction")}</SelectItem>
                  <SelectItem value="Carregamento">{t("loadingStatus")}</SelectItem>
                  <SelectItem value="Transporte">{t("transport")}</SelectItem>
                  <SelectItem value="finalizado">{t("orderFinished")}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-muted-foreground" />
              <div className="flex items-center space-x-2">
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
                
                {dateFilter === 'specific' && (
                  <Input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => setSelectedDate(e.target.value)}
                    className="w-40"
                    lang={currentLanguage === 'en-US' ? 'en' : 'pt-BR'}
                  />
                )}
              </div>
            </div>
          </div>

          {/* Informação sobre filtros aplicados */}
          {(statusFilter !== "all" || searchQuery || dateFilter !== "all") && (
            <div className="mb-4 p-3 bg-blue-50 rounded-lg">
              <p className="text-sm text-blue-800">
                {t("showingResults")}: {filteredOrders.length} {filteredOrders.length === 1 ? t("order") : t("orders")} {t("of")} {totalOrders} {t("total")}
                {statusFilter !== "all" && (
                  <span className="ml-2 text-blue-600">
                    • {t("status")}: {t(statusFilter)}
                  </span>
                )}
                {dateFilter !== "all" && (
                  <span className="ml-2 text-blue-600">
                    • {t("date")}: {t(dateFilter)}
                  </span>
                )}
              </p>
            </div>
          )}

          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("number")}</TableHead>
                  <TableHead>{t("client")}</TableHead>
                  <TableHead>{t("date")}</TableHead>
                  <TableHead>{t("items")}</TableHead>
                  <TableHead>{t("totalValue")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {currentOrders.length > 0 ? (
                  currentOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-medium">
                        <Link href={`/admin/orders/${order.id}`} className="text-blue-600 hover:underline">
                          {order.numero}
                        </Link>
                      </TableCell>
                      <TableCell>{order.customer_nome}</TableCell>
                      <TableCell>{formatDate(order.data_pedido, currentLanguage)}</TableCell>
                      <TableCell>{order.total_items}</TableCell>
                      <TableCell>${Number(order.valor_total_calculado ?? order.valor_total ?? 0).toFixed(2)}</TableCell>
                      <TableCell>
                        <PedidoStatusBadge status={order.status_pedido as PedidoStatus} statusFinalizado={order.status_finalizado ? String(order.status_finalizado) : undefined} />
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center h-24">
                      {t("noOrdersFound")}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          <div className="mt-4">
            <Pagination>
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#"
                    label={t("previous")}
                    onClick={e => {
                      e.preventDefault();
                      if (currentPage > 1) setCurrentPage(currentPage - 1);
                    }}
                    className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
                {Array.from({ length: totalPagesFiltered }, (_, i) => (
                  <PaginationItem key={i}>
                    <PaginationLink
                      href="#"
                      isActive={currentPage === i + 1}
                      onClick={e => {
                        e.preventDefault();
                        setCurrentPage(i + 1);
                      }}
                    >
                      {i + 1}
                    </PaginationLink>
                  </PaginationItem>
                ))}
                <PaginationItem>
                  <PaginationNext
                    href="#"
                    label={t("next")}
                    onClick={e => {
                      e.preventDefault();
                      if (currentPage < totalPagesFiltered) setCurrentPage(currentPage + 1);
                    }}
                    className={currentPage === totalPagesFiltered ? "pointer-events-none opacity-50" : ""}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </CardContent>
      </Card>

      {/* Popup da Proforma */}
      {proformaPopup.isOpen && (
        <ProformaPopup
          isOpen={proformaPopup.isOpen}
          pedido={proformaPopup.pedido}
          onClose={() => setProformaPopup({ isOpen: false, pedido: null })}
          onProformaGenerated={handleProformaGenerated}
        />
      )}
    </div>
  )
}
