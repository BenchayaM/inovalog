"use client";
import { useState, useEffect, useMemo } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { ArrowLeft, DollarSign, CheckCircle, AlertCircle, Package } from "lucide-react";
import { useTranslation } from "@/lib/TranslationProvider";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select as UiSelect, SelectContent as UiSelectContent, SelectItem as UiSelectItem, SelectTrigger as UiSelectTrigger, SelectValue as UiSelectValue } from "@/components/ui/select";
import { Pagination, PaginationContent, PaginationEllipsis, PaginationItem, PaginationLink, PaginationNext, PaginationPrevious } from "@/components/ui/pagination";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

interface Payment {
  id?: number;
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
  cliente_nome?: string;
  valor_pedido?: number;
  valor_proforma?: number;
  valor_pago?: number;
  valor_restante?: number;
  valor_credito?: number;
  proforma_id?: string;
  proforma_numero?: string;
}

export default function ClientDashboardPage() {
  const { t } = useTranslation();
  const [selectedClient, setSelectedClient] = useState<string>("");
  const [clients, setClients] = useState<string[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const router = useRouter();
  const [isPaymentDialogOpen, setIsPaymentDialogOpen] = useState(false);
  const [isCreditDialogOpen, setIsCreditDialogOpen] = useState(false);
  const [paymentForm, setPaymentForm] = useState({
    amount: "",
    date: "",
    type: "PI",
    notes: "",
    isPartialPayment: false
  });
  const [creditForm, setCreditForm] = useState({
    amount: "",
    date: new Date().toISOString().split('T')[0],
    notes: ""
  });
  const [pedidoFilter, setPedidoFilter] = useState("open");
  const [selectedPedidos, setSelectedPedidos] = useState<string[]>([]);
  const [pedidoSearch, setPedidoSearch] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [customerCredits, setCustomerCredits] = useState<number>(0);
  const [selectAllClicked, setSelectAllClicked] = useState<boolean>(false);
  const [activeFilter, setActiveFilter] = useState("todos");
  const [currentPage, setCurrentPage] = useState(1);
  const [itemsPerPage] = useState(10);
  // Novos estados para filtro de data
  const [dateFilter, setDateFilter] = useState("all");
  const [selectedDate, setSelectedDate] = useState("");

  // Log de acesso à página
  useEffect(() => {
    console.log('=== LOG ACESSO PÁGINA CLIENT DASHBOARD ADMIN ===')
    console.log('Data/Hora:', new Date().toLocaleString('pt-BR'))
    console.log('URL:', window.location.href)
    console.log('User Agent:', navigator.userAgent)
    console.log('================================================')
  }, [])

  useEffect(() => {
    console.log("Carregando dados da API...");
    
    // Carregar TODOS os clientes primeiro (independente de terem pedidos)
    fetch("/api/customers")
      .then(res => res.json())
      .then(customerData => {
        console.log("Clientes carregados:", customerData);
        if (customerData.success) {
          const allClients = customerData.data.map((c: any) => c.nome).filter(Boolean);
          console.log("Todos os clientes:", allClients);
          setClients(allClients);
        }
      })
      .catch(error => {
        console.error("Erro ao carregar clientes:", error);
        // Fallback: tentar carregar clientes via API PHP
        fetch("http://localhost/Inovalog/api-bridge/customers.php")
          .then(res => res.json())
          .then(data => {
            if (data.success) {
              const allClients = data.data.map((c: any) => c.nome).filter(Boolean);
              setClients(allClients);
            }
          })
          .catch(err => console.error("Erro no fallback:", err));
      });
    
    // Carregar pedidos separadamente (pode estar vazio)
    fetch("/api/orders/all-with-customers")
      .then(res => res.json())
      .then(data => {
        console.log("=== DEBUG API PEDIDOS ===");
        console.log("Dados de pedidos recebidos:", data);
        console.log("Total de pedidos:", data.data?.length || 0);
        
        if (data.success) {
          // Mapear pedidos para o formato esperado
          const mapped = (data.data || []).map((p: any) => {
            // Usar o valor com reajuste calculado pela API
            const orderValue = p.valor_com_reajuste ?? p.valor_total_calculado ?? 0;
            const paidAmount = p.valor_pago ?? 0;
            const remainingAmount = p.valor_restante_com_reajuste ?? (orderValue - paidAmount);
            
            console.log(`Pedido ${p.numero}:`, {
              customer_nome: p.customer_nome,
              valor_total_calculado: p.valor_total_calculado,
              valor_com_reajuste: p.valor_com_reajuste,
              valor_restante_com_reajuste: p.valor_restante_com_reajuste,
              orderValue,
              paidAmount,
              remainingAmount
            });
            
            return {
            ...p,
              orderValue: orderValue,
            piValue: p.valor_proforma ?? 0, // Usar valor da proforma da API
              paidAmount: paidAmount,
              remainingAmount: remainingAmount,
            valor_credito: p.valor_credito ?? 0,
            client: p.customer_nome ?? "",
            orderNumber: p.numero ?? "",
            reference: p.numero ?? "",
            dueDate: "",
            statusPedido: p.status_pedido ?? "",
            status: "pendente",
            proforma_id: p.proforma_id ?? "",
            proforma_numero: p.proforma_numero ?? "",
            };
          });
          
                      console.log("Pedidos mapeados:", mapped);
          console.log("Clientes encontrados:", Array.from(new Set(mapped.map(p => p.client))));
            console.log("Valores de proforma nos pedidos:", mapped.map(p => ({ 
              orderNumber: p.orderNumber, 
              piValue: p.piValue,
              valor_proforma: p.valor_proforma 
            })));
            setPayments(mapped);
        } else {
          console.error("Erro na API de pedidos:", data.error);
        }
      })
      .catch(error => {
        console.error("Erro ao carregar pedidos:", error);
      });
  }, []);

  // Função para recarregar dados dos pedidos
  const reloadPaymentsData = async () => {
    try {
      console.log("Recarregando dados dos pedidos...");
      
      // Recarregar pedidos
      const ordersResponse = await fetch("/api/orders/all-with-customers");
      const ordersData = await ordersResponse.json();
      
      if (ordersData.success) {
        const mapped = (ordersData.data || []).map((p: any) => {
          // Usar o valor com reajuste calculado pela API
          const orderValue = p.valor_com_reajuste ?? p.valor_total_calculado ?? 0;
          const paidAmount = p.valor_pago ?? 0;
          const remainingAmount = p.valor_restante_com_reajuste ?? (orderValue - paidAmount);
          
          return {
          ...p,
            orderValue: orderValue,
          piValue: p.valor_proforma ?? 0,
            paidAmount: paidAmount,
            remainingAmount: remainingAmount,
          valor_credito: p.valor_credito ?? 0,
          client: p.customer_nome ?? "",
          orderNumber: p.numero ?? "",
          reference: p.numero ?? "",
          dueDate: "",
          statusPedido: p.status_pedido ?? "",
          status: "pendente",
          proforma_id: p.proforma_id ?? "",
          proforma_numero: p.proforma_numero ?? "",
          };
        });
        setPayments(mapped);
        console.log("Dados dos pedidos recarregados com sucesso");
      }
      
      // Recarregar créditos se há cliente selecionado
      if (selectedClient) {
        console.log("Recarregando créditos para cliente:", selectedClient);
        const customerResponse = await fetch("/api/customers");
        const customerData = await customerResponse.json();
        const customer = customerData.data.find((c: any) => c.nome === selectedClient);
        
        if (customer) {
          console.log("Cliente encontrado, buscando créditos:", customer.id);
          const financialResponse = await fetch(`/api/customers/${customer.id}/financial-statement`);
          const financialData = await financialResponse.json();
          
          if (financialData.success) {
            console.log("Novos créditos carregados:", financialData.clientCredit);
            setCustomerCredits(financialData.clientCredit || 0);
            console.log("Créditos recarregados com sucesso");
          } else {
            console.error("Erro ao carregar créditos:", financialData.error);
          }
        } else {
          console.error("Cliente não encontrado para recarregar créditos");
        }
      }
    } catch (error) {
      console.error("Erro ao recarregar dados:", error);
    }
  };

  // Buscar créditos quando cliente é selecionado
  useEffect(() => {
    if (selectedClient) {
      console.log("Buscando créditos para cliente:", selectedClient);
      
      // Primeiro buscar o ID do cliente
      fetch("/api/customers")
        .then(res => res.json())
        .then(customerData => {
          if (customerData.success) {
            const customer = customerData.data.find((c: any) => c.nome === selectedClient);
            if (customer) {
              console.log("Cliente encontrado, buscando créditos:", customer.id);
              
              // Buscar extrato financeiro do cliente (inclui crédito disponível)
              fetch(`/api/customers/${customer.id}/financial-statement`)
                .then(res => res.json())
                .then(financialData => {
                  if (financialData.success) {
                    console.log("Extrato financeiro carregado:", financialData);
                    setCustomerCredits(financialData.clientCredit || 0);
                  } else {
                    console.error("Erro ao carregar extrato financeiro:", financialData.error);
                    setCustomerCredits(0);
                  }
                })
                .catch(error => {
                  console.error("Erro ao buscar extrato financeiro:", error);
                  setCustomerCredits(0);
                });
            }
          }
        })
        .catch(error => {
          console.error("Erro ao buscar cliente:", error);
          setCustomerCredits(0);
        });
    } else {
      setCustomerCredits(0);
    }
  }, [selectedClient]);

  // Resumo financeiro do cliente selecionado
  const resumo = useMemo(() => {
    if (!selectedClient) return null;
    const pedidos = payments.filter(p => p.client === selectedClient);
    const totalPedidos = pedidos.length;
    const totalPedidoValor = pedidos.reduce((sum, p) => sum + (Number(p.orderValue) || 0), 0);
    const totalPago = pedidos.reduce((sum, p) => sum + (Number(p.paidAmount) || 0), 0);
    const totalEmAberto = pedidos.reduce((sum, p) => sum + (Number(p.remainingAmount) || 0), 0);
    // Dívida total deve considerar SOMENTE os valores positivos dos pedidos (não abater créditos / saldos negativos)
    const totalDividaSomentePositivos = pedidos.reduce((sum, p) => {
      const restante = Number(p.remainingAmount) || 0;
      return sum + (restante > 0 ? restante : 0);
    }, 0);
    
    // Crédito disponível já vem calculado da API
    const credito = customerCredits;
    
    // CORREÇÃO: Dívida total deve ser apenas valores POSITIVOS (pedidos em aberto)
    // Se totalEmAberto for negativo (overpayment), dívida total = 0
    const dividaTotal = totalDividaSomentePositivos;
    
    // Saldo: crédito disponível - total em aberto
    const saldo = credito - totalEmAberto;
    return {
      totalPedidos,
      totalPedidoValor,
      totalPago,
      totalEmAberto,
      dividaTotal, // NOVO: Dívida total corrigida
      credito,
      saldo,
    };
  }, [selectedClient, payments, customerCredits]);

  // Pedidos filtrados
  const pedidosFiltrados = payments.filter((payment) => {
    console.log('=== DEBUG FILTRO ===');
    console.log('activeFilter:', activeFilter);
    console.log('selectedClient:', selectedClient);
    console.log('payment.client:', payment.client);
    console.log('payment.remainingAmount:', payment.remainingAmount);
    console.log('payment.paidAmount:', payment.paidAmount);
    console.log('Comparação clientes:', `"${payment.client}" === "${selectedClient}" = ${payment.client === selectedClient}`);
    
    // Filtrar apenas pedidos do cliente selecionado
    if (payment.client !== selectedClient) {
      console.log('Filtrado por cliente - não é o cliente selecionado');
      return false;
    }
    
    // Aplicar filtro de status baseado no activeFilter
    if (activeFilter !== "todos") {
      const remainingAmount = Number(payment.remainingAmount);
      const paidAmount = Number(payment.paidAmount);
      
      console.log('Aplicando filtro de status:', activeFilter);
      console.log('remainingAmount (Number):', remainingAmount);
      console.log('paidAmount (Number):', paidAmount);
      
      switch (activeFilter) {
        case "pendente":
          const isPendente = remainingAmount > 0 && paidAmount === 0;
          console.log('É pendente?', isPendente);
          if (!isPendente) return false;
          break;
        case "parcial":
          const isParcial = remainingAmount > 0 && paidAmount > 0;
          console.log('É parcial?', isParcial);
          if (!isParcial) return false;
          break;
        case "pago":
          const isPago = remainingAmount === 0 && paidAmount > 0;
          console.log('É pago?', isPago);
          if (!isPago) return false;
          break;
        case "atrasado":
          const isAtrasado = remainingAmount > 0;
          console.log('É atrasado?', isAtrasado);
          if (!isAtrasado) return false;
          break;
      }
    }

    // Aplicar filtro de busca
    if (pedidoSearch && !((payment.orderNumber || "").toLowerCase().includes(pedidoSearch.toLowerCase()) || (payment.proforma_id || "").toString().toLowerCase().includes(pedidoSearch.toLowerCase()))) return false;
    
    // Filtro de data
    if (dateFilter !== "all") {
      const orderDate = new Date(payment.dueDate || payment.reference || new Date());
      const today = new Date();
      
      switch (dateFilter) {
        case "today":
          const todayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate());
          const todayEnd = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);
          if (orderDate < todayStart || orderDate > todayEnd) return false;
          break;
        case "week":
          const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
          if (orderDate < weekAgo) return false;
          break;
        case "month":
          const monthAgo = new Date(today.getFullYear(), today.getMonth() - 1, today.getDate());
          if (orderDate < monthAgo) return false;
          break;
        case "year":
          const yearAgo = new Date(today.getFullYear() - 1, today.getMonth(), today.getDate());
          if (orderDate < yearAgo) return false;
          break;
        case "specific":
          if (selectedDate) {
            const orderDateString = orderDate.toISOString().split('T')[0];
            if (orderDateString !== selectedDate) return false;
          }
          break;
      }
    }
    
    console.log('Pedido incluído no filtro');
    return true;
  });

  // Calcular paginação
  const totalItems = pedidosFiltrados.length;
  const totalPages = Math.ceil(totalItems / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const currentPedidos = pedidosFiltrados.slice(startIndex, endIndex);

  // Função para gerar páginas para exibição
  const getPageNumbers = (): Array<number | 'ellipsis'> => {
    const pages: Array<number | 'ellipsis'> = [];
    const maxVisiblePages = 5;

    if (totalPages <= maxVisiblePages) {
      // Mostrar todas as páginas se houver 5 ou menos
      for (let i = 1; i <= totalPages; i++) {
        pages.push(i);
      }
    } else {
      // Lógica para mostrar páginas com ellipsis
      if (currentPage <= 3) {
        // Páginas iniciais
        for (let i = 1; i <= 4; i++) {
          pages.push(i);
        }
        pages.push('ellipsis');
        pages.push(totalPages);
      } else if (currentPage >= totalPages - 2) {
        // Páginas finais
        pages.push(1);
        pages.push('ellipsis');
        for (let i = totalPages - 3; i <= totalPages; i++) {
          pages.push(i);
        }
      } else {
        // Páginas do meio
        pages.push(1);
        pages.push('ellipsis');
        for (let i = currentPage - 1; i <= currentPage + 1; i++) {
          pages.push(i);
        }
        pages.push('ellipsis');
        pages.push(totalPages);
      }
    }

    return pages;
  };

  // Calcular valor total dos pedidos selecionados
  const selectedOrdersTotal = useMemo(() => {
    return pedidosFiltrados
      .filter(pedido => selectedPedidos.includes(pedido.orderNumber))
      .reduce((sum, pedido) => sum + Number(pedido.remainingAmount), 0);
  }, [selectedPedidos, pedidosFiltrados]);

  // Atualizar valor do pagamento quando pedidos são selecionados (se não for pagamento parcial)
  // MODIFICADO: Permitir valores maiores que o valor restante para gerar crédito
  useEffect(() => {
    if (!paymentForm.isPartialPayment && selectedOrdersTotal > 0 && !paymentForm.amount) {
      // Só preencher automaticamente se o campo estiver vazio
      setPaymentForm(prev => ({ ...prev, amount: selectedOrdersTotal.toFixed(2) }));
    }
  }, [selectedOrdersTotal, paymentForm.isPartialPayment, paymentForm.amount]);

  // Monitorar mudanças nos filtros e resetar página
  useEffect(() => {
    console.log('Filtros mudaram - activeFilter:', activeFilter, 'dateFilter:', dateFilter, 'selectedDate:', selectedDate);
    console.log('selectedClient:', selectedClient);
    console.log('Total de payments:', payments.length);
    setCurrentPage(1); // Resetar para primeira página quando mudar filtros
  }, [activeFilter, selectedClient, payments, pedidoSearch, dateFilter, selectedDate]);

  // Função para salvar pagamento
  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedClient) {
      alert('Selecione um cliente para registrar a operação.');
      return;
    }

    console.log('=== DEBUG TIPO DE PAGAMENTO ===');
    console.log('Tipo de pagamento:', paymentForm.type);
    console.log('Valor do pagamento:', paymentForm.amount);
    console.log('Pedidos selecionados:', selectedPedidos);
    console.log('Resumo financeiro:', resumo);
    console.log('================================');

    // Se for usar crédito, precisa ter pedidos selecionados E crédito suficiente
    if (paymentForm.type === 'usar_credito') {
      console.log('=== DEBUG USAR CRÉDITO ===');
      console.log('Pedidos selecionados:', selectedPedidos);
      console.log('Resumo:', resumo);
      console.log('Crédito disponível:', resumo?.credito);
      console.log('Valor a usar:', paymentForm.amount);
      console.log('==========================');
      
      // Para usar crédito do cliente, precisa ter pedidos selecionados E crédito suficiente
      if (selectedPedidos.length === 0) {
        alert('Selecione pelo menos um pedido para usar o crédito.');
        return;
      }
      
      // Verificar se o cliente tem crédito suficiente
      if (!resumo || Number(resumo.credito) <= 0) {
        alert('Este cliente não possui crédito disponível para uso.');
        return;
      }
      
      if (Number(paymentForm.amount) > Number(resumo.credito)) {
        alert(`Crédito insuficiente. Cliente possui R$ ${resumo.credito.toFixed(2)} de crédito, mas você está tentando usar R$ ${paymentForm.amount}.`);
        return;
      }
    } else {
      // Para pagamentos normais (PI, transferencia, repasse, servico), precisa ter pedidos selecionados
      if (selectedPedidos.length === 0) {
        alert('Selecione pelo menos um pedido para registrar o pagamento.');
        return;
      }
      
      // Validação específica para pagamento parcial
      if (paymentForm.isPartialPayment) {
        if (selectedPedidos.length === 0) {
          alert('Para pagamento parcial, você deve selecionar especificamente quais pedidos deseja pagar.');
          return;
        }
        
        // Verificar se o valor do pagamento não excede o total dos pedidos selecionados
        // REMOVIDO: Permitir pagamentos maiores que o valor do pedido para gerar crédito
        const totalSelectedOrders = pedidosFiltrados
          .filter(pedido => selectedPedidos.includes(pedido.orderNumber))
          .reduce((sum, pedido) => sum + Number(pedido.remainingAmount), 0);
        
        // Comentado: Permitir pagamentos excedentes para gerar crédito
        // if (Number(paymentForm.amount) > totalSelectedOrders) {
        //   alert(`O valor do pagamento ($${paymentForm.amount}) não pode exceder o total dos pedidos selecionados ($${totalSelectedOrders.toFixed(2)}).`);
        //   return;
        // }
      }
    }

    if (!paymentForm.amount || Number(paymentForm.amount) <= 0) {
      alert('Informe um valor válido para o pagamento.');
      return;
    }

    // Validação de crédito já foi feita acima para usar_credito

    // Verificação adicional para evitar duplicação
    if (isSubmitting) {
      console.log('Pagamento já está sendo processado, aguarde...');
      return;
    }

    setIsSubmitting(true);

    try {
      // Buscar o ID do cliente
      const customerResponse = await fetch('/api/customers');
      const customerData = await customerResponse.json();
      const customer = customerData.data.find((c: any) => c.nome === selectedClient);
      
      if (!customer) {
        alert('Cliente não encontrado.');
        return;
      }

      console.log('=== DEBUG CLIENTE ===');
      console.log('Customer encontrado:', customer);
      console.log('Customer ID:', customer.id);
      console.log('Customer Nome:', customer.nome);
      console.log('========================');



      // Se for usar crédito do cliente
      if (paymentForm.type === 'usar_credito') {
        // Registrar pagamento nos pedidos selecionados para reduzir valor restante
        const selectedOrders = pedidosFiltrados
          .filter(pedido => selectedPedidos.includes(pedido.orderNumber))
          .filter(pedido => Number(pedido.remainingAmount) > 0);
        
        if (selectedOrders.length === 0) {
          alert('Nenhum pedido válido selecionado para aplicar o crédito.');
          return;
        }
        
        // Distribuir o crédito entre os pedidos selecionados
        let remainingCredit = Number(paymentForm.amount);
        
        for (const pedido of selectedOrders) {
          if (remainingCredit <= 0) break;
          
          // Buscar o ID do pedido
          console.log(`Buscando pedido para aplicar crédito: ${pedido.orderNumber}`);
          const orderResponse = await fetch(`/api/orders/by-number/${pedido.orderNumber}`);
          const orderData = await orderResponse.json();
          
          if (orderData.success) {
            const orderRemainingAmount = Number(pedido.remainingAmount);
            const creditToApply = Math.min(remainingCredit, orderRemainingAmount);
            
            console.log(`Pedido: ${pedido.orderNumber}, Valor restante: ${orderRemainingAmount}, Crédito a aplicar: ${creditToApply}`);
            
            const orderPaymentData = {
              customerId: customer.id,
              orderId: orderData.data.id,
              valorPago: creditToApply,
              origem: 'usar_credito',
              observacao: `Pagamento via crédito do cliente - ${paymentForm.notes || ''}`,
              dataPagamento: paymentForm.date
            };

            console.log('Dados do pagamento via crédito:', orderPaymentData);

            const response = await fetch('/api/admin/payments', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(orderPaymentData)
            });

            const result = await response.json();
            
            if (!result.success) {
              console.error(`Erro ao registrar pagamento via crédito para ${pedido.orderNumber}:`, result);
              alert(`Erro ao aplicar crédito ao pedido ${pedido.orderNumber}: ${result.error}`);
              return;
            } else {
              console.log(`Crédito aplicado com sucesso ao pedido ${pedido.orderNumber}:`, result);
            }
            
            remainingCredit -= creditToApply;
          } else {
            console.error(`Erro ao buscar pedido ${pedido.orderNumber}:`, orderData);
            alert(`Erro ao buscar pedido ${pedido.orderNumber}: ${orderData.error}`);
            return;
          }
        }
      }

      // Para pagamentos normais (não usar_credito), registrar pagamentos específicos para cada pedido selecionado
      if (paymentForm.type !== 'usar_credito') {
        const paymentAmount = Number(paymentForm.amount);
        const selectedOrders = pedidosFiltrados
          .filter(pedido => selectedPedidos.includes(pedido.orderNumber))
          .filter(pedido => Number(pedido.remainingAmount) > 0);
        
        // Verificar se há pedidos válidos para pagamento
        if (selectedOrders.length === 0) {
          alert('Nenhum pedido válido selecionado para pagamento. Verifique se os pedidos têm valor restante.');
          return;
        }
        
        // Distribuir o pagamento entre os pedidos selecionados
        let remainingAmount = paymentAmount;
        
        // MODIFICADO: Permitir pagamentos maiores que o valor restante para gerar crédito
        for (const pedido of selectedOrders) {
          if (remainingAmount <= 0) break;
          
          // Permitir pagamento do valor total, mesmo que exceda o valor restante do pedido
          const orderPaymentAmount = remainingAmount;
          
          if (orderPaymentAmount > 0) {
            // Buscar o ID do pedido
            console.log(`Buscando pedido: ${pedido.orderNumber}`);
            const orderResponse = await fetch(`/api/orders/by-number/${pedido.orderNumber}`);
            const orderData = await orderResponse.json();
            
            if (orderData.success) {
              console.log(`Pedido encontrado: ID ${orderData.data.id}, Valor restante: ${orderData.data.remainingAmount}`);
              console.log(`Pagamento total: ${orderPaymentAmount} (pode exceder o valor restante para gerar crédito)`);
              
              const orderPaymentData = {
                customerId: customer.id,
                orderId: orderData.data.id,
                valorPago: orderPaymentAmount,
                origem: paymentForm.type,
                observacao: `Pagamento aplicado ao pedido ${pedido.orderNumber} - ${paymentForm.notes || ''}`,
                dataPagamento: paymentForm.date
              };

              console.log('Dados do pagamento:', orderPaymentData);

              const response = await fetch('/api/admin/payments', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(orderPaymentData)
              });

              const result = await response.json();
              
              if (!result.success) {
                console.error(`Erro ao registrar pagamento para ${pedido.orderNumber}:`, result);
                alert(`Erro ao registrar pagamento para ${pedido.orderNumber}: ${result.error}`);
                return;
              } else {
                console.log(`Pagamento registrado com sucesso para ${pedido.orderNumber}:`, result);
              }
            } else {
              console.error(`Erro ao buscar pedido ${pedido.orderNumber}:`, orderData);
              alert(`Erro ao buscar pedido ${pedido.orderNumber}: ${orderData.error}`);
              return;
            }
            
            remainingAmount -= orderPaymentAmount;
          }
        }
      }

              alert(t('paymentRecordedSuccessfully'));
      setIsPaymentDialogOpen(false);
      
      // Limpar formulário
      setPaymentForm({
        amount: '',
        date: new Date().toISOString().split('T')[0],
        type: 'PI',
        notes: '',
        isPartialPayment: false
      });
      setSelectedPedidos([]);
      
      // Recarregar dados sem sair da página
      reloadPaymentsData();
    } catch (error) {
      console.error('Erro ao registrar pagamento:', error);
      alert('Erro ao registrar pagamento. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  // Função para adicionar crédito extra
  const handleSubmitCredit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedClient) {
      alert('Selecione um cliente para adicionar crédito.');
      return;
    }

    if (!creditForm.amount || Number(creditForm.amount) <= 0) {
      alert('Informe um valor válido para o crédito.');
      return;
    }

    setIsSubmitting(true);

    try {
      // Buscar o ID do cliente
      const customerResponse = await fetch('/api/customers');
      const customerData = await customerResponse.json();
      const customer = customerData.data.find((c: any) => c.nome === selectedClient);
      
      if (!customer) {
        alert('Cliente não encontrado.');
        return;
      }

      // Adicionar crédito
      const creditData = {
        customerId: customer.id,
        valor: Number(creditForm.amount),
        observacao: creditForm.notes || 'Adição de crédito extra',
        dataCredito: creditForm.date
      };

      console.log('=== DEBUG ADICIONAR CRÉDITO ===');
      console.log('Customer ID:', customer.id);
      console.log('Valor:', creditForm.amount);
      console.log('Dados do crédito:', creditData);
      console.log('==============================');

      const response = await fetch('/api/admin/credits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(creditData)
      });

      const result = await response.json();
      
      if (!result.success) {
        console.error('Erro ao adicionar crédito:', result);
        alert(`Erro ao adicionar crédito: ${result.error}`);
        return;
      }

              alert(t('creditAddedSuccessfully'));
      setIsCreditDialogOpen(false);
      
      // Limpar formulário
      setCreditForm({
        amount: '',
        date: new Date().toISOString().split('T')[0],
        notes: ''
      });
      
      // Recarregar dados
      reloadPaymentsData();
      
    } catch (error) {
      console.error('Erro ao adicionar crédito:', error);
      alert('Erro ao adicionar crédito. Tente novamente.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center gap-4 mb-4">
        <Button variant="outline" size="icon" onClick={() => router.push("/admin/payments")}>
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <h1 className="text-2xl md:text-3xl font-bold">{t("Client Dashboard")}</h1>
      </div>
      
      <div className="flex gap-4 items-center mb-6">
        <Label>{t("client")}:</Label>
        <Select value={selectedClient} onValueChange={setSelectedClient}>
          <SelectTrigger className="min-w-[200px]">
            <SelectValue placeholder={t("selectClient")} />
          </SelectTrigger>
          <SelectContent>
            {clients.map((c) => (
              <SelectItem key={c} value={c}>{c}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      
      {selectedClient ? (
        <>
          {/* Cards de Resumo Financeiro */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t("clientCredit")}</CardTitle>
                <DollarSign className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">
                  R$ {resumo ? Number(resumo.credito).toFixed(2) : "0.00"}
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("creditAvailableForFuturePurchases")}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t("totalPaid")}</CardTitle>
                <CheckCircle className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">
                  R$ {resumo ? Number(resumo.totalPago).toFixed(2) : "0.00"}
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("totalValuePaid")}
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
                  R$ {resumo ? (Number(resumo.dividaTotal) < 0 ? 0 : Number(resumo.dividaTotal)).toFixed(2) : "0.00"}
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("pendingDebtToReceive")}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">{t("Total Orders")}</CardTitle>
                <Package className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-purple-600">
                  R$ {resumo ? Number(resumo.totalPedidoValor).toFixed(2) : "0.00"}
                </div>
                <p className="text-xs text-muted-foreground">
                  {t("Total Orders Sum")}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Filtros de Status e Ações */}
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-4">
              {/* Filtros de Status */}
              <div className="bg-gray-100 rounded-lg p-1 flex">
                <button
                  onClick={() => {
                    console.log('CLICOU EM TODOS - mudando activeFilter para "todos"');
                    setActiveFilter("todos");
                  }}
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
                  onClick={() => {
                    console.log('CLICOU EM PAGO - mudando activeFilter para "pago"');
                    setActiveFilter("pago");
                  }}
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
              
              {/* Filtros de Data */}
              <div className="flex items-center gap-2">
                <Select value={dateFilter} onValueChange={(value) => {
                  setDateFilter(value);
                  if (value !== 'specific') {
                    setSelectedDate("");
                  }
                }}>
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
                  />
                )}
              </div>
              
              {/* Botões de Ação Compactos */}
              {selectedClient && (
                <div className="flex items-center gap-2">
                  <Dialog open={isPaymentDialogOpen} onOpenChange={setIsPaymentDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="default" size="sm" className="h-9">
                        <DollarSign className="h-4 w-4 mr-1" />
                        {t("informPayment")}
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-lg">
                      <DialogHeader>
                        <DialogTitle>{t("informPayment")}</DialogTitle>
                      </DialogHeader>
                      <form className="space-y-4" onSubmit={handleSubmitPayment}>
                        {/* Seção de pedidos */}
                        {(
                          <>
                            <div>
                              <Label>{t("filterOrders")}</Label>
                              <UiSelect value={pedidoFilter} onValueChange={setPedidoFilter}>
                                <UiSelectTrigger className="w-full">
                                  <UiSelectValue />
                                </UiSelectTrigger>
                                <UiSelectContent>
                                  <UiSelectItem value="open">{t("openOrders")}</UiSelectItem>
                                  <UiSelectItem value="paid">{t("paidOrders")}</UiSelectItem>
                                  <UiSelectItem value="all">{t("allOrders")}</UiSelectItem>
                                </UiSelectContent>
                              </UiSelect>
                            </div>
                            
                            {/* Campo de busca de pedido */}
                            <div>
                              <Label>{t("searchOrderOrProforma")}</Label>
                              <Input
                                type="text"
                                value={pedidoSearch}
                                onChange={e => setPedidoSearch(e.target.value)}
                                placeholder={t("enterOrderOrProformaNumber")}
                                className="mb-2"
                              />
                            </div>
                            
                            {/* Lista de pedidos com barra de rolagem vertical */}
                            <div className="max-h-60 overflow-y-auto border rounded p-2 bg-muted">
                              {/* Checkbox "Selecionar Todos" - desabilitado quando pagamento parcial está ativo */}
                              {pedidosFiltrados.length > 0 && (
                                <div className="flex items-center gap-2 mb-2 pb-2 border-b border-gray-200">
                                  <Checkbox
                                    checked={selectAllClicked && selectedPedidos.length === pedidosFiltrados.filter(p => Number(p.remainingAmount) > 0).length && pedidosFiltrados.filter(p => Number(p.remainingAmount) > 0).length > 0}
                                    onCheckedChange={checked => {
                                      setSelectAllClicked(true);
                                      if (checked === true) {
                                        // Selecionar apenas pedidos com valor restante > 0
                                        const openOrders = pedidosFiltrados
                                          .filter(pedido => Number(pedido.remainingAmount) > 0)
                                          .map(pedido => pedido.orderNumber);
                                        setSelectedPedidos(openOrders);
                                      } else {
                                        // Desselecionar todos
                                        setSelectedPedidos([]);
                                      }
                                    }}
                                    disabled={paymentForm.isPartialPayment}
                                  />
                                  <span className={`text-sm font-semibold ${paymentForm.isPartialPayment ? 'text-gray-400' : 'text-blue-600'}`}>
                                    {t("selectAllOpenOrders")} ({pedidosFiltrados.filter(p => Number(p.remainingAmount) > 0).length} {t("orders")})
                                    {paymentForm.isPartialPayment && ` - ${t("disabledForPartialPayment")}`}
                                  </span>
                                </div>
                              )}
                              
                              {/* Lista de pedidos */}
                              {pedidosFiltrados.length > 0 ? (
                                pedidosFiltrados.map((pedido) => (
                                  <div key={pedido.orderNumber} className="flex items-center gap-2 mb-2">
                                    <Checkbox
                                      checked={selectedPedidos.includes(pedido.orderNumber)}
                                      onCheckedChange={(checked) => {
                                        // Resetar o estado de "Selecionar Todos" quando usuário seleciona individualmente
                                        setSelectAllClicked(false);
                                        if (checked === true) {
                                          setSelectedPedidos([...selectedPedidos, pedido.orderNumber]);
                                        } else {
                                          setSelectedPedidos(selectedPedidos.filter(id => id !== pedido.orderNumber));
                                        }
                                      }}
                                      disabled={Number(pedido.remainingAmount) <= 0}
                                    />
                                    <div className="flex-1">
                                      <div className="text-sm font-medium">{pedido.orderNumber}</div>
                                      <div className="text-xs text-gray-500">
                                        {t("orderValue")}: R$ {Number(pedido.orderValue).toFixed(2)} | 
                                        {t("remaining")}: R$ {Number(pedido.remainingAmount).toFixed(2)}
                                      </div>
                                    </div>
                                  </div>
                                ))
                              ) : (
                                <div className="text-center text-gray-500 py-4">
                                  {pedidoSearch ? t("noOrdersFound") : t("noOrdersAvailable")}
                                </div>
                              )}
                            </div>
                          </>
                        )}
                        
                        {/* Opção para pagamento parcial - só mostrar se for pagamento normal */}
                        {paymentForm.type !== 'usar_credito' && (
                          <>
                            <div className="flex items-center gap-2">
                              <Checkbox
                                checked={paymentForm.isPartialPayment}
                                onCheckedChange={(checked) => {
                                  setPaymentForm(prev => ({ ...prev, isPartialPayment: checked === true }));
                                  if (checked === true) {
                                    // Se ativou pagamento parcial, limpar seleção para forçar escolha específica
                                    setSelectedPedidos([]);
                                    setSelectAllClicked(false);
                                    setPaymentForm(prev => ({ ...prev, amount: "" }));
                                  } else {
                                    // Se desmarcou pagamento parcial, atualizar valor
                                    setPaymentForm(prev => ({ ...prev, amount: selectedOrdersTotal.toFixed(2) }));
                                  }
                                }}
                              />
                              <Label className="text-sm">{t("partialPayment")}</Label>
                            </div>
                            
                            {paymentForm.isPartialPayment && (
                              <div className="bg-blue-50 border border-blue-200 rounded p-3 text-sm text-blue-700">
                                <strong>💡 {t("partialPaymentActive")}:</strong> {t("selectSpecificOrdersForPartialPayment")}
                              </div>
                            )}
                          </>
                        )}
                        
                        {/* Mensagem informativa para usar crédito */}
                        {paymentForm.type === 'usar_credito' && resumo && (
                          <div className="bg-green-50 border border-green-200 rounded p-3 text-sm text-green-700">
                            <strong>💳 {t("usingClientCredit")}:</strong> {t("availableCredit")}: R$ {resumo.credito.toFixed(2)}. 
                            {t("creditWillBeDeducted")}
                          </div>
                        )}
                        
                        <div>
                          <Label>{t("paymentAmount")}</Label>
                          <Input
                            type="number"
                            value={paymentForm.amount}
                            onChange={e => setPaymentForm(prev => ({ ...prev, amount: e.target.value }))}
                            placeholder="0.00"
                            step="0.01"
                            min="0"
                          />
                          {selectedOrdersTotal > 0 && Number(paymentForm.amount) > selectedOrdersTotal && (
                            <div className="mt-2 p-2 bg-green-50 border border-green-200 rounded text-sm text-green-700">
                              💡 <strong>{t("creditWillBeGenerated")}:</strong> {t("excessAmountWillBeAddedAsCredit", { amount: (Number(paymentForm.amount) - selectedOrdersTotal).toFixed(2) })}
                            </div>
                          )}
                        </div>
                        
                        <div>
                          <Label>{t("operationType")}</Label>
                          <UiSelect value={paymentForm.type} onValueChange={value => setPaymentForm(prev => ({ ...prev, type: value }))}>
                            <UiSelectTrigger>
                              <UiSelectValue />
                            </UiSelectTrigger>
                            <UiSelectContent>
                              <UiSelectItem value="PI">{t("paymentTypePI")}</UiSelectItem>
                              <UiSelectItem value="transferencia">{t("paymentTypeBankTransfer")}</UiSelectItem>
                              <UiSelectItem value="repasse">{t("paymentTypeTransfer")}</UiSelectItem>
                              <UiSelectItem value="servico">{t("paymentTypeService")}</UiSelectItem>
                              <UiSelectItem value="usar_credito">{t("paymentTypeUseCredit")}</UiSelectItem>
                            </UiSelectContent>
                          </UiSelect>
                        </div>
                        
                        <div>
                          <Label>{t("paymentDate")}</Label>
                          <Input
                            type="date"
                            value={paymentForm.date}
                            onChange={e => setPaymentForm(prev => ({ ...prev, date: e.target.value }))}
                          />
                        </div>
                        
                        <div>
                          <Label>{t("notes")}</Label>
                          <Textarea
                            value={paymentForm.notes}
                            onChange={e => setPaymentForm(prev => ({ ...prev, notes: e.target.value }))}
                            placeholder={t("paymentNotes")}
                            rows={3}
                          />
                        </div>
                        
                        <div className="flex gap-2 pt-4">
                          <Button
                            type="submit"
                            disabled={isSubmitting || (paymentForm.type !== 'usar_credito' && selectedPedidos.length === 0)}
                            className="flex-1"
                          >
                            {isSubmitting ? t("processing") : 
                             paymentForm.type === 'usar_credito' ? t("useCredit") : 
                             t("registerPayment")}
                          </Button>
                          <Button 
                            type="button" 
                            variant="outline" 
                            onClick={() => setIsPaymentDialogOpen(false)}
                          >
                            {t("cancel")}
                          </Button>
                        </div>
                      </form>
                    </DialogContent>
                  </Dialog>
                  
                  <Dialog open={isCreditDialogOpen} onOpenChange={setIsCreditDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="outline" size="sm" className="h-9 bg-green-600 hover:bg-green-700 text-white border-green-600">
                        <CheckCircle className="h-4 w-4 mr-1" />
                        {t("addCredit")}
                      </Button>
                    </DialogTrigger>
                    <DialogContent className="max-w-md">
                      <DialogHeader>
                        <DialogTitle>{t("addExtraCredit")}</DialogTitle>
                      </DialogHeader>
                      <form className="space-y-4" onSubmit={handleSubmitCredit}>
                        <div>
                          <Label>{t("creditAmount")}</Label>
                          <Input
                            type="number"
                            value={creditForm.amount}
                            onChange={e => setCreditForm(prev => ({ ...prev, amount: e.target.value }))}
                            placeholder="0.00"
                            step="0.01"
                            min="0"
                            required
                          />
                        </div>
                        
                        <div>
                          <Label>{t("creditDate")}</Label>
                          <Input
                            type="date"
                            value={creditForm.date}
                            onChange={e => setCreditForm(prev => ({ ...prev, date: e.target.value }))}
                            required
                          />
                        </div>
                        
                        <div>
                          <Label>{t("notes")}</Label>
                          <Textarea
                            value={creditForm.notes}
                            onChange={e => setCreditForm(prev => ({ ...prev, notes: e.target.value }))}
                            placeholder={t("creditAdditionReason")}
                            rows={3}
                          />
                        </div>
                        
                        <div className="flex gap-2 pt-4">
                          <Button
                            type="submit"
                            disabled={isSubmitting}
                            className="flex-1"
                          >
                            {isSubmitting ? t("processing") : t("addCredit")}
                          </Button>
                          <Button 
                            type="button" 
                            variant="outline" 
                            onClick={() => setIsCreditDialogOpen(false)}
                          >
                            {t("cancel")}
                          </Button>
                        </div>
                      </form>
                    </DialogContent>
                  </Dialog>
                </div>
              )}
            </div>
            
            <div className="text-sm text-gray-600">
              {t("ordersCountWithPagination", { current: currentPedidos.length, total: pedidosFiltrados.length, page: currentPage, totalPages: totalPages })}
              {pedidosFiltrados.length === 0 && activeFilter !== "todos" && (
                <span className="text-red-500 ml-2">({t("noOrdersFoundForFilter")})</span>
              )}
            </div>
          </div>
          
          {/* Tabela de pedidos do cliente */}
          <Card>
            <CardHeader>
              <CardTitle>{t("clientOrders")}</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("Order Number")}</TableHead>
                    <TableHead>{t("Order Value")}</TableHead>
                    <TableHead>{t("Paid Value")}</TableHead>
                    <TableHead>{t("Remaining Value")}</TableHead>
                    <TableHead>{t("Payment Status")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {currentPedidos.map((pedido, idx) => (
                    <TableRow key={pedido.id || pedido.orderNumber || idx}>
                      <TableCell>
                        <div className="space-y-1">
                          <Link 
                            href={`/admin/payments/order/${pedido.orderNumber}`} 
                            className="font-medium text-primary hover:underline block"
                            onClick={() => {
                              console.log('=== LOG CLIQUE PEDIDO CLIENT DASHBOARD ===')
                              console.log('Data/Hora:', new Date().toLocaleString('pt-BR'))
                              console.log('Cliente:', selectedClient)
                              console.log('Número do Pedido:', pedido.orderNumber)
                              console.log('URL de destino:', `/admin/payments/order/${pedido.orderNumber}`)
                              console.log('=============================================')
                            }}
                          >
                            {pedido.orderNumber}
                          </Link>
                          {pedido.proforma_numero && (
                            <Tooltip>
                              <TooltipTrigger asChild>
                                <div className="text-sm font-medium text-green-600 cursor-pointer">
                                  {pedido.proforma_numero}
                                </div>
                              </TooltipTrigger>
                              <TooltipContent>
                                <p>Proforma Value: R$ {Number(pedido.piValue).toFixed(2)}</p>
                              </TooltipContent>
                            </Tooltip>
                          )}
                          {!pedido.proforma_numero && (
                            <div className="text-sm font-medium text-gray-400">
                              -
                            </div>
                          )}
                        </div>
                      </TableCell>
                      <TableCell>R$ {Number(pedido.orderValue).toFixed(2)}</TableCell>
                      <TableCell>R$ {Number(pedido.paidAmount).toFixed(2)}</TableCell>
                      <TableCell>
                        <span className={Number(pedido.remainingAmount) < 0 ? 'text-green-600 font-medium' : 'text-red-600 font-medium'}>
                          R$ {Number(pedido.remainingAmount).toFixed(2)}
                        </span>
                      </TableCell>
                      <TableCell>
                        {Number(pedido.remainingAmount) > 0 ? (
                          <span className="bg-red-100 text-red-700 px-2 py-1 rounded text-xs font-semibold">{t("open")}</span>
                        ) : (
                          <span className="bg-green-100 text-green-700 px-2 py-1 rounded text-xs font-semibold">{t("paid")}</span>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
          
          {/* Paginação */}
          {totalPages > 1 && (
            <div className="mt-4 flex items-center justify-between">
              <div className="text-sm text-muted-foreground">
                {t("showingXtoYofZOrders", { start: startIndex + 1, end: Math.min(endIndex, totalItems), total: totalItems })}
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
                  
                  {getPageNumbers().map((page, index) => (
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
          )}
          

        </>
      ) : (
        <div className="text-muted-foreground">{t("selectClientToViewHistory")}</div>
      )}
    </div>
  );
} 