"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  CreditCard,
  CheckCircle,
  Clock,
  AlertCircle,
  BanknoteIcon,
  Receipt,
  DollarSign,
  Save,
  TrendingUp,
  TrendingDown,
  ArrowRightLeft,
  History,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ChevronDown,
  ArrowLeft,
  RefreshCw,
} from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"
import { PedidoStatusBadge } from "@/components/PedidoStatusBadge";
import { useRouter } from "next/navigation";

// Definir tipo para Payment
interface Payment {
  id?: number;
  order_id?: number;
  orderValue: number;
  piValue: number;
  paidAmount: number;
  remainingAmount: number;
  client: string;
  orderNumber: string;
  reference: string;
  dueDate?: string;
  statusPedido: string;
  status: string;
  status_finalizado?: string;
  cliente_nome?: string;
  valor_pedido?: number;
  valor_proforma?: number;
  valor_pago?: number;
  valor_restante?: number;
  valor_credito?: number;
  proforma_id?: string;
  proforma_numero?: string;
}

export default function AdminPaymentsPage() {
  const { t } = useTranslation()
  const router = useRouter();
  const [paymentStatus, setPaymentStatus] = useState("all")
  const [selectedClient, setSelectedClient] = useState("all")
  const [searchQuery, setSearchQuery] = useState("")
  const [activeTab, setActiveTab] = useState("all")
  const [activeFilter, setActiveFilter] = useState("todos")
  const [selectedPayment, setSelectedPayment] = useState<Payment | null>(null)
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false)
  const [isTransferDialogOpen, setIsTransferDialogOpen] = useState(false)
  const [selectedClientForCredit, setSelectedClientForCredit] = useState<any>(null)
  const [payments, setPayments] = useState<Payment[]>([])
  const [showForm, setShowForm] = useState(false)
  // Novos estados para filtros de data e status do pedido
  const [dateFilter, setDateFilter] = useState("all")
  const [selectedDate, setSelectedDate] = useState("")
  const [orderStatusFilter, setOrderStatusFilter] = useState("all")
  // Cache de valores de proforma por número do pedido
  const [proformaValues, setProformaValues] = useState<Record<string, number>>({})
  const [proformaLoading, setProformaLoading] = useState<Record<string, boolean>>({})
  const [allClientsFinancialData, setAllClientsFinancialData] = useState<{
    totalCredits: number;
    totalPaid: number;
    totalDebt: number;
  }>({
    totalCredits: 0,
    totalPaid: 0,
    totalDebt: 0
  })

  // Log de acesso à página
  useEffect(() => {
    console.log('=== LOG ACESSO PÁGINA PAGAMENTOS ADMIN ===')
    console.log('Data/Hora:', new Date().toLocaleString('pt-BR'))
    console.log('URL:', window.location.href)
    console.log('User Agent:', navigator.userAgent)
    console.log('============================================')
  }, [])

  // Estados do formulário de pagamento
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    date: "",
    method: "",
    type: "", // PI, Serviço, Repasse
    notes: "",
    allowOverpayment: false,
  })
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Estados do formulário de transferência de crédito
  const [transferForm, setTransferForm] = useState({
    fromClient: "",
    toPayment: "",
    amount: "",
    notes: "",
  })

  // Sistema de crédito por cliente
  const [clientCredits, setClientCredits] = useState<{ [key: string]: number }>({
    "Empresa ABC Ltda": 500.0, // Cliente com crédito
    "Tech Solutions Inc": -200.0, // Cliente em débito
    "Global Trade Corp": 0.0,
    "Import Export SA": 150.0, // Cliente com crédito
  })

  // Histórico de movimentações de crédito
  const [creditHistory, setCreditHistory] = useState<any[]>([
    {
      id: 1,
      client: "Empresa ABC Ltda",
      type: "overpayment",
      amount: 500.0,
      date: "20/05/2025",
      description: "Pagamento excedente do pedido PED-2025-0001",
      relatedPayment: "PAG-2025-0001",
    },
    {
      id: 2,
      client: "Import Export SA",
      type: "overpayment",
      amount: 150.0,
      date: "18/05/2025",
      description: "Pagamento excedente do pedido PED-2025-0004",
      relatedPayment: "PAG-2025-0004",
    },
  ])

  // Função para filtrar pagamentos baseado no status
  const getFilteredPayments = () => {
    const filtered = (() => {
      switch (activeFilter) {
        case "pendente":
          return payments.filter(p => Number(p.remainingAmount) > 0 && Number(p.paidAmount) === 0);
        case "parcial":
          return payments.filter(p => Number(p.remainingAmount) > 0 && Number(p.paidAmount) > 0);
        case "pago":
          return payments.filter(p => Number(p.remainingAmount) === 0 && Number(p.paidAmount) > 0);
        case "atrasado":
          // Considerar atrasado se tem dívida e a data de vencimento passou (se disponível)
          return payments.filter(p => Number(p.remainingAmount) > 0);
        case "todos":
        default:
          return payments;
      }
    })();
    
    // Log de filtros aplicados
    console.log('=== LOG FILTROS PAGAMENTOS ADMIN ===')
    console.log('Filtro ativo:', activeFilter)
    console.log('Total de pagamentos:', payments.length)
    console.log('Pagamentos filtrados:', filtered.length)
    console.log('Data/Hora:', new Date().toLocaleString('pt-BR'))
    console.log('=====================================')
    
    return filtered;
  };

  // Gerar lista de clientes reais a partir dos pagamentos:
  const clients = Array.from(new Set(payments.map((p) => p.client).filter(Boolean)));

  // Busca pagamentos reais
  const fetchPayments = () => {
    console.log('=== LOG BUSCA PAGAMENTOS ADMIN ===')
    console.log('Data/Hora:', new Date().toLocaleString('pt-BR'))
    console.log('Iniciando busca de pagamentos...')
    
    fetch("http://localhost/Inovalog/api-bridge/payments.php", {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    })
      .then(res => {
        console.log('Status da resposta:', res.status)
        if (!res.ok) {
          throw new Error(`HTTP error! status: ${res.status}`)
        }
        return res.json()
      })
      .then(data => {
        console.log('Dados recebidos da API:', data)
        if (data.success) {
          // Usar todos os dados recebidos da API (sem deduplicação)
          console.log('Dados recebidos da API:', data.data.map((p: any) => ({ 
            order_id: p.order_id, 
            order_number: p.order_number, 
            cliente_nome: p.cliente_nome,
            status_pedido: p.status_pedido,
            valor_pedido: p.valor_pedido,
            valor_proforma: p.valor_proforma,
            proforma_numero: p.proforma_numero,
            valor_pago: p.valor_pago
          })));
          const uniqueData = data.data; // Usar todos os dados sem filtrar
          console.log('Total de pedidos recebidos:', uniqueData.length);
          
          // Verificar duplicatas
          const orderIds = uniqueData.map(p => p.order_id);
          const duplicates = orderIds.filter((id, index) => orderIds.indexOf(id) !== index);
          if (duplicates.length > 0) {
            console.log('⚠️ ATENÇÃO: Duplicatas encontradas nos dados:', duplicates);
            console.log('Dados completos:', uniqueData.map(p => ({ order_id: p.order_id, order_number: p.order_number })));
          } else {
            console.log('✅ Nenhuma duplicata encontrada nos dados');
          }
          
          const mapped = uniqueData.map((p: any) => {
            const orderValue = Number(p.valor_pedido) || 0;
            const paidAmount = Number(p.valor_pago) || 0;
            const remainingAmount = orderValue - paidAmount;
            
            return {
              ...p,
              order_id: p.order_id,
              orderValue: orderValue,
              piValue: Number(p.valor_proforma ?? 0),
              paidAmount: paidAmount,
              remainingAmount: remainingAmount,
              valor_credito: p.valor_credito ?? 0,
              client: p.cliente_nome ?? "",
              orderNumber: p.order_number ?? "",
              reference: p.order_number ?? "",
              dueDate: "", // preencha se tiver
              statusPedido: p.status_pedido ?? "",
              status: p.status ?? "",
              status_finalizado: p.status_finalizado ?? "nao_finalizado",
              proforma_id: p.proforma_id ?? "",
              proforma_numero: p.proforma_numero ?? "",
            };
          });
          setPayments(mapped);
          // Pré-preencher cache com valores vindos da API quando disponíveis
          try {
            const seed: Record<string, number> = {}
            mapped.forEach((p: any) => {
              const orderNo = p.orderNumber || p.order_number
              const pi = Number(p.piValue || p.valor_proforma || 0)
              if (orderNo && !isNaN(pi) && pi > 0) seed[orderNo] = pi
            })
            if (Object.keys(seed).length > 0) setProformaValues(prev => ({ ...prev, ...seed }))
          } catch {}
          
          console.log('Pagamentos carregados:', mapped.length)
          console.log('Payments com status_finalizado:', mapped.map(p => ({
            orderNumber: p.orderNumber,
            statusPedido: p.statusPedido,
            status_finalizado: p.status_finalizado
          })))
          console.log('Data/Hora:', new Date().toLocaleString('pt-BR'))
          console.log('=========================================')
        } else {
          console.error('API retornou success: false:', data.error)
        }
      })
      .catch(error => {
        console.error('Erro ao buscar pagamentos:', error)
        setPayments([])
      })
  }

  // Buscar valor da proforma por pedido (lazy, ao abrir o tooltip)
  const ensureProformaValue = async (orderNumber: string) => {
    if (!orderNumber) return
    if (proformaValues[orderNumber] != null) return
    if (proformaLoading[orderNumber]) return
    setProformaLoading(prev => ({ ...prev, [orderNumber]: true }))
    try {
      const res = await fetch(`/api/payments/order/${orderNumber}`)
      const json = await res.json()
      if (json?.success) {
        const val = Number(json.data?.piValue ?? 0)
        if (!isNaN(val)) {
          setProformaValues(prev => ({ ...prev, [orderNumber]: val }))
        }
      }
    } catch (e) {
      console.error('Erro ao buscar valor da proforma para', orderNumber, e)
    } finally {
      setProformaLoading(prev => ({ ...prev, [orderNumber]: false }))
    }
  }

  // Busca dados financeiros de todos os clientes
  const fetchAllClientsFinancialData = async () => {
    try {
      // Calcular totais baseados nos pagamentos carregados
      let totalOrders = 0;
      let totalPaid = 0;
      let totalDebt = 0;

      // Calcular baseado nos dados dos pagamentos
      payments.forEach((payment) => {
        const orderValue = Number(payment.orderValue) || 0;
        const paidAmount = Number(payment.paidAmount) || 0;
        const remainingAmount = Number(payment.remainingAmount) || 0;

        // Total Orders: soma do valor de todos os pedidos (incluindo serviços)
        totalOrders += orderValue;
        
        // Total Paid: soma dos pagamentos feitos por todos os clientes
        totalPaid += paidAmount;
        
        // Total Debt: soma do débito de todos os clientes (valor restante)
        totalDebt += remainingAmount;
      });

      setAllClientsFinancialData({
        totalCredits: totalOrders, // Agora representa Total Orders
        totalPaid,
        totalDebt
      });

      console.log("=== RESUMO FINAL DADOS FINANCEIROS ===");
      console.log("Total de pedidos processados:", payments.length);
      console.log("Dados financeiros calculados:", {
        totalOrders,
        totalPaid,
        totalDebt
      });
      console.log("=======================================");

    } catch (error) {
      console.error("Erro ao calcular dados financeiros:", error);
    }
  }

  useEffect(() => {
    fetchPayments()
  }, [])

  // Atualizar dados financeiros quando os pagamentos mudarem
  useEffect(() => {
    if (payments.length > 0) {
      fetchAllClientsFinancialData()
    }
  }, [payments])

  // Sincronizar clientCredits com clientes reais
  useEffect(() => {
    if (payments.length > 0) {
      setClientCredits((prev) => {
        const updated = { ...prev };
        payments.forEach((p) => {
          if (!(p.client in updated)) {
            updated[p.client] = 0;
          }
        });
        // Remover clientes que não existem mais
        Object.keys(updated).forEach((c) => {
          if (!payments.find((p) => p.client === c)) {
            delete updated[c];
          }
        });
        return updated;
      });
    }
  }, [payments]);

  // Função para obter clientes com crédito
  const getClientsWithCredit = () => {
    return clients
      .map((client) => ({ client, credit: clientCredits[client] || 0 }))
      .filter(({ credit }) => credit > 0);
  };

  const getClientsInDebt = () => {
    return clients
      .map((client) => ({ client, credit: Math.abs(clientCredits[client] || 0), rawCredit: clientCredits[client] || 0 }))
      .filter(({ rawCredit }) => rawCredit < 0)
      .map(({ client, credit }) => ({ client, credit }));
  };

  // Função para obter pedidos em aberto de um cliente
  const getOpenOrdersForClient = (clientName: string) => {
    return payments.filter((payment) => payment.client === clientName && payment.remainingAmount > 0)
  }

  // Função para abrir o dialog de pagamento
  const openPaymentDialog = (payment: Payment) => {
    setSelectedPayment(payment)
    setIsPaymentDialogOpen(true)
    
    // **NOVA LÓGICA**: Deixar o usuário informar o valor
    const proformaValue = payment.valor_proforma || payment.piValue || 0
    const orderValue = payment.valor_pedido || payment.orderValue || 0
    
    // Deixar campo vazio para o usuário preencher
    const defaultAmount = ""
    
    setPaymentForm({
      amount: defaultAmount.toString(),
      date: new Date().toISOString().split('T')[0],
      method: "",
      type: "",
      notes: "",
      allowOverpayment: true, // Habilitar por padrão para proformas
    })
    
    // Log de abertura do diálogo de pagamento
    console.log('=== LOG ABERTURA DIÁLOGO PAGAMENTO ===')
    console.log('Cliente:', payment.client)
    console.log('Pedido:', payment.orderNumber)
    console.log('Valor do pedido:', orderValue)
    console.log('Valor da proforma:', proformaValue)
    console.log('Valor preenchido automaticamente:', defaultAmount)
    console.log('Data/Hora:', new Date().toLocaleString('pt-BR'))
    console.log('========================================')
  }

  // Função para abrir o dialog de transferência de crédito
  const openTransferDialog = (client: any) => {
    setSelectedClientForCredit(client)
    setTransferForm({
      fromClient: client.client,
      toPayment: "",
      amount: "",
      notes: "",
    })
    setIsTransferDialogOpen(true)
  }

  // Função para registrar pagamento
  const handleRecordPayment = async () => {
    if (!selectedPayment) return

    setIsSubmitting(true)

    // Log de início do registro de pagamento
    console.log('=== LOG REGISTRO PAGAMENTO ADMIN ===')
    console.log('Cliente:', selectedPayment.client)
    console.log('Pedido:', selectedPayment.orderNumber)
    console.log('Valor do pagamento:', paymentForm.amount)
    console.log('Método:', paymentForm.method)
    console.log('Tipo:', paymentForm.type)
    console.log('Data/Hora:', new Date().toLocaleString('pt-BR'))
    console.log('=====================================')

    try {
      const response = await fetch("/api/payments/record", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          orderId: selectedPayment.id,
          amount: parseFloat(paymentForm.amount),
          method: paymentForm.method,
          type: paymentForm.type,
          notes: paymentForm.notes,
          date: paymentForm.date,
          allowOverpayment: paymentForm.allowOverpayment,
        }),
      })

      const result = await response.json()

      if (result.success) {
        // Log de sucesso no registro
        console.log('=== LOG SUCESSO PAGAMENTO ADMIN ===')
        console.log('Pagamento registrado com sucesso')
        console.log('ID do pagamento:', result.paymentId)
        console.log('Data/Hora:', new Date().toLocaleString('pt-BR'))
        console.log('====================================')
        
        setIsPaymentDialogOpen(false)
        setSelectedPayment(null)
        setPaymentForm({
          amount: "",
          date: "",
          method: "",
          type: "",
          notes: "",
          allowOverpayment: false,
        })
        fetchPayments() // Recarregar dados
      } else {
        // Log de erro no registro
        console.log('=== LOG ERRO PAGAMENTO ADMIN ===')
        console.log('Erro ao registrar pagamento:', result.error)
        console.log('Data/Hora:', new Date().toLocaleString('pt-BR'))
        console.log('==================================')
        
        alert(t("errorRecordingPayment", { error: result.error }))
      }
    } catch (error) {
      // Log de erro de conexão
      console.log('=== LOG ERRO CONEXÃO PAGAMENTO ADMIN ===')
      console.log('Erro de conexão:', error)
      console.log('Data/Hora:', new Date().toLocaleString('pt-BR'))
      console.log('==========================================')
      
              alert(t("errorRecordingPaymentGeneric"))
    } finally {
      setIsSubmitting(false)
    }
  }

  // Função para transferir crédito
  const handleTransferCredit = () => {
    if (!transferForm.fromClient || !transferForm.toPayment || !transferForm.amount) {
      return
    }

    const transferAmount = Number.parseFloat(transferForm.amount)
    const availableCredit = clientCredits[transferForm.fromClient] || 0

    if (transferAmount > availableCredit) {
      alert(t("insufficientCredit", { amount: availableCredit.toFixed(2) }))
      return
    }

    const targetPayment = payments.find((p) => p.reference === transferForm.toPayment)
    if (!targetPayment) {
      alert(t("paymentNotFound"))
      return
    }

    const amountToApply = Math.min(transferAmount, targetPayment.remainingAmount)

    // Atualizar o pagamento
    setPayments((prevPayments) =>
      prevPayments.map((payment) => {
        if (payment.reference === transferForm.toPayment) {
          const newPaidAmount = payment.paidAmount + amountToApply
          const newRemainingAmount = payment.orderValue - newPaidAmount
          const newStatus = newRemainingAmount <= 0 ? "paid" : "partial"

          return {
            ...payment,
            paidAmount: newPaidAmount,
            remainingAmount: newRemainingAmount,
            status: newStatus,
            statusLabel: t(newStatus),
          }
        }
        return payment
      }),
    )

    // Atualizar crédito do cliente
    setClientCredits((prev) => ({
      ...prev,
      [transferForm.fromClient]: prev[transferForm.fromClient] - amountToApply,
    }))

    // Adicionar ao histórico de crédito
    setCreditHistory((prev) => [
      ...prev,
      {
        id: prev.length + 1,
        client: transferForm.fromClient,
        type: "credit_transfer",
        amount: -amountToApply,
        date: new Date().toISOString().split("T")[0],
        description: t("creditTransferTo", { payment: transferForm.toPayment }),
        relatedPayment: transferForm.toPayment,
      },
    ])

    // Fechar o dialog
    setIsTransferDialogOpen(false)
    setSelectedClientForCredit(null)
  }

  // Filtrar pagamentos
  const filteredPayments = payments.filter((payment) => {
    // Aplicar filtro de status baseado no activeFilter
    if (activeFilter !== "todos") {
      const remainingAmount = Number(payment.remainingAmount);
      const paidAmount = Number(payment.paidAmount);
      
      switch (activeFilter) {
        case "pendente":
          if (!(remainingAmount > 0 && paidAmount === 0)) return false;
          break;
        case "parcial":
          if (!(remainingAmount > 0 && paidAmount > 0)) return false;
          break;
        case "pago":
          if (!(remainingAmount === 0 && paidAmount > 0)) return false;
          break;
        case "atrasado":
          if (!(remainingAmount > 0)) return false;
          break;
      }
    }

    // Filtro por status do pedido
    if (orderStatusFilter !== "all" && payment.statusPedido !== orderStatusFilter) {
      return false
    }

    // Filtro por data
    if (dateFilter !== "all") {
      // Como não temos data do pedido nos dados, vamos usar uma data fictícia baseada no orderNumber
      // Em uma implementação real, você teria um campo data_pedido
      const orderDate = new Date() // Placeholder - substitua pela data real do pedido
      
      const today = new Date()
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate())
      const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59)
      
      switch (dateFilter) {
        case "today":
          // Para hoje, vamos considerar todos os pedidos (placeholder)
          break
        case "week":
          const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000)
          if (orderDate < weekAgo) return false
          break
        case "month":
          const monthAgo = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate())
          if (orderDate < monthAgo) return false
          break
        case "year":
          const yearAgo = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate())
          if (orderDate < yearAgo) return false
          break
        case "specific":
          if (selectedDate) {
            const orderDateString = orderDate.toISOString().split('T')[0]
            const selectedDateString = selectedDate
            if (orderDateString !== selectedDateString) return false
          }
          break
      }
    }

    if (paymentStatus !== "all" && payment.status !== paymentStatus) {
      return false
    }
    if (selectedClient !== "all" && payment.client !== selectedClient) {
      return false
    }
    if (
      searchQuery &&
      !payment.reference.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !payment.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) &&
      !payment.client.toLowerCase().includes(searchQuery.toLowerCase())
    ) {
      return false
    }
    if (activeTab === "pending" && payment.status !== "pending") {
      return false
    }
    if (activeTab === "paid" && payment.status !== "paid") {
      return false
    }
    if (activeTab === "overdue" && payment.status !== "overdue") {
      return false
    }
    if (activeTab === "partial" && payment.status !== "partial") {
      return false
    }
    return true
  })

  // Paginação
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;
  const totalPages = Math.ceil(filteredPayments.length / pageSize);

  // Filtro de cliente
  const [clientFilter, setClientFilter] = useState<string>("__all__");

  // Ordenação
  const [sortField, setSortField] = useState<string>("date");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc");

  // Aplicar filtro de cliente
  const filteredByClient = clientFilter !== "__all__"
    ? filteredPayments.filter((p) => p.client === clientFilter)
    : filteredPayments;

  // Aplicar ordenação
  const sortedPayments = [...filteredByClient].sort((a, b) => {
    if (sortField === "date") {
      // Supondo que não temos campo de data, usar orderNumber como fallback
      return sortOrder === "asc"
        ? a.orderNumber.localeCompare(b.orderNumber)
        : b.orderNumber.localeCompare(a.orderNumber);
    }
    if (sortField === "value") {
      return sortOrder === "asc"
        ? a.orderValue - b.orderValue
        : b.orderValue - a.orderValue;
    }
    if (sortField === "client") {
      return sortOrder === "asc"
        ? a.client.localeCompare(b.client)
        : b.client.localeCompare(a.client);
    }
    return 0;
  });

  // Paginar
  const paginatedPayments = sortedPayments.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Função para renderizar o badge de status
  const renderStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { variant: "secondary", icon: Clock },
      paid: { variant: "success", icon: CheckCircle },
      overdue: { variant: "destructive", icon: AlertCircle },
      partial: { variant: "warning", icon: AlertCircle },
    }

    const config = statusConfig[status] || { variant: "outline", icon: AlertCircle }
    const Icon = config.icon

    return (
      <Badge variant={config.variant as any} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        <span>{t(status)}</span>
      </Badge>
    )
  }

  // Função para renderizar o ícone do método de pagamento
  const renderMethodIcon = (method: string) => {
    if (method === t("bankTransfer")) return <BanknoteIcon className="h-4 w-4 text-primary" />
    if (method === t("creditCard")) return <CreditCard className="h-4 w-4 text-primary" />
    if (method === t("bankSlip")) return <Receipt className="h-4 w-4 text-primary" />
    return <CreditCard className="h-4 w-4 text-primary" />
  }

  // Calcular totais por cliente
  const getClientTotals = (clientName: string) => {
    const clientPayments = payments.filter((p) => p.client === clientName)
    return {
      totalOrders: clientPayments.length,
      totalOrderValue: clientPayments.reduce((sum, p) => sum + p.orderValue, 0),
      totalPIValue: clientPayments.reduce((sum, p) => sum + p.piValue, 0),
      totalPaid: clientPayments.reduce((sum, p) => sum + p.paidAmount, 0),
      totalRemaining: clientPayments.reduce((sum, p) => sum + p.remainingAmount, 0),
    }
  }

  // Formulário de registro manual
  function RegisterPaymentForm({ onSuccess }) {
    const [form, setForm] = useState({
      customer_id: "",
      order_id: "",
      proforma_id: "",
      valor_pago: "",
      data_pagamento: "",
      origem: "",
      observacao: "",
    })
    const handleSubmit = async (e) => {
      e.preventDefault()
      const res = await fetch("/api-bridge/register-payment.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      })
      const data = await res.json()
      if (data.success) {
        alert(t("paymentRecordedSuccessfully"))
        setForm({
          customer_id: "",
          order_id: "",
          proforma_id: "",
          valor_pago: "",
          data_pagamento: "",
          origem: "",
          observacao: "",
        })
        onSuccess()
      } else {
        alert(t("errorRecordingPayment", { error: data.error }))
      }
    }
    return (
      <form onSubmit={handleSubmit} className="space-y-2 p-4 border rounded bg-gray-50 mb-4">
        <input type="number" placeholder="ID do Cliente" value={form.customer_id} onChange={e => setForm(f => ({ ...f, customer_id: e.target.value }))} required className="border p-1 rounded w-full" />
        <input type="number" placeholder="ID do Pedido" value={form.order_id} onChange={e => setForm(f => ({ ...f, order_id: e.target.value }))} required className="border p-1 rounded w-full" />
        <input type="number" placeholder="ID da Proforma" value={form.proforma_id} onChange={e => setForm(f => ({ ...f, proforma_id: e.target.value }))} className="border p-1 rounded w-full" />
        <input type="number" step="0.01" placeholder="Valor Pago" value={form.valor_pago} onChange={e => setForm(f => ({ ...f, valor_pago: e.target.value }))} required className="border p-1 rounded w-full" />
        <input type="date" placeholder="Data do Pagamento" value={form.data_pagamento} onChange={e => setForm(f => ({ ...f, data_pagamento: e.target.value }))} required className="border p-1 rounded w-full" />
        <input type="text" placeholder="Origem (ex: swift, ted, pix)" value={form.origem} onChange={e => setForm(f => ({ ...f, origem: e.target.value }))} className="border p-1 rounded w-full" />
        <input type="text" placeholder="Observação" value={form.observacao} onChange={e => setForm(f => ({ ...f, observacao: e.target.value }))} className="border p-1 rounded w-full" />
        <div className="flex gap-2">
          <button type="submit" className="bg-blue-600 text-white px-4 py-1 rounded">Registrar</button>
          <button type="button" className="bg-gray-300 px-4 py-1 rounded" onClick={() => setShowForm(false)}>Cancelar</button>
        </div>
      </form>
    )
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center gap-4">
          <div>
            <h1 className="text-2xl md:text-3xl font-bold">
              {t("payments")}
            </h1>
            <p className="text-muted-foreground">{t("manageAndTrackPayments")}</p>
          </div>
        </div>

        <div className="flex gap-2">
          <Button 
            className="gap-2 px-6 py-2 text-base font-medium min-w-[180px] bg-green-600 hover:bg-green-700 text-white border-green-600" 
            onClick={() => router.push("/admin/payments/client-dashboard")}
          >
            <DollarSign className="h-5 w-5" />
            {t("informPayment")}
          </Button>
        </div>
      </div>

      {/* Cards de Resumo Financeiro */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("totalOrders")}</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              R$ {allClientsFinancialData.totalCredits.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              {t("totalOrdersDescription")}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("totalPaid")}</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              R$ {allClientsFinancialData.totalPaid.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              {t("totalPaidDescription")}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("totalDebt")}</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              R$ {allClientsFinancialData.totalDebt.toFixed(2)}
            </div>
            <p className="text-xs text-muted-foreground">
              {t("totalDebtDescription")}
            </p>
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
              {t("all")}
            </button>
            <button
              onClick={() => setActiveFilter("pendente")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeFilter === "pendente"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {t("pending")}
            </button>
            <button
              onClick={() => setActiveFilter("parcial")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeFilter === "parcial"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {t("partial")}
            </button>
            <button
              onClick={() => setActiveFilter("pago")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeFilter === "pago"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {t("paid")}
            </button>
            <button
              onClick={() => setActiveFilter("atrasado")}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                activeFilter === "atrasado"
                  ? "bg-white text-gray-900 shadow-sm"
                  : "text-gray-600 hover:text-gray-900"
              }`}
            >
              {t("overdue")}
            </button>
          </div>
        </div>
        <div className="flex items-center gap-4">
          <div className="text-sm text-gray-600">
            {filteredPayments.length} {t("of")} {payments.length} {t("orders")}
          </div>
          <Button 
            variant="outline" 
            size="sm" 
            onClick={() => {
              console.log('🔄 Forçando recarregamento dos dados...')
              fetchPayments()
              fetchAllClientsFinancialData()
            }}
            className="flex items-center gap-2"
          >
            <RefreshCw className="h-4 w-4" />
            {t("refresh")}
          </Button>
        </div>
      </div>



      {/* Dialog de Registro de Pagamento */}
      <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("recordPayment")}</DialogTitle>
          </DialogHeader>
          {selectedPayment && (
            <div className="space-y-4">
              <div className="bg-muted p-3 rounded-lg">
                <div className="text-sm space-y-1">
                  <p>
                    <strong>{t("reference")}:</strong> {selectedPayment.reference}
                  </p>
                  <p>
                    <strong>{t("client")}:</strong> {selectedPayment.client}
                  </p>
                  <p>
                    <strong>{t("orderValue")}:</strong>{" "}
                    <span className="text-blue-600 font-medium">
                      ${Number(selectedPayment.valor_pedido || selectedPayment.orderValue || 0).toFixed(2)}
                    </span>
                  </p>
                  {selectedPayment.valor_proforma && selectedPayment.valor_proforma > 0 && (
                    <p>
                      <strong>{t("proformaValue")}:</strong>{" "}
                      <span className="text-green-600 font-medium">
                        ${Number(selectedPayment.valor_proforma).toFixed(2)}
                      </span>
                    </p>
                  )}
                  {selectedPayment.valor_credito && selectedPayment.valor_credito > 0 ? (
                    <p>
                      <strong>{t("generatedCredit")}:</strong>{" "}
                      <span className="text-green-600 font-medium">
                        ${Number(selectedPayment.valor_credito).toFixed(2)}
                      </span>
                    </p>
                  ) : (
                    <p>
                      <strong>
                        {Number(selectedPayment.remainingAmount) < 0 ? t("availableCredit") : t("remainingOrderValue")}
                      </strong>{" "}
                      <span className={`font-medium ${
                        Number(selectedPayment.remainingAmount) < 0 
                          ? "text-green-600" 
                          : Number(selectedPayment.remainingAmount) > 0 
                            ? "text-red-600" 
                            : "text-gray-600"
                      }`}>
                        ${Number(selectedPayment.remainingAmount).toFixed(2)}
                      </span>
                    </p>
                  )}
                  {clientCredits[selectedPayment.client] > 0 && (
                    <p>
                      <strong>{t("clientCredit")}:</strong>{" "}
                      <span className="text-green-600 font-medium">
                        ${clientCredits[selectedPayment.client].toFixed(2)}
                      </span>
                    </p>
                  )}
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="amount">
                    {t("paymentAmount")} *
                  </Label>
                  <Input
                    id="amount"
                    type="number"
                    placeholder="0.00"
                    value={paymentForm.amount}
                    onChange={(e) => setPaymentForm((prev) => ({ ...prev, amount: e.target.value }))}
                    step="0.01"
                    min="0"
                  />
                  {selectedPayment?.valor_proforma && selectedPayment.valor_proforma > 0 && (
                    <p className="text-xs text-muted-foreground mt-1">
                      💡 {t("informPaymentAmountTip")}
                    </p>
                  )}
                </div>

                <div className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    id="allowOverpayment"
                    checked={paymentForm.allowOverpayment}
                    onChange={(e) => setPaymentForm((prev) => ({ ...prev, allowOverpayment: e.target.checked }))}
                  />
                  <Label htmlFor="allowOverpayment" className="text-sm">
                    {t("allowOverpaymentCreateCredit")}
                  </Label>
                </div>

                <div>
                  <Label htmlFor="date">{t("paymentDate")} *</Label>
                  <Input
                    id="date"
                    type="date"
                    value={paymentForm.date}
                    onChange={(e) => setPaymentForm((prev) => ({ ...prev, date: e.target.value }))}
                  />
                </div>

                <div>
                  <Label htmlFor="method">{t("paymentMethod")} *</Label>
                  <Select
                    value={paymentForm.method}
                    onValueChange={(value) => setPaymentForm((prev) => ({ ...prev, method: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="bank_transfer">{t("bankTransfer")}</SelectItem>
                      <SelectItem value="credit_card">{t("creditCard")}</SelectItem>
                      <SelectItem value="bank_slip">{t("bankSlip")}</SelectItem>
                      <SelectItem value="cash">{t("cash")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="type">{t("paymentType")} *</Label>
                  <Select
                    value={paymentForm.type}
                    onValueChange={(value) => setPaymentForm((prev) => ({ ...prev, type: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="PI">PI (Proforma Invoice)</SelectItem>
                      <SelectItem value="Servico">{t("service")}</SelectItem>
                      <SelectItem value="Repasse">{t("transfer")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="notes">{t("notes")}</Label>
                  <Textarea
                    id="notes"
                    placeholder={t("paymentNotesPlaceholder")}
                    value={paymentForm.notes}
                    onChange={(e) => setPaymentForm((prev) => ({ ...prev, notes: e.target.value }))}
                    rows={3}
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  onClick={handleRecordPayment}
                  disabled={!paymentForm.amount || Number.parseFloat(paymentForm.amount) <= 0 || isSubmitting}
                  className="flex-1 min-w-[140px]"
                >
                  {isSubmitting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      {t("processing")}
                    </>
                  ) : (
                    <>
                      <Save className="h-4 w-4 mr-2" />
                      {t("savePayment")}
                    </>
                  )}
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setIsPaymentDialogOpen(false)}
                  disabled={isSubmitting}
                >
                  {t("cancel")}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Dialog de Transferência de Crédito */}
      <Dialog open={isTransferDialogOpen} onOpenChange={setIsTransferDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>{t("transferClientCredit")}</DialogTitle>
          </DialogHeader>
          {selectedClientForCredit && (
            <div className="space-y-4">
              <div className="bg-muted p-3 rounded-lg">
                <div className="text-sm space-y-1">
                  <p>
                    <strong>{t("client")}:</strong> {selectedClientForCredit.client}
                  </p>
                  <p>
                    <strong>{t("availableCredit")}:</strong>{" "}
                    <span className="text-green-600 font-medium">${selectedClientForCredit.credit.toFixed(2)}</span>
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="toPayment">{t("targetPayment")} *</Label>
                  <Select
                    value={transferForm.toPayment}
                    onValueChange={(value) => setTransferForm((prev) => ({ ...prev, toPayment: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder={t("selectPayment")} />
                    </SelectTrigger>
                    <SelectContent>
                      {getOpenOrdersForClient(selectedClientForCredit.client).map((payment) => (
                        <SelectItem key={payment.reference} value={payment.reference}>
                          {payment.reference} - ${payment.remainingAmount.toFixed(2)}
                        </SelectItem>
                      ))}
                      {/* Também permitir transferir para outros clientes */}
                      {payments
                        .filter((p) => p.client !== selectedClientForCredit.client && p.remainingAmount > 0)
                        .map((payment) => (
                          <SelectItem key={payment.reference} value={payment.reference}>
                            {payment.reference} ({payment.client}) - ${payment.remainingAmount.toFixed(2)}
                          </SelectItem>
                        ))}
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label htmlFor="transferAmount">{t("transferAmount")} *</Label>
                  <Input
                    id="transferAmount"
                    type="number"
                    placeholder="0.00"
                    value={transferForm.amount}
                    onChange={(e) => setTransferForm((prev) => ({ ...prev, amount: e.target.value }))}
                    step="0.01"
                    min="0"
                    max={selectedClientForCredit.credit}
                  />
                </div>

                <div>
                  <Label htmlFor="transferNotes">{t("transferNotes")}</Label>
                  <Textarea
                    id="transferNotes"
                    placeholder={t("transferNotesPlaceholder")}
                    value={transferForm.notes}
                    onChange={(e) => setTransferForm((prev) => ({ ...prev, notes: e.target.value }))}
                    rows={3}
                  />
                </div>
              </div>

              <div className="flex gap-2 pt-4">
                <Button
                  onClick={handleTransferCredit}
                  disabled={
                    !transferForm.toPayment ||
                    !transferForm.amount ||
                    Number.parseFloat(transferForm.amount) <= 0 ||
                    Number.parseFloat(transferForm.amount) > selectedClientForCredit.credit
                  }
                  className="flex-1"
                >
                  <ArrowRightLeft className="h-4 w-4 mr-2" />
                  {t("transferCredit")}
                </Button>
                <Button variant="outline" onClick={() => setIsTransferDialogOpen(false)}>
                  {t("cancel")}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Filtros e ordenação */}
      <div className="flex flex-wrap gap-4 mb-4 items-center p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center gap-2">
          <Label className="whitespace-nowrap">{t("client")}:</Label>
          <Select value={clientFilter} onValueChange={setClientFilter}>
            <SelectTrigger className="min-w-[160px]">
              <SelectValue placeholder={t("allClients")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="__all__">{t("allClients")}</SelectItem>
              {clients.map((c) => (
                <SelectItem key={c} value={c}>{c}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Label className="whitespace-nowrap">{t("orderStatus")}:</Label>
          <Select value={orderStatusFilter} onValueChange={setOrderStatusFilter}>
            <SelectTrigger className="min-w-[160px]">
              <SelectValue placeholder={t("selectOrderStatus")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("allStatuses")}</SelectItem>
              <SelectItem value="pendente">{t("pending")}</SelectItem>
              <SelectItem value="aprovado">{t("approved")}</SelectItem>
              <SelectItem value="em_producao">{t("inProduction")}</SelectItem>
              <SelectItem value="enviado">{t("shipped")}</SelectItem>
              <SelectItem value="entregue">{t("delivered")}</SelectItem>
              <SelectItem value="proforma_disponivel">{t("proformaAvailable")}</SelectItem>
              <SelectItem value="carregamento">{t("loading")}</SelectItem>
              <SelectItem value="transporte">{t("transport")}</SelectItem>
              <SelectItem value="finalizado">{t("finished")}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center gap-2">
          <Label className="whitespace-nowrap">{t("sortBy")}:</Label>
          <Select value={sortField} onValueChange={setSortField}>
            <SelectTrigger className="min-w-[140px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="date">{t("date")}</SelectItem>
              <SelectItem value="value">{t("value")}</SelectItem>
              <SelectItem value="client">{t("client")}</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" size="icon" onClick={() => setSortOrder(sortOrder === "asc" ? "desc" : "asc")}>
            {sortOrder === "asc" ? <ChevronDown /> : <ChevronUp />}
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Label className="whitespace-nowrap">{t("filterByDate")}:</Label>
          <Select value={dateFilter} onValueChange={(value) => {
            setDateFilter(value)
            if (value !== 'specific') {
              setSelectedDate("")
            }
          }}>
            <SelectTrigger className="min-w-[160px]">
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
            />
          )}
        </div>
      </div>

      {/* Tabela de Pagamentos */}
      <Card>
        <CardContent className="p-6">
          <div className="rounded-md border">
            <TooltipProvider>
            <Table>
              <TableHeader>
                <TableRow>
                  {/* <TableHead>{t("reference")}</TableHead> */}
                  <TableHead>{t("order")}</TableHead>
                  {/* Remover a coluna separada de proforma */}
                  {/* <TableHead>Nº Proforma</TableHead> */}
                  <TableHead>{t("client")}</TableHead>
                  {/* <TableHead>{t("dueDate")}</TableHead> */}
                  <TableHead className="text-right">{t("orderValue")}</TableHead>
                  <TableHead className="text-right">{t("paidAmount")}</TableHead>
                  <TableHead className="text-right">{t("remaining")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {paginatedPayments.length > 0 ? (
                  paginatedPayments.map((payment, index) => (
                    <TableRow key={`${payment.order_id}-${payment.orderNumber}-${index}`}>
                      {/* <TableCell className="font-medium">{payment.reference}</TableCell> */}
                      <TableCell>
                        <div className="space-y-1">
                          <Link href={`/admin/payments/order/${payment.orderNumber}`} className="font-medium text-primary hover:underline">
                            {payment.orderNumber}
                          </Link>
                           {payment.proforma_numero && (
                             <Tooltip delayDuration={0} onOpenChange={(open) => { if (open) ensureProformaValue(payment.orderNumber) }}>
                               <TooltipTrigger asChild>
                                 <div className="text-xs text-green-600 font-medium cursor-pointer select-none">
                                   {payment.proforma_numero}
                                 </div>
                               </TooltipTrigger>
                               <TooltipContent>
                                 {proformaLoading[payment.orderNumber]
                                   ? t("loading")
                                   : `${t("proformaValue")}: $${(
                                         proformaValues[payment.orderNumber] ?? Number(payment.piValue || payment.valor_proforma || 0)
                                       ).toFixed(2)}`}
                               </TooltipContent>
                             </Tooltip>
                           )}
                          {Number(payment.remainingAmount) < 0 && (
                            <div className="text-xs text-green-600 font-medium">
                              +${Math.abs(Number(payment.remainingAmount)).toFixed(2)} {t("generatedCredit")}
                            </div>
                          )}
                        </div>
                      </TableCell>
                      {/* Remover a célula separada de proforma */}
                      {/* <TableCell>{payment.proforma_numero || '-'}</TableCell> */}
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <div>
                            <div>{payment.client}</div>
                            {clientCredits[payment.client] !== 0 && (
                              <div
                                className={`text-xs ${
                                  clientCredits[payment.client] > 0 ? "text-green-600" : "text-red-600"
                                }`}
                              >
                                {clientCredits[payment.client] > 0 ? "+" : ""}
                                {(clientCredits[payment.client] ?? 0).toFixed(2)} {t("credit")}
                              </div>
                            )}
                          </div>
                        </div>
                      </TableCell>
                      {/* <TableCell>{payment.dueDate}</TableCell> */}
                      <TableCell className="text-right font-medium">
                        ${(Number(payment.orderValue) || 0).toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right font-medium text-green-600">
                        ${(Number(payment.paidAmount) || 0).toFixed(2)}
                      </TableCell>
                      <TableCell className={`text-right font-medium ${
                        Number(payment.remainingAmount) < 0 
                          ? "text-green-600" 
                          : Number(payment.remainingAmount) > 0 
                            ? "text-red-600" 
                            : "text-gray-600"
                      }`}>
                        ${(Number(payment.remainingAmount) || 0).toFixed(2)}
                      </TableCell>
                      <TableCell><PedidoStatusBadge status={payment.statusPedido as any} statusFinalizado={payment.status_finalizado} /></TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-6">
                      <div className="flex flex-col items-center justify-center text-muted-foreground">
                        <CreditCard className="h-10 w-10 mb-2" />
                        <p>{t("noPaymentsFound")}</p>
                        <p className="text-sm">{t("tryAdjustingFiltersPayments")}</p>
                      </div>
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
            </TooltipProvider>
          </div>
        </CardContent>
      </Card>

      {/* Paginação */}
      <div className="flex justify-center items-center gap-2 mt-4">
        <Button variant="outline" size="icon" onClick={() => setCurrentPage((p) => Math.max(1, p - 1))} disabled={currentPage === 1}>
          <ChevronLeft />
        </Button>
        <span>{currentPage} / {totalPages}</span>
        <Button variant="outline" size="icon" onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))} disabled={currentPage === totalPages}>
          <ChevronRight />
        </Button>
      </div>
    </div>
  )
}
