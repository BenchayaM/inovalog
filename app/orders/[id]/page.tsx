"use client"

import { useState, useEffect, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import {
  Clock,
  CheckCircle,
  AlertCircle,
  ArrowLeft,
  Download,
  History,
  Package,
  Truck,
  X,
  FileCheck,
  ExternalLink,
  MessageCircle,
  Bell,
  FileText,
  Lock,
} from "lucide-react"

import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useTranslation } from "@/lib/TranslationProvider"
import { PedidoStatusBadge } from "@/components/PedidoStatusBadge"
import useSWR from "swr"
import Image from "next/image"
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import html2pdf from "html2pdf.js";
import OrderChat from "@/components/OrderChat";
import Script from "next/script";
import ProformaPreviewModel1 from "@/app/admin/documents/proforma-preview-model1";

// Função para buscar dúvidas de um item
function useItemQuestions(orderId, itemId) {
  return useSWR(orderId && itemId ? `/api/orders/${orderId}/items/${itemId}/questions` : null, async (url) => {
    const res = await fetch(url);
    const data = await res.json();
    return data.data || [];
  });
}

// Função para buscar todas as dúvidas de um pedido
function useOrderQuestions(orderId) {
  return useSWR(orderId ? `/api/orders/${orderId}/questions` : null, async (url) => {
    const res = await fetch(url);
    const data = await res.json();
    return data.data || [];
  });
}

export default function OrderDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const orderId = params.id
  const [order, setOrder] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activeTab, setActiveTab] = useState("details")
  const [cancelDialogOpen, setCancelDialogOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState<string>("")
  
  // Estado para dúvidas
  const [questionPopup, setQuestionPopup] = useState({ open: false, itemId: null, questionId: null });
  const [answerInput, setAnswerInput] = useState("");
  const [questionInput, setQuestionInput] = useState("");
  const [sendingAnswer, setSendingAnswer] = useState(false);
  const [sendingQuestion, setSendingQuestion] = useState(false);
  const [pendingQuestions, setPendingQuestions] = useState(new Set());
  
  // Estado para proforma popup
  const [proformaPopup, setProformaPopup] = useState<{ open: boolean, data: any, number: string | null }>({ open: false, data: null, number: null });
  
  const { t } = useTranslation();
  const pedidoRef = useRef<HTMLDivElement>(null);

  // Buscar todas as dúvidas do pedido
  const { data: allQuestions, mutate: mutateQuestions } = useOrderQuestions(orderId);
  
  // Buscar dúvidas do item específico (quando popup estiver aberto)
  const { data: questionHistory } = useItemQuestions(orderId, questionPopup.itemId);
  
  // Função para buscar dados da proforma
  const fetchProformaData = async (proformaNumber: string) => {
    try {
      const response = await fetch(`/api/proforma/${proformaNumber}/snapshot`);
      if (!response.ok) {
        throw new Error('Proforma não encontrada');
      }
      const result = await response.json();
      if (!result.success) {
        throw new Error(result.error || 'Erro ao buscar proforma');
      }
      return result.data;
    } catch (error) {
      console.error('Erro ao buscar proforma:', error);
      throw error;
    }
  };

  // Atualizar estado de dúvidas pendentes
  useEffect(() => {
    if (allQuestions) {
      const pending = new Set();
      allQuestions.forEach(q => {
        if (q.status === 'pendente') {
          pending.add(q.item_id);
        }
      });
      setPendingQuestions(pending);
    }
  }, [allQuestions]);

  useEffect(() => {
    async function fetchOrder() {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`/api/orders/${orderId}`)
        if (!res.ok) throw new Error("Pedido não encontrado")
        const data = await res.json()
        setOrder(data.data)
      } catch (err: any) {
        setError(err.message || "Erro ao buscar pedido")
        setOrder(null)
      } finally {
        setLoading(false)
      }
    }
    if (orderId) fetchOrder()
  }, [orderId])

  if (loading) return <div className="p-8 text-center">Carregando...</div>
  if (error) return <div className="p-8 text-center text-red-600">{error}</div>
  if (!order) return <div className="p-8 text-center">Pedido não encontrado</div>

  console.log('Status do pedido recebido no cliente:', order.status_pedido);

  // Calcular total
  const subtotalProdutos = order.items?.reduce((total: number, item: any) => total + Number(item.totalPrice || item.total || 0), 0) || 0;
  const totalServicos = (order.services ?? []).reduce((total: number, service: any) => total + (Number(service.value) * Number(service.quantity)), 0);
  const outrosCustos = order.taxes || order.impostos || 0;
  const totalPedido = subtotalProdutos + totalServicos + outrosCustos;

  // Função para renderizar o badge de status
  const renderStatusBadge = (order: any) => {
    if (order.is_frozen) {
      return (
        <div className="flex items-center gap-2 px-3 h-9 rounded-md font-medium text-sm bg-gray-400 text-white min-w-[220px]">
          <Lock className="h-4 w-4" />
          Congelado pelo Cliente
        </div>
      );
    }
    switch (order.status_pedido) {
      case "aguardando_analise":
        return (
          <div className="flex items-center gap-2 px-3 h-9 rounded-md font-medium text-sm bg-blue-600 text-white min-w-[220px]">
            <Clock className="h-4 w-4" />
            Aguardando Análise
          </div>
        );
      case "aguardando_proforma":
        return (
          <div className="flex items-center gap-2 px-3 h-9 rounded-md font-medium text-sm bg-orange-500 text-white min-w-[220px]">
            <FileText className="h-4 w-4" />
            Gerar Proforma
          </div>
        );
      case "confirmado":
        return (
          <div className="flex items-center gap-2 px-3 h-9 rounded-md font-medium text-sm bg-green-600 text-white min-w-[220px]">
            <CheckCircle className="h-4 w-4" />
            Confirmado
          </div>
        );
      // Adicione outros status conforme necessário
      default:
        return null;
    }
  }

  // Função para renderizar o badge de status de pagamento
  const renderPaymentStatusBadge = (status: string) => {
    const statusConfig = {
      pending: { variant: "secondary", label: "Pendente" },
      paid: { variant: "success", label: "Pago" },
      partial: { variant: "warning", label: "Parcial" },
      refunded: { variant: "destructive", label: "Reembolsado" },
    }

    const config = statusConfig[status] || { variant: "outline", label: status }

    return <Badge variant={config.variant as any}>{config.label}</Badge>
  }

  // Verificar se o pedido pode ser cancelado
  const canCancel = ["pending", "approved"].includes(order.status)

  // Cancelar pedido
  const handleCancelOrder = () => {
    setCancelDialogOpen(false)
    // Aqui você implementaria a lógica para cancelar o pedido
    alert("Pedido cancelado com sucesso!")
    // Atualizar o status
    // Redirecionar ou atualizar a página
  }

  // Atualizar status do pedido
  const handleStatusChange = async (newStatus: string) => {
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
        setOrder(prev => ({ ...prev, status_pedido: newStatus }));
        alert(t('statusUpdatedSuccessfully'));
      } else {
        const error = await response.json();
        alert(t('errorUpdatingStatus', { error: error.message }));
      }
    } catch (error) {
      alert(t('errorUpdatingStatusGeneric'));
    }
  }



  // Funções para dúvidas
  const openQuestionPopup = (itemId, questionId = null) => {
    setQuestionPopup({ open: true, itemId, questionId });
    setAnswerInput("");
  };

  const closeQuestionPopup = () => {
    setQuestionPopup({ open: false, itemId: null, questionId: null });
    setAnswerInput("");
  };

  // Cliente envia pergunta
  const handleSendQuestion = async () => {
    if (!questionInput.trim() || !questionPopup.itemId) return;
    
    setSendingQuestion(true);
    try {
      await fetch(`/api/orders/${orderId}/items/${questionPopup.itemId}/questions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          question: questionInput,
          sender_type: 'cliente'
        }),
      });
      setSendingQuestion(false);
      setQuestionInput("");
      mutateQuestions && mutateQuestions();
    } catch (error) {
      setSendingQuestion(false);
      alert("Erro ao enviar pergunta");
    }
  };

  // Cliente responde dúvida
  const handleSendAnswer = async () => {
    if (!answerInput.trim() || !questionPopup.itemId) return;
    
    // Encontrar a dúvida pendente do admin
    const pendingQuestion = questionHistory?.find(q => q.status === 'pendente' && q.sender_type === 'admin');
    if (!pendingQuestion) return;
    
    setSendingAnswer(true);
    try {
      await fetch(`/api/orders/${orderId}/items/${questionPopup.itemId}/questions`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ 
          question_id: pendingQuestion.id, 
          answer: answerInput 
        }),
      });
      setSendingAnswer(false);
      setAnswerInput("");
      mutateQuestions && mutateQuestions();
    } catch (error) {
      setSendingAnswer(false);
      alert("Erro ao enviar resposta");
    }
  };

  const hasPendingQuestion = (itemId) => {
    return pendingQuestions.has(itemId);
  };

  const getPendingQuestionsCount = () => {
    return pendingQuestions.size;
  };
  
  // Função para abrir popup da proforma
  const handleOpenProformaPopup = async (proformaNumber: string) => {
    try {
      const proformaData = await fetchProformaData(proformaNumber);
      setProformaPopup({ open: true, data: proformaData, number: proformaNumber });
    } catch (error) {
      alert('Erro ao carregar proforma: ' + (error instanceof Error ? error.message : 'Erro desconhecido'));
    }
  };

  // Função para verificar se documento está disponível
  const isDocumentAvailable = (type: string) => {
    const document = order.documents?.find((d: any) => d.type === type);
    return document && document.url ? document.url : false;
  };

  // Função para obter classes condicionais do card
  const getCardClasses = (isAvailable: boolean) => {
    return `border rounded-lg p-4 flex flex-col ${isAvailable ? 'bg-green-200 border-green-400' : ''}`;
  };

  // Remover a função handleExportPDF

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <div ref={pedidoRef}>
        {/* Alerta de dúvidas pendentes */}
        {/* Remover o alerta de dúvidas pendentes: */}
        {/* {getPendingQuestionsCount() > 0 && (
          <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 flex items-center gap-3">
            <Bell className="h-5 w-5 text-orange-600" />
            <div className="flex-1">
              <p className="text-orange-800 font-medium">
                Você tem {getPendingQuestionsCount()} dúvida{getPendingQuestionsCount() > 1 ? 's' : ''} pendente{getPendingQuestionsCount() > 1 ? 's' : ''} sobre este pedido
              </p>
              <p className="text-orange-700 text-sm">
                Clique no ícone de balão de fala ao lado dos produtos para responder
              </p>
            </div>
          </div>
        )} */}

        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="icon" onClick={() => router.push("/orders")}>
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <h1 className="text-2xl md:text-3xl font-bold">{t('order')}: {order.number}</h1>
              <div className="flex items-center gap-2 text-muted-foreground">
                <p>{order.date ? new Date(order.date).toLocaleDateString('pt-BR') : '-'}</p>
                <span>•</span>
                <div className="flex items-center gap-2">
                  <span>{t('status')}:</span>
                  <Select value={order.status_pedido || ""} onValueChange={handleStatusChange}>
                    <SelectTrigger className="w-48">
                      <SelectValue placeholder={t('selectStatus')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="congelado">{t('frozen')}</SelectItem>
                      <SelectItem value="aguardando_analise">{t('awaitingAnalysis')}</SelectItem>
                      <SelectItem value="aguardando_proforma">{t('awaitingProforma')}</SelectItem>
                      <SelectItem value="proforma_disponivel">{t('proformaAvailable')}</SelectItem>
                      <SelectItem value="Producao">{t('production')}</SelectItem>
                      <SelectItem value="carregamento">{t('loadingStatus')}</SelectItem>
                      <SelectItem value="transporte">{t('transport')}</SelectItem>
                      <SelectItem value="finalizado">{t('orderFinished')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </div>
          </div>

          

          <div className="flex flex-wrap gap-2">
            {canCancel && (
              <AlertDialog open={cancelDialogOpen} onOpenChange={setCancelDialogOpen}>
                <AlertDialogTrigger asChild>
                  <Button variant="outline" className="gap-2">
                    <X className="h-4 w-4" />
                    {t('cancelOrder')}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent>
                  <AlertDialogHeader>
                    <AlertDialogTitle>{t('cancelOrderConfirm')}</AlertDialogTitle>
                    <AlertDialogDescription>
                      {t('cancelOrderConfirmDescription')}
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>{t('back')}</AlertDialogCancel>
                    <AlertDialogAction onClick={handleCancelOrder}>{t('cancelOrder')}</AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            )}

            {/* Remover o botão Exportar PDF do JSX */}
          </div>
        </div>

        {/* Etapas do pedido com badges */}
        <Card>
          <CardContent className="p-6">
            <div className="space-y-4">
              <div className="grid grid-cols-8 gap-2">
                {/* Pedido */}
                <div className="flex flex-col items-center text-center">
                  <Badge variant="default" className={`mb-2 ${order.status_pedido ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-300'}`}>
                    <CheckCircle className="h-3 w-3 mr-1" />
                  </Badge>
                  <span className="text-xs font-medium">{t('order')}</span>
                  <span className="text-xs text-muted-foreground">
                    {order.date ? new Date(order.date).toLocaleDateString('pt-BR') : '-'}
                  </span>
                </div>
                
                               {/* Aguardando Análise */}
               <div className="flex flex-col items-center text-center">
                 <Badge variant="default" className={`mb-2 ${['aguardando_analise', 'aguardando_proforma', 'proforma_disponivel', 'Producao', 'carregamento', 'transporte', 'finalizado'].includes(order.status_pedido) ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-300'}`}>
                   <CheckCircle className="h-3 w-3 mr-1" />
                 </Badge>
                 <span className="text-xs font-medium">{t('awaitingAnalysis')}</span>
                                   <span className="text-xs text-muted-foreground">
                    {(() => {
                      // Só mostrar data se a etapa foi realmente ativada
                      const isStepActive = ['aguardando_analise', 'aguardando_proforma', 'proforma_disponivel', 'Producao', 'carregamento', 'transporte', 'finalizado'].includes(order.status_pedido);
                      
                      if (!isStepActive) return "-";
                      
                      // Tentar diferentes fontes de data
                      const historyDate = (order.history || []).find((h) => h.status === "aguardando_analise")?.date;
                      const statusDate = order.status_analise_date;
                      const proformaDate = order.proforma?.data_emissao;
                      const createdDate = order.created_at;
                      const dataPedido = order.date;
                      
                      if (historyDate) return new Date(historyDate).toLocaleDateString('pt-BR');
                      if (statusDate) return new Date(statusDate).toLocaleDateString('pt-BR');
                      if (proformaDate && proformaDate !== '0000-00-00') return new Date(proformaDate).toLocaleDateString('pt-BR');
                      if (createdDate) return new Date(createdDate).toLocaleDateString('pt-BR');
                      if (dataPedido) return new Date(dataPedido).toLocaleDateString('pt-BR');
                      return "-";
                    })()}
                  </span>
               </div>
               
               {/* Aguardando Proforma */}
               <div className="flex flex-col items-center text-center">
                 <Badge variant="default" className={`mb-2 ${['aguardando_proforma', 'proforma_disponivel', 'Producao', 'carregamento', 'transporte', 'finalizado'].includes(order.status_pedido) ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-300'}`}>
                   <CheckCircle className="h-3 w-3 mr-1" />
                 </Badge>
                 <span className="text-xs font-medium">{t('awaitingProforma')}</span>
                                   <span className="text-xs text-muted-foreground">
                    {(() => {
                      // Só mostrar data se a etapa foi realmente ativada
                      const isStepActive = ['aguardando_proforma', 'proforma_disponivel', 'Producao', 'carregamento', 'transporte', 'finalizado'].includes(order.status_pedido);
                      
                      if (!isStepActive) return "-";
                      
                      const historyDate = (order.history || []).find((h) => h.status === "aguardando_proforma")?.date;
                      const proformaDate = order.proforma?.data_emissao;
                      const createdDate = order.created_at;
                      const dataPedido = order.date;
                      
                      if (historyDate) return new Date(historyDate).toLocaleDateString('pt-BR');
                      if (proformaDate && proformaDate !== '0000-00-00') return new Date(proformaDate).toLocaleDateString('pt-BR');
                      if (createdDate) return new Date(createdDate).toLocaleDateString('pt-BR');
                      if (dataPedido) return new Date(dataPedido).toLocaleDateString('pt-BR');
                      return "-";
                    })()}
                  </span>
                </div>
                
                {/* Proforma Disponível */}
                <div className="flex flex-col items-center text-center">
                  <Badge variant="default" className={`mb-2 ${['proforma_disponivel', 'Producao', 'carregamento', 'transporte', 'finalizado'].includes(order.status_pedido) ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-300'}`}>
                    <CheckCircle className="h-3 w-3 mr-1" />
                  </Badge>
                  <span className="text-xs font-medium">{t('proformaGenerated')}</span>
                  <span className="text-xs text-muted-foreground">
                    {(() => {
                      // Só mostrar data se a etapa foi realmente ativada
                      const isStepActive = ['proforma_disponivel', 'Producao', 'carregamento', 'transporte', 'finalizado'].includes(order.status_pedido);
                      
                      if (!isStepActive) return "-";
                      
                      const historyDate = (order.history || []).find((h) => h.status === "proforma_disponivel")?.date;
                      const proformaDate = order.proforma?.data_emissao;
                      const createdDate = order.created_at;
                      const dataPedido = order.date;
                      
                      if (historyDate) return new Date(historyDate).toLocaleDateString('pt-BR');
                      if (proformaDate && proformaDate !== '0000-00-00') return new Date(proformaDate).toLocaleDateString('pt-BR');
                      if (createdDate) return new Date(createdDate).toLocaleDateString('pt-BR');
                      if (dataPedido) return new Date(dataPedido).toLocaleDateString('pt-BR');
                      return "-";
                    })()}
                  </span>
                </div>
                
                {/* Produção */}
                <div className="flex flex-col items-center text-center">
                  <Badge variant="default" className={`mb-2 ${['Producao', 'carregamento', 'transporte', 'finalizado'].includes(order.status_pedido) ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-300'}`}>
                    <CheckCircle className="h-3 w-3 mr-1" />
                  </Badge>
                  <span className="text-xs font-medium">{t('production')}</span>
                  <span className="text-xs text-muted-foreground">
                    {(() => {
                      // Só mostrar data se a etapa foi realmente ativada
                      const isStepActive = ['Producao', 'carregamento', 'transporte', 'finalizado'].includes(order.status_pedido);
                      
                      if (!isStepActive) return "-";
                      
                      const historyDate = (order.history || []).find((h) => h.status === "Producao")?.date;
                      const statusDate = order.status_producao_date;
                      const createdDate = order.created_at;
                      const dataPedido = order.date;
                      
                      if (historyDate) return new Date(historyDate).toLocaleDateString('pt-BR');
                      if (statusDate) return new Date(statusDate).toLocaleDateString('pt-BR');
                      if (createdDate) return new Date(createdDate).toLocaleDateString('pt-BR');
                      if (dataPedido) return new Date(dataPedido).toLocaleDateString('pt-BR');
                      return "-";
                    })()}
                  </span>
                </div>
                
                {/* Carregamento */}
                <div className="flex flex-col items-center text-center">
                  <Badge variant="default" className={`mb-2 ${['carregamento', 'transporte', 'finalizado'].includes(order.status_pedido) ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-300'}`}>
                    <CheckCircle className="h-3 w-3 mr-1" />
                  </Badge>
                  <span className="text-xs font-medium">{t('loadingStatus')}</span>
                  <span className="text-xs text-muted-foreground">
                    {(() => {
                      // Só mostrar data se a etapa foi realmente ativada
                      const isStepActive = ['carregamento', 'transporte', 'finalizado'].includes(order.status_pedido);
                      
                      if (!isStepActive) return "-";
                      
                      const historyDate = (order.history || []).find((h) => h.status === "carregamento")?.date;
                      const statusDate = order.status_carregamento_date;
                      const createdDate = order.created_at;
                      const dataPedido = order.date;
                      
                      if (historyDate) return new Date(historyDate).toLocaleDateString('pt-BR');
                      if (statusDate) return new Date(statusDate).toLocaleDateString('pt-BR');
                      if (createdDate) return new Date(createdDate).toLocaleDateString('pt-BR');
                      if (dataPedido) return new Date(dataPedido).toLocaleDateString('pt-BR');
                      return "-";
                    })()}
                  </span>
                </div>
                
                {/* Transporte */}
                <div className="flex flex-col items-center text-center">
                  <Badge variant="default" className={`mb-2 ${['transporte', 'finalizado'].includes(order.status_pedido) ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-300'}`}>
                    <CheckCircle className="h-3 w-3 mr-1" />
                  </Badge>
                  <span className="text-xs font-medium">{t('transport')}</span>
                  <span className="text-xs text-muted-foreground">
                    {(() => {
                      // Só mostrar data se a etapa foi realmente ativada
                      const isStepActive = ['transporte', 'finalizado'].includes(order.status_pedido);
                      
                      if (!isStepActive) return "-";
                      
                      const historyDate = (order.history || []).find((h) => h.status === "transporte")?.date;
                      const statusDate = order.status_transporte_date;
                      const createdDate = order.created_at;
                      const dataPedido = order.date;
                      
                      if (historyDate) return new Date(historyDate).toLocaleDateString('pt-BR');
                      if (statusDate) return new Date(statusDate).toLocaleDateString('pt-BR');
                      if (createdDate) return new Date(createdDate).toLocaleDateString('pt-BR');
                      if (dataPedido) return new Date(dataPedido).toLocaleDateString('pt-BR');
                      return "-";
                    })()}
                  </span>
                </div>
                
                {/* Finalizado */}
                <div className="flex flex-col items-center text-center">
                  <Badge variant="default" className={`mb-2 ${order.status_pedido === 'finalizado' ? 'bg-green-500 hover:bg-green-600' : 'bg-gray-300'}`}>
                    <CheckCircle className="h-3 w-3 mr-1" />
                  </Badge>
                  <span className="text-xs font-medium">{t('orderFinished')}</span>
                  <span className="text-xs text-muted-foreground">
                    {(() => {
                      // Só mostrar data se a etapa foi realmente ativada
                      const isStepActive = order.status_pedido === 'finalizado';
                      
                      if (!isStepActive) return "-";
                      
                      const historyDate = (order.history || []).find((h) => h.status === "finalizado")?.date;
                      const statusDate = order.status_finalizado_date;
                      const createdDate = order.created_at;
                      const dataPedido = order.date;
                      
                      if (historyDate) return new Date(historyDate).toLocaleDateString('pt-BR');
                      if (statusDate) return new Date(statusDate).toLocaleDateString('pt-BR');
                      if (createdDate) return new Date(createdDate).toLocaleDateString('pt-BR');
                      if (dataPedido) return new Date(dataPedido).toLocaleDateString('pt-BR');
                      return "-";
                    })()}
                  </span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="details">{t('details')}</TabsTrigger>
            <TabsTrigger value="documents">{t('documents')}</TabsTrigger>
          </TabsList>

          <TabsContent value="details" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>{t('orderItems')}</CardTitle>
                </CardHeader>
                <CardContent>
                  {/* Wrapper para exportação PDF */}
                  <div id="order-items-table-pdf">
                    <div className="relative w-full overflow-auto">
                      <table className="w-full caption-bottom text-sm table-fixed">
                        <thead>
                          <tr>
                            <th className="border border-transparent px-0.5 py-0.5 w-8"></th>
                            <th className="border border-transparent px-0.5 py-0.5 text-left w-12">{t('code') || "Código"}</th>
                            <th className="border border-transparent px-0.5 py-0.5 text-left w-32">{t('product') || "Produto"}</th>
                            <th className="border border-transparent px-0.5 py-0.5 text-left w-10">{t('unit') || "Unidade"}</th>
                            <th className="border border-transparent px-0.5 py-0.5 text-right w-8">{t("quantity")}</th>
                            <th className="border border-transparent px-0.5 py-0.5 text-right w-16">{t("unitPrice")}</th>
                            <th className="border border-transparent px-0.5 py-0.5 text-right w-16">{t('total') || "Total"}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {(order.items ?? []).filter(Boolean).length === 0 ? (
                            <tr>
                              <td colSpan={7} className="text-center text-muted-foreground border border-transparent px-0.5 py-0.5">
                                {t('noItems')}
                              </td>
                            </tr>
                          ) : (
                            (order.items ?? []).filter(Boolean).map((item: any, idx: number) => (
                              <tr key={item.id || idx}>
                                <td className="border border-transparent px-0.5 py-0.5 w-8">
                                  {item.imageUrl ? (
                                    <Image
                                      src={item.imageUrl}
                                      alt={item.nome || item.name || 'Produto'}
                                      width={32}
                                      height={32}
                                      className="rounded object-cover bg-muted"
                                    />
                                  ) : (
                                    <div className="w-8 h-8 bg-muted rounded" />
                                  )}
                                </td>
                                <td className="border border-transparent px-0.5 py-0.5 text-left w-12">{item.codigo || item.code || '-'}</td>
                                <td className="border border-transparent px-0.5 py-0.5 text-left w-32">{item.nome || item.name || '-'}</td>
                                <td className="border border-transparent px-0.5 py-0.5 text-left w-10">{item.unidade || item.unit || '-'}</td>
                                <td className="border border-transparent px-0.5 py-0.5 text-right w-8">{item.quantidade || item.quantity || '-'}</td>
                                <td className="border border-transparent px-0.5 py-0.5 text-right w-16">
                                  {item.unitPrice !== undefined && item.unitPrice !== null
                                    ? `$ ${Number(item.unitPrice).toFixed(2)}`
                                    : '-'}
                                </td>
                                <td className="border border-transparent px-0.5 py-0.5 text-right w-16">
                                  {item.totalPrice !== undefined && item.totalPrice !== null
                                    ? `$ ${Number(item.totalPrice).toFixed(2)}`
                                    : '-'}
                                </td>
                              </tr>
                            ))
                          )}
                        </tbody>
                      </table>
                    </div>
                    {/* Serviços Extras */}
                    {(order.services ?? []).length > 0 && (
                      <div className="mt-6">
                        <CardTitle>{t("otherCosts")}</CardTitle>
                        <div className="relative w-full overflow-auto">
                          <table className="w-full caption-bottom text-sm table-fixed">
                            <thead>
                              <tr>
                                <th className="border border-transparent px-0.5 py-0.5 w-8"></th> {/* Imagem */}
                                <th className="border border-transparent px-0.5 py-0.5 text-left w-12"></th> {/* Código */}
                                <th className="border border-transparent px-0.5 py-0.5 text-left w-32">{t("description")}</th>
                                <th className="border border-transparent px-0.5 py-0.5 text-left w-10"></th> {/* Unidade (vazio) */}
                                <th className="border border-transparent px-0.5 py-0.5 text-right w-8">{t("quantity")}</th>
                                <th className="border border-transparent px-0.5 py-0.5 text-right w-16">{t("unitPrice")}</th>
                                <th className="border border-transparent px-0.5 py-0.5 text-right w-16">{t("total")}</th>
                              </tr>
                            </thead>
                            <tbody>
                              {(order.services ?? []).map((service: any, idx: number) => (
                                <tr key={service.id || idx}>
                                  <td className="border border-transparent px-0.5 py-0.5 w-8">&nbsp;</td>
                                  <td className="border border-transparent px-0.5 py-0.5 text-left w-12">&nbsp;</td>
                                  <td className="border border-transparent px-0.5 py-0.5 text-left w-32">{service.name}</td>
                                  <td className="border border-transparent px-0.5 py-0.5 text-left w-10">&nbsp;</td>
                                  <td className="border border-transparent px-0.5 py-0.5 text-right w-8">{service.quantity}</td>
                                  <td className="border border-transparent px-0.5 py-0.5 text-right w-16">$ {Number(service.value).toFixed(2)}</td>
                                  <td className="border border-transparent px-0.5 py-0.5 text-right w-16">$ {(Number(service.value) * Number(service.quantity)).toFixed(2)}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    )}
                    <CardFooter className="flex justify-between border-t p-4">
                      <div>
                        <p className="text-sm text-muted-foreground">
                          {(order.items ?? []).length} {(order.items ?? []).length === 1 ? t('oneItem') : t('items')}
                        </p>
                      </div>
                      <div className="grid grid-cols-8 mt-4">
                        <div className="col-span-6"></div>
                        <div className="col-span-2 space-y-1 min-w-[200px]">
                          <div>
                            <p className="text-sm text-muted-foreground text-right">{t("totalProducts")}: $ {subtotalProdutos.toFixed(2)}</p>
                          </div>
                          <div>
                            <p className="text-sm text-muted-foreground text-right">{t("otherCosts")}: $ {(totalServicos + outrosCustos).toFixed(2)}</p>
                          </div>
                          <div className="border-t pt-1 mt-1">
                            <p className="text-base font-bold text-right">{t("totalOrder")}: $ {totalPedido.toFixed(2)}</p>
                          </div>
                        </div>
                      </div>
                    </CardFooter>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-6">
                <Card>
                  <CardHeader>
                    <CardTitle>{t('information')}</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">{t('number')}</p>
                      <p>{order.number}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">{t('orderDate')}</p>
                      <p>{order.date ? new Date(order.date).toLocaleDateString('pt-BR') : '-'}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">{t('approvalDate')}</p>
                      <p>{order.approvalDate || "-"}</p>
                    </div>
                    <div>
                      <p className="text-sm font-medium text-muted-foreground">{t('status')}</p>
                      <div className="mt-1"><PedidoStatusBadge status={order.status_pedido} statusFinalizado={order.status_finalizado} /></div>
                      {order.status_analise && (
                        <div className="mt-2"><PedidoStatusBadge status={order.status_analise} /></div>
                      )}
                    </div>
                  </CardContent>
                </Card>

                <Card>
                  <CardHeader>
                    <CardTitle>{t("orderChat")}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    {/* Chat do Pedido - igual ao admin, mas para o cliente */}
                    <OrderChat orderId={order.id} userType="client" />
                  </CardContent>
                </Card>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="documents">
            <Card>
              <CardHeader>
                <CardTitle>Documentos do Pedido</CardTitle>
              </CardHeader>
              <CardContent>
                {/* Tabela oculta para exportação PDF - só renderiza se dados carregados e houver itens */}
                {!loading && order && order.items && order.items.length > 0 && (
                  <div style={{ position: 'absolute', left: '-9999px', visibility: 'hidden' }}>
                    <div id="order-items-table-pdf">
                      {/* Copiar aqui o mesmo conteúdo da tabela de itens e serviços extras da aba Detalhes */}
                      <div className="relative w-full overflow-auto">
                        <table className="w-full caption-bottom text-sm table-fixed">
                          <thead>
                            <tr>
                              <th></th>
                              <th>Código</th>
                              <th>Produto</th>
                              <th>Quantidade</th>
                              <th>Unidade</th>
                              <th>unitPrice</th>
                              <th>Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {(order.items ?? []).filter(Boolean).length === 0 ? (
                              <tr>
                                <td colSpan={7} className="text-center text-muted-foreground">
                                  {t('noItems')}
                                </td>
                              </tr>
                            ) : (
                              (order.items ?? []).filter(Boolean).map((item: any, idx: number) => (
                                <tr key={item.id || idx}>
                                  <td>
                                    {item.imageUrl ? (
                                      <img src={item.imageUrl} alt={item.nome || item.name || 'Produto'} width={48} height={48} style={{ borderRadius: 4, background: '#f3f4f6' }} />
                                    ) : (
                                      <div style={{ width: 48, height: 48, background: '#f3f4f6', borderRadius: 4 }} />
                                    )}
                                  </td>
                                  <td>{item.codigo || item.code || '-'}</td>
                                  <td>{item.nome || item.name || '-'}</td>
                                  <td>{item.quantidade || item.quantity || '-'}</td>
                                  <td>{item.unidade || item.unit || '-'}</td>
                                  <td>{item.unitPrice !== undefined && item.unitPrice !== null ? `$ ${Number(item.unitPrice).toFixed(2)}` : '-'}</td>
                                  <td>{item.totalPrice !== undefined && item.totalPrice !== null ? `$ ${Number(item.totalPrice).toFixed(2)}` : '-'}</td>
                                </tr>
                              ))
                            )}
                          </tbody>
                        </table>
                      </div>
                      {/* Serviços Extras */}
                      {(order.services ?? []).length > 0 && (
                        <div className="mt-6">
                          <h3 className="font-semibold text-base mb-2">Serviços Extras</h3>
                          <div className="relative w-full overflow-auto">
                            <table className="w-full caption-bottom text-sm border rounded">
                              <thead>
                                <tr>
                                  <th className="text-left px-2 py-1">Serviço</th>
                                  <th className="text-right px-2 py-1">Valor</th>
                                  <th className="text-center px-2 py-1">Quantidade</th>
                                  <th className="text-right px-2 py-1">Total</th>
                                </tr>
                              </thead>
                              <tbody>
                                {(order.services ?? []).map((service: any, idx: number) => (
                                  <tr key={service.id || idx}>
                                    <td className="px-2 py-1">{service.name}</td>
                                    <td className="px-2 py-1 text-right">$ {Number(service.value).toFixed(2)}</td>
                                    <td className="px-2 py-1 text-center">{service.quantity}</td>
                                    <td className="px-2 py-1 text-right">$ {(Number(service.value) * Number(service.quantity)).toFixed(2)}</td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </div>
                      )}
                      {/* Totais */}
                      <div className="flex justify-between border-t p-4">
                        <div>
                          <p className="text-sm text-muted-foreground">
                            {(order.items ?? []).length} {(order.items ?? []).length === 1 ? 'item' : 'itens'}
                          </p>
                        </div>
                        <div className="text-right space-y-1">
                          <div className="flex justify-between gap-8">
                            <p className="text-sm text-muted-foreground">{t("totalProducts")}:</p>
                            <p className="text-sm">$ {subtotalProdutos.toFixed(2)}</p>
                          </div>
                          <div className="flex justify-between gap-8">
                            <p className="text-sm text-muted-foreground">{t("totalServices")}:</p>
                            <p className="text-sm">$ {totalServicos.toFixed(2)}</p>
                          </div>
                          <div className="flex justify-between gap-8">
                            <p className="text-sm text-muted-foreground">{t("otherCosts")}:</p>
                            <p className="text-sm">$ {outrosCustos.toFixed(2)}</p>
                          </div>
                          <div className="flex justify-between gap-8 border-t pt-1 mt-1">
                            <p className="text-sm font-medium">{t("totalOrder")}:</p>
                            <p className="text-base font-bold">$ {totalPedido.toFixed(2)}</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                )}
                {/* ...restante da aba Documentos... */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {/* Card Pedido */}
                  <div className={getCardClasses(!!order.id)}>
                    <div className="flex items-center gap-2 mb-2">
                      <FileText className="h-6 w-6 text-blue-600" />
                      <div>
                        <p className="font-medium">{t('order')}</p>
                        <p className="text-xs text-muted-foreground">{t('available')}</p>
                      </div>
                    </div>
                    <Button asChild variant="default" size="sm" className="mt-auto" disabled={!order.id}>
                      <a href={order.id ? `/orders/${order.id}/export-pdf` : '#'} target="_blank" rel="noopener noreferrer">
                        Download
                      </a>
                    </Button>
                  </div>
                  {/* Card Proforma Invoice */}
                  <div className={getCardClasses(order.status_proforma === 'gerada')}>
                    <div className="flex items-center gap-2 mb-2">
                      <FileText className="h-6 w-6 text-orange-600" />
                      <div>
                        <p className="font-medium">Proforma Invoice</p>
                        <p className="text-xs text-muted-foreground">
                          {order.status_proforma === 'gerada' ? t('available') : t('unavailable')}
                        </p>
                      </div>
                    </div>
                    <Button 
                      variant="default" 
                      size="sm" 
                      className="mt-auto"
                      onClick={() => {
                        if (order.proforma) {
                          handleOpenProformaPopup(order.proforma.numero);
                        }
                      }}
                      disabled={order.status_proforma !== 'gerada'}
                    >
                      Download
                    </Button>
                  </div>
                  {/* Card Commercial Invoice */}
                  <div className={getCardClasses(isDocumentAvailable('invoice'))}>
                    <div className="flex items-center gap-2 mb-2">
                      <FileText className="h-6 w-6 text-green-600" />
                      <div>
                        <p className="font-medium">Commercial Invoice</p>
                        <p className="text-xs text-muted-foreground">{isDocumentAvailable('invoice') ? t('available') : t('unavailable')}</p>
                      </div>
                    </div>
                    <Button 
                      variant="default" 
                      size="sm" 
                      className="mt-auto"
                      disabled={!isDocumentAvailable('invoice')}
                      onClick={() => {
                        const url = isDocumentAvailable('invoice');
                        if (url) {
                          window.open(url, '_blank');
                        }
                      }}
                    >
                      Download
                    </Button>
                  </div>
                  {/* Card Packlist */}
                  <div className={getCardClasses(isDocumentAvailable('packing'))}>
                    <div className="flex items-center gap-2 mb-2">
                      <FileText className="h-6 w-6 text-purple-600" />
                      <div>
                        <p className="font-medium">Packlist</p>
                        <p className="text-xs text-muted-foreground">{isDocumentAvailable('packing') ? t('available') : t('unavailable')}</p>
                      </div>
                    </div>
                    <Button 
                      variant="default" 
                      size="sm" 
                      className="mt-auto"
                      disabled={!isDocumentAvailable('packing')}
                      onClick={() => {
                        const url = isDocumentAvailable('packing');
                        if (url) {
                          window.open(url, '_blank');
                        }
                      }}
                    >
                      Download
                    </Button>
                  </div>
                  {/* Documentos Extras */}
                  {[1,2,3,4,5,6].map((idx) => (
                    <div key={idx} className={getCardClasses(isDocumentAvailable(`extra${idx}`))}>
                      <div className="flex items-center gap-2 mb-2">
                        <FileText className="h-6 w-6 text-gray-500" />
                        <div>
                          <p className="font-medium">{t('extraDocument')} {idx}</p>
                          <p className="text-xs text-muted-foreground">{isDocumentAvailable(`extra${idx}`) ? t('available') : t('noFile')}</p>
                        </div>
                      </div>
                      <Button 
                        variant="default" 
                        size="sm" 
                        className="mt-auto" 
                        disabled={!isDocumentAvailable(`extra${idx}`)}
                        onClick={() => {
                          const url = isDocumentAvailable(`extra${idx}`);
                          if (url) {
                            window.open(url, '_blank');
                          }
                        }}
                      >
                        Download
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>




        </Tabs>

        {/* Popup de dúvidas por item */}
        {questionPopup.open && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
            <div className="bg-white rounded-lg shadow-lg w-full max-w-md h-[600px] flex flex-col">
              {/* Header do chat */}
              <div className="bg-primary text-primary-foreground p-4 rounded-t-lg flex items-center justify-between">
                <div>
                  <h3 className="font-bold">{t("productChat")}</h3>
                  <p className="text-sm opacity-90">
                    {order.items.find(item => item.id === questionPopup.itemId)?.name}
                  </p>
                </div>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  onClick={closeQuestionPopup}
                  className="text-primary-foreground hover:bg-primary-foreground/20"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              {/* Área de mensagens */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-gray-50">
                {questionHistory?.length === 0 && (
                  <div className="text-center text-muted-foreground py-8">
                    <MessageCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>{t("noMessagesYet")}</p>
                    <p className="text-sm">{t("startConversationBySendingQuestion")}</p>
                  </div>
                )}
                
                {questionHistory?.map((message, idx) => (
                  <div key={idx} className={`flex ${message.sender_type === "admin" ? "justify-start" : "justify-end"}`}>
                    <div className={`max-w-[80%] p-3 rounded-lg ${
                      message.sender_type === "admin" 
                        ? "bg-white border shadow-sm" 
                        : "bg-primary text-primary-foreground"
                    }`}>
                      <div className="text-xs opacity-70 mb-1">
                        {message.sender_type === "admin" ? t("admin") : t("you")}
                      </div>
                      <div className="text-sm">{message.question}</div>
                      {message.answer && (
                        <div className={`mt-2 pt-2 border-t ${message.sender_type === "admin" ? "border-gray-200" : "border-primary-foreground/20"}`}>
                          <div className="text-xs opacity-70 mb-1">{t("answer")}:</div>
                          <div className="text-sm">{message.answer}</div>
                        </div>
                      )}
                      <div className="text-xs opacity-50 mt-1">
                        {message.created_at && new Date(message.created_at).toLocaleString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Área de input */}
              <div className="p-4 border-t bg-white rounded-b-lg">
                {/* Campo para enviar pergunta */}
                <div className="mb-3">
                  <div className="flex gap-2">
                    <textarea
                      className="flex-1 border rounded-lg p-2 resize-none text-sm"
                      rows={2}
                      placeholder={t("typeYourQuestionForAdministrator")}
                      value={questionInput}
                      onChange={e => setQuestionInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' && !e.shiftKey) {
                          e.preventDefault();
                          handleSendQuestion();
                        }
                      }}
                    />
                    <Button 
                      onClick={handleSendQuestion} 
                      disabled={sendingQuestion || !questionInput.trim()}
                      size="sm"
                      className="self-end"
                    >
                      {sendingQuestion ? "..." : t("send")}
                    </Button>
                  </div>
                </div>

                {/* Campo para responder dúvida pendente */}
                {questionHistory?.some(q => q.status === 'pendente' && q.sender_type === 'admin') && (
                  <div className="border-t pt-3">
                    <div className="text-xs text-orange-600 font-medium mb-2">
                      {t("respondToAdministratorQuestion")}:
                    </div>
                    <div className="flex gap-2">
                      <textarea
                        className="flex-1 border rounded-lg p-2 resize-none text-sm"
                        rows={2}
                        placeholder={t("typeYourAnswer")}
                        value={answerInput}
                        onChange={e => setAnswerInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendAnswer();
                          }
                        }}
                      />
                      <Button 
                        onClick={handleSendAnswer} 
                        disabled={sendingAnswer || !answerInput.trim()}
                        size="sm"
                        variant="outline"
                        className="self-end"
                      >
                        {sendingAnswer ? "..." : t("respond")}
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Popup da Proforma */}
        {proformaPopup.open && (
          <>
            {/* Script html2pdf */}
            <Script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js" />
            
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl h-[90vh] flex flex-col">
                {/* Header */}
                <div className="flex justify-between items-center p-4 border-b">
                  <h2 className="text-xl font-bold">{t("proformaPreview")} - {proformaPopup.number}</h2>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        const element = document.querySelector('.proforma-container');
                        if (element) {
                          import('html2pdf.js').then((html2pdf) => {
                            const opt = {
                              margin: [3, 5, 5, 8],
                              filename: `proforma-${proformaPopup.number}.pdf`,
                              image: { type: 'jpeg', quality: 0.98 },
                              html2canvas: { 
                                scale: 1.5,
                                useCORS: true,
                                allowTaint: true,
                                backgroundColor: '#ffffff',
                                width: 760,
                                height: undefined,
                                scrollY: 0,
                                scrollX: 0
                              },
                              jsPDF: { 
                                unit: 'mm', 
                                format: 'a4', 
                                orientation: 'portrait',
                                compress: true,
                                putOnlyUsedFonts: true
                              }
                            };
                            html2pdf.default()
                              .from(element)
                              .set(opt)
                              .save();
                          });
                        } else {
                          alert('Erro: Não foi possível encontrar o conteúdo da proforma para download');
                        }
                      }}
                      className="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 flex items-center gap-2"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                      </svg>
                      Download PDF
                    </button>

                    <button
                      onClick={() => setProformaPopup({ open: false, data: null, number: null })}
                      className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
                    >
                      {t("close")}
                    </button>
                  </div>
                </div>
                
                {/* Content */}
                <div className="flex-1 overflow-auto p-4">
                  <div className="proforma-container bg-white shadow-lg" style={{ width: 760, margin: '0 auto', padding: '4px 8px 8px 4px', fontSize: 12, fontFamily: 'Arial, sans-serif', boxSizing: 'border-box' }}>
                    <ProformaPreviewModel1 proformaData={proformaPopup.data} numero={proformaPopup.number} isPopup={true} />
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
