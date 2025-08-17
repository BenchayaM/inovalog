"use client"

import type React from "react"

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
import {
  Clock,
  CheckCircle,
  AlertCircle,
  Search,
  ShoppingCart,
  Filter,
  Package,
  Truck,
  MoreHorizontal,
  Edit,
  Trash2,
  Lock,
  Unlock,
  Eye,
  Loader2,
  FileText,
} from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"
import { formatDate } from "@/lib/date-utils"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { useToast } from "@/hooks/use-toast"
import { PedidoStatusBadge } from "@/components/PedidoStatusBadge"
import { Switch } from "@/components/ui/switch"

export default function OrdersPage() {
  const { t, currentLanguage } = useTranslation()
  const { toast } = useToast()
  const [statusFilter, setStatusFilter] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [currentPage, setCurrentPage] = useState(1)
  const [pageSize, setPageSize] = useState(10); // Limite de 10 pedidos por página
  const [totalPages, setTotalPages] = useState(1)
  const [isLoading, setIsLoading] = useState(true)
  const [orders, setOrders] = useState<any[]>([])
  // Novos estados para filtros
  const [dateFilter, setDateFilter] = useState("all")
  const [selectedDate, setSelectedDate] = useState("")

  // Adicionar estado para controlar o popup
  const [deleteOrderId, setDeleteOrderId] = useState<number | null>(null)
  const [freezeOrderId, setFreezeOrderId] = useState<number | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)

  // Carregar pedidos
  useEffect(() => {
    fetchOrders()
  }, [currentPage, pageSize, statusFilter, searchQuery, dateFilter, selectedDate])

  const fetchOrders = async () => {
    setIsLoading(true)
    try {
      const params = new URLSearchParams({
        page: currentPage.toString(),
        limit: pageSize.toString(),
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

      const response = await fetch(`/api/orders?${params.toString()}`)
      const data = await response.json()

      if (data.success) {
        setOrders(data.data)
        setTotalPages(data.pagination.totalPages)
      } else {
        toast({
          title: "Erro",
          description: data.error || "Falha ao carregar pedidos",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Erro ao buscar pedidos:", error)
      toast({
        title: "Erro",
        description: "Não foi possível carregar os pedidos. Tente novamente mais tarde.",
        variant: "destructive",
      })
    } finally {
      setIsLoading(false)
    }
  }



  // Função para renderizar o badge de status
  // Substituir renderStatusBadge por PedidoStatusBadge universal
  // Remover ou ignorar a função renderStatusBadge antiga se não for mais usada

  // Verificar se o pedido pode ser editado (proforma não foi gerada)
  const canEditOrder = (order: any) => {
    return order.can_edit
  }

  // Função para editar pedido
  const handleEditOrder = (orderId: number) => {
    // Redirecionar para página de edição
    window.location.href = `/orders/${orderId}/edit`
  }

  // Função para excluir pedido
  const handleDeleteOrder = async (orderId: number) => {
    setIsProcessing(true)
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: "DELETE",
      })

      const data = await response.json()

      if (response.ok) {
        toast({
          title: "Sucesso",
          description: "Pedido excluído com sucesso",
        })
        fetchOrders() // Recarregar lista
      } else {
        toast({
          title: "Erro",
          description: data.error || "Falha ao excluir pedido",
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error("Erro ao excluir pedido:", error)
      toast({
        title: "Erro",
        description: "Não foi possível excluir o pedido. Tente novamente mais tarde.",
        variant: "destructive",
      })
    } finally {
      setDeleteOrderId(null)
      setIsProcessing(false)
    }
  }

  // Função para congelar/descongelar pedido
  const handleToggleFreeze = async (orderId: number, checked: boolean) => {
    setIsProcessing(true)
    try {
      const response = await fetch(`/api/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_frozen: checked ? 1 : 0 }),
      });
      const data = await response.json();
      if (response.ok) {
        toast({
          title: "Sucesso",
          description: checked ? "Pedido congelado com sucesso" : "Pedido liberado para análise",
        });
        fetchOrders();
      } else {
        toast({
          title: "Erro",
          description: data.error || "Falha ao atualizar pedido",
          variant: "destructive",
        });
      }
    } catch (error) {
      console.error("Erro ao atualizar pedido:", error);
      toast({
        title: "Erro",
        description: "Não foi possível atualizar o pedido. Tente novamente mais tarde.",
        variant: "destructive",
      });
    } finally {
      setFreezeOrderId(null);
      setIsProcessing(false);
    }
  }

  // Função para lidar com mudança de página
  const handlePageChange = (page: number) => {
    setCurrentPage(page)
  }

  // Função para lidar com pesquisa
  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault()
    setCurrentPage(1) // Voltar para primeira página ao pesquisar
    fetchOrders()
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">{t("orders")}</h1>
          <p className="text-muted-foreground">{t("manageAndTrackOrders")}</p>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle>{t("orders")}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSearch} className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t("searchByNumber")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>

            <div className="flex flex-col md:flex-row gap-2">
              <Select
                value={statusFilter}
                onValueChange={(value) => {
                  setStatusFilter(value)
                  setCurrentPage(1)
                }}
              >
                <SelectTrigger className="w-[180px]">
                  <SelectValue placeholder={t("allStatus")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("allStatus")}</SelectItem>
                  <SelectItem value="congelado">{t("frozen")}</SelectItem>
                  <SelectItem value="aguardando_analise">{t("awaitingAnalysis")}</SelectItem>
                  <SelectItem value="aguardando_proforma">{t("awaitingProforma")}</SelectItem>
                  <SelectItem value="proforma_disponivel">{t("proformaAvailable")}</SelectItem>
                  <SelectItem value="Producao">{t("production")}</SelectItem>
                  <SelectItem value="Carregamento">{t("loadingStatus")}</SelectItem>
                  <SelectItem value="Transporte">{t("transport")}</SelectItem>
                  <SelectItem value="finalizado">{t("orderFinished")}</SelectItem>
                </SelectContent>
              </Select>

              <Select
                value={dateFilter}
                onValueChange={(value) => {
                  setDateFilter(value)
                  if (value !== 'specific') {
                    setSelectedDate("")
                  }
                  setCurrentPage(1)
                }}
              >
                <SelectTrigger className="w-[180px]">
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
                  className="w-[180px]"
                  lang={currentLanguage === 'en-US' ? 'en' : 'pt-BR'}
                />
              )}



              <Button type="submit" variant="outline" size="icon">
                <Filter className="h-4 w-4" />
              </Button>
            </div>
          </form>

          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("number")}</TableHead>
                  <TableHead>{t("date")}</TableHead>
                  <TableHead>{t("items")}</TableHead>
                  <TableHead>{t("total")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                  <TableHead className="text-right">{t("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-10">
                      <div className="flex flex-col items-center justify-center">
                        <Loader2 className="h-8 w-8 animate-spin text-primary mb-2" />
                        <p>{t("loading")}</p>
                      </div>
                    </TableCell>
                  </TableRow>
                ) : orders.length > 0 ? (
                  orders.map((order: any) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-medium">
                        <Link href={`/orders/${order.id}`} className="text-blue-600 hover:underline">
                          {order.numero}
                        </Link>
                      </TableCell>
                      <TableCell>{formatDate(order.data_pedido, currentLanguage)}</TableCell>
                      <TableCell>{order.total_items || 0}</TableCell>
                      <TableCell>{`${order.moeda} ${Number.parseFloat(order.valor_total_calculado || order.valor_total).toFixed(2)}`}</TableCell>
                      <TableCell className="text-left">
                        <PedidoStatusBadge status={order.status_pedido} statusFinalizado={order.status_finalizado} />
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex flex-row items-center gap-2 justify-end">
                          {/* Toggle Congelar/Descongelar */}
                          {order.status_pedido === "aguardando_analise" && (
                            <Switch
                              checked={order.is_frozen === 1}
                              onCheckedChange={(checked) => handleToggleFreeze(order.id, checked)}
                              disabled={order.status_pedido !== "aguardando_analise"}
                              title={order.is_frozen ? t("orderFrozenByClient") : t("releaseForAdminAnalysis")}
                            />
                          )}
                          {/* Excluir */}
                          {order.status_pedido === "aguardando_analise" ? (
                            <Button variant="ghost" size="icon" onClick={() => setDeleteOrderId(order.id)} title={t("delete")}
                              className="text-red-600"> 
                              <Trash2 className="h-5 w-5" />
                            </Button>
                          ) : (
                            <Button variant="ghost" size="icon" disabled title={t("delete")}
                              className="text-red-600 opacity-40 cursor-not-allowed"> 
                              <Trash2 className="h-5 w-5" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-6">
                      <div className="flex flex-col items-center justify-center text-muted-foreground">
                        <ShoppingCart className="h-10 w-10 mb-2" />
                        <p>{t("noOrdersFound")}</p>
                        <p className="text-sm">{t("tryAdjustingFilters")}</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>

          {totalPages > 1 && (
            <div className="mt-4">
              <Pagination>
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      href="#"
                      onClick={(e) => {
                        e.preventDefault()
                        if (currentPage > 1) handlePageChange(currentPage - 1)
                      }}
                      className={currentPage === 1 ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>

                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    // Lógica para mostrar páginas ao redor da atual
                    let pageNum
                    if (totalPages <= 5) {
                      pageNum = i + 1
                    } else if (currentPage <= 3) {
                      pageNum = i + 1
                    } else if (currentPage >= totalPages - 2) {
                      pageNum = totalPages - 4 + i
                    } else {
                      pageNum = currentPage - 2 + i
                    }

                    return (
                      <PaginationItem key={i}>
                        <PaginationLink
                          href="#"
                          isActive={pageNum === currentPage}
                          onClick={(e) => {
                            e.preventDefault()
                            handlePageChange(pageNum)
                          }}
                        >
                          {pageNum}
                        </PaginationLink>
                      </PaginationItem>
                    )
                  })}

                  {totalPages > 5 && currentPage < totalPages - 2 && (
                    <PaginationItem>
                      <PaginationEllipsis />
                    </PaginationItem>
                  )}

                  <PaginationItem>
                    <PaginationNext
                      href="#"
                      onClick={(e) => {
                        e.preventDefault()
                        if (currentPage < totalPages) handlePageChange(currentPage + 1)
                      }}
                      className={currentPage === totalPages ? "pointer-events-none opacity-50" : ""}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Dialog de confirmação para excluir */}
      <AlertDialog open={deleteOrderId !== null} onOpenChange={() => !isProcessing && setDeleteOrderId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("confirmDelete")}</AlertDialogTitle>
            <AlertDialogDescription>{t("deleteOrderConfirmation")}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteOrderId && handleDeleteOrder(deleteOrderId)}
              className="bg-red-600 hover:bg-red-700"
              disabled={isProcessing}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("processing")}
                </>
              ) : (
                t("delete")
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Dialog de confirmação para congelar/descongelar */}
      <AlertDialog open={freezeOrderId !== null} onOpenChange={() => !isProcessing && setFreezeOrderId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t("confirmAction")}</AlertDialogTitle>
            <AlertDialogDescription>
              {freezeOrderId && (orders.find((o: any) => o.id === freezeOrderId) as any)?.status_pedido === "frozen"
                ? t("unfreezeOrderConfirmation")
                : t("freezeOrderConfirmation")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isProcessing}>{t("cancel")}</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (freezeOrderId) {
                  const order = orders.find((o: any) => o.id === freezeOrderId) as any
                  if (order) handleToggleFreeze(freezeOrderId, order.is_frozen === 1)
                }
              }}
              disabled={isProcessing}
            >
              {isProcessing ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  {t("processing")}
                </>
              ) : (
                t("confirm")
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
