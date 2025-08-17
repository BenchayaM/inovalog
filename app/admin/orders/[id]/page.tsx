"use client"

import { useState, useEffect, useRef } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Checkbox } from "@/components/ui/checkbox"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { PedidoStatusBadge } from "@/components/PedidoStatusBadge"
import { CheckCircle, FileText, ArrowLeft, Clock, Pencil, XCircle, MessageCircle } from "lucide-react"
import ProformaPopup from "../proforma-popup"
import { useTranslation } from "@/lib/TranslationProvider"
import useSWR from "swr"
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs"
import ReorderableTable from "@/components/ReorderableTable"
import AutoDownloadProforma from "@/app/admin/documents/AutoDownloadProforma"
import ProformaPreviewModel1 from "@/app/admin/documents/proforma-preview-model1"
import Script from "next/script"
import ProformaPreviewModal from "@/components/ProformaPreviewModal";
import { useToast } from "@/hooks/use-toast";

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

interface EditedItem {
  id: number;
  code?: string;
  codigo?: string;
  name?: string;
  nome?: string;
  quantity?: number;
  quantidade?: number;
  unitPrice: number;
  desconto?: number;
  valorProforma?: number; // Adicionado para controlar o valor unitário da proforma
}

interface EditedService {
  name: string;
  value: number;
  quantity: number;
}

function ChatPorPedido({ orderId, userType, userId }) {
  const { t } = useTranslation()
  interface ChatMessage {
    id?: number;
    sender_type: string;
    message: string;
    created_at?: string;
  }
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const prevLastMessageRef = useRef<ChatMessage | null>(null);
  const [isAtBottom, setIsAtBottom] = useState(true);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);

  // Função para buscar mensagens
  async function fetchMessages() {
    const res = await fetch(`/api/orders/${orderId}/chat`);
    const data = await res.json();
    setMessages(data.data || []);
  }

  // Buscar mensagens ao carregar o componente
  useEffect(() => {
    fetchMessages();
  }, [orderId]);

  // Atualizar mensagens ao clicar no chat
  function handleChatClick() {
    fetchMessages();
  }

  // Detecta scroll manual
  function handleChatScroll() {
    const chatDiv = chatContainerRef.current;
    if (!chatDiv) return;
    const isNearBottom = chatDiv.scrollHeight - chatDiv.scrollTop - chatDiv.clientHeight < 100;
    setIsAtBottom(isNearBottom);
  }

  useEffect(() => {
    // Primeira renderização: rola para o final
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "auto" });
    }
    // eslint-disable-next-line
  }, []);

  async function sendMessage(e) {
    e.preventDefault();
    if (!input.trim()) return;
    setLoading(true);
    
    await fetch(`/api/orders/${orderId}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: input, sender_type: userType, sender_id: userId }),
    });
    
    setInput("");
    setLoading(false);
    
    // Atualiza mensagens imediatamente
    await fetchMessages();
    
    // Força scroll ao enviar mensagem
    setTimeout(() => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
      }
    }, 100);
  }

  // Função para lidar com teclas pressionadas no input
  function handleKeyPress(e) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!input.trim()) return;
      sendMessage(e);
    }
  }

  return (
    <div className="mt-10 border rounded-lg p-4 bg-white max-w-2xl mx-auto">
      <h3 className="font-bold mb-2">{t("orderChat")}</h3>
      <div
        ref={chatContainerRef}
        className="h-64 overflow-y-auto bg-gray-50 p-2 rounded mb-2 cursor-pointer"
        onClick={handleChatClick}
        onScroll={handleChatScroll}
        title="Clique para atualizar mensagens"
      >
        {messages.length === 0 && <div className="text-gray-400 text-center mt-8">{t("noMessagesYet")}</div>}
        {messages.map((msg, idx) => (
          <div key={msg.id || idx} className={`mb-2 flex ${msg.sender_type === userType ? 'justify-end' : 'justify-start'}`} >
            <div className={`px-3 py-2 rounded-lg ${msg.sender_type === userType ? 'bg-blue-100 text-blue-900' : 'bg-gray-200 text-gray-800'}`}>
              <div className="text-xs font-semibold mb-1">{msg.sender_type === 'admin' ? t("administrator") : t("client")}</div>
              <div>{msg.message}</div>
              <div className="text-[10px] text-gray-500 mt-1">{msg.created_at ? new Date(msg.created_at).toLocaleString() : ''}</div>
            </div>
          </div>
        ))}
        <div ref={messagesEndRef} />
      </div>
      <form className="flex gap-2" onSubmit={sendMessage}>
        <input
          className="flex-1 border rounded px-2 py-1"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder={`${t("typeYourMessage")} (Enter para enviar)`}
          disabled={loading}
        />
        <Button type="submit" disabled={loading || !input.trim()}>
          {t("send")}
        </Button>
      </form>
    </div>
  );
}

export default function AdminOrderDetailsPage() {
  const params = useParams()
  const router = useRouter()
  const orderId = params.id as string
  const [order, setOrder] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [editedItems, setEditedItems] = useState<EditedItem[]>([])
  const [editedServices, setEditedServices] = useState<EditedService[]>([])
  const [selectedItemIds, setSelectedItemIds] = useState<number[]>([])
  const [proformaPopup, setProformaPopup] = useState<{ open: boolean, data: any, number: string | null }>({ open: false, data: null, number: null });
  const [reorderedItems, setReorderedItems] = useState<any[]>([])
  
  // Estado para dúvidas por produto
  const [questionPopup, setQuestionPopup] = useState({ open: false, itemId: null });
  const [questionInput, setQuestionInput] = useState("");
  const [sendingQuestion, setSendingQuestion] = useState(false);
  const [pendingQuestions, setPendingQuestions] = useState(new Set());
  const [autoDownloadProforma, setAutoDownloadProforma] = useState<{ data: any, number: string } | null>(null);
  const [showProformaPopup, setShowProformaPopup] = useState(false);
  const { toast } = useToast();

  // Buscar todas as dúvidas pendentes de uma vez
  const { data: allQuestions } = useSWR(
    orderId ? `/api/orders/${orderId}/questions` : null,
    async (url) => {
      const res = await fetch(url);
      const data = await res.json();
      return data.data || [];
    }
  );

  // Buscar dúvidas do item específico (quando popup estiver aberto)
  const { data: questionHistory, mutate: mutateQuestions } = useItemQuestions(orderId, questionPopup.itemId);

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

  const { t } = useTranslation();

  // Mover fetchOrder para fora do useEffect para uso global
  async function fetchOrder() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch(`/api/orders/${orderId}`)
      if (!res.ok) throw new Error("Pedido não encontrado")
      const data = await res.json()
      setOrder(data.data)
      setEditedItems(data.data.items || [])
      setEditedServices(data.data.services || [])
      const itemsToInclude = data.data.items?.filter((item: any) => item.incluir_na_proforma !== 0) || [];
      const selectedIds = itemsToInclude.map((item: any) => item.id);
      setSelectedItemIds(selectedIds)
    } catch (err: any) {
      setError(err.message || "Erro ao buscar pedido")
      setOrder(null)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    if (orderId) fetchOrder()
  }, [orderId])

  // Inicializar itens reordenados quando o pedido for carregado
  useEffect(() => {
    if (order?.items) {
      setReorderedItems(order.items)
    }
  }, [order?.items])

  // Sincronizar selectedItemIds com os dados do pedido quando não estiver em modo de edição
  useEffect(() => {
    if (order?.items && !isEditing) {
      const itemsToInclude = order.items.filter((item: any) => item.incluir_na_proforma !== 0);
      setSelectedItemIds(itemsToInclude.map((item: any) => item.id));
    }
  }, [order?.items, isEditing]);

  const handleConfirmAnalysis = async () => {
    try {
      setIsEditing(false); // Força sair do modo edição imediatamente
      const res = await fetch(`/api/orders/${orderId}/confirmar`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: 'confirmado' })
      })
      if (!res.ok) throw new Error('Erro ao confirmar análise')
      // Após confirmar, recarregar o pedido completo do backend
      await fetchOrder();
    } catch (err: any) {
      alert('Erro ao confirmar análise: ' + err.message)
    }
  }

  const handleGenerateProforma = () => {
    setProformaPopup({ open: true, data: null, number: null });
  }

  const handleSaveObservation = async (itemId: string) => {
    const item = editedItems.find(item => item.id === parseInt(itemId))
    if (!item) return

    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: [item]
        })
      })
      if (!res.ok) throw new Error('Erro ao salvar observação')
      const data = await res.json()
      setOrder(data.data)
    } catch (err: any) {
      alert('Erro ao salvar observação: ' + err.message)
    }
  }

  // Funções para dúvidas por produto
  const openQuestionPopup = (itemId) => {
    setQuestionPopup({ open: true, itemId });
    setQuestionInput("");
  };

  const closeQuestionPopup = () => {
    setQuestionPopup({ open: false, itemId: null });
    setQuestionInput("");
  };

  const handleSendQuestion = async () => {
    if (!questionInput.trim() || !questionPopup.itemId) return;
    setSendingQuestion(true);
    await fetch(`/api/orders/${orderId}/items/${questionPopup.itemId}/questions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ question: questionInput }),
    });
    setSendingQuestion(false);
    setQuestionPopup({ open: false, itemId: null });
    setQuestionInput("");
    mutateQuestions && mutateQuestions();
    // Atualizar estado de dúvidas pendentes
    setPendingQuestions(prev => new Set([...Array.from(prev), questionPopup.itemId]));
  };

  const hasPendingQuestion = (itemId) => {
    return pendingQuestions.has(itemId);
  };

  // Funções de edição
  function handleItemPriceChange(idx, value) {
    const newItems = [...editedItems];
    newItems[idx].unitPrice = parseFloat(value) || 0;
    setEditedItems(newItems);
  }

  function handleServiceNameChange(idx, value) {
    const newServices = [...editedServices];
    newServices[idx].name = value;
    setEditedServices(newServices);
  }

  function handleServiceValueChange(idx, value) {
    const newServices = [...editedServices];
    newServices[idx].value = parseFloat(value) || 0;
    setEditedServices(newServices);
  }

  function handleServiceQuantityChange(idx, value) {
    const newServices = [...editedServices];
    newServices[idx].quantity = parseInt(value) || 1;
    setEditedServices(newServices);
  }

  // Novo estado para controlar modo de edição dos serviços extras
  const [editandoServicos, setEditandoServicos] = useState(false);

  function handleAddService() {
    if (!editandoServicos) {
      setEditandoServicos(true);
      setEditedServices(order?.services && order.services.length > 0 ? [...order.services] : [{ name: '', value: 0, quantity: 1 }]);
    } else {
      setEditedServices([...editedServices, { name: '', value: 0, quantity: 1 }]);
    }
  }

  function handleRemoveService(idx) {
    setEditedServices(editedServices.filter((_, i) => i !== idx));
  }
  

  function handleSaveEdit() {
    // Use os itens reordenados para garantir a ordem correta
    let updatedItems = (reorderedItems || []).map(item => {
      // Encontrar o item editado correspondente para pegar o valorProforma
      const editedItem = editedItems.find(edited => edited.id === item.id);
      const shouldInclude = selectedItemIds.includes(item.id);
      return {
        ...item,
        incluir_na_proforma: shouldInclude ? 1 : 0,
        valorProforma: editedItem?.valorProforma !== undefined ? editedItem.valorProforma : item.valorProforma,
      };
    });

    fetch(`/api/orders/${orderId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        items: updatedItems,
        services: editedServices,
      }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Erro ao salvar alterações');
        const data = await res.json();
        setOrder(data.data);
        setIsEditing(false);
        setSelectedItemIds((data.data.items || []).filter((item) => item.incluir_na_proforma !== 0).map((item) => item.id));
        fetchOrder(); // Garante atualização dos dados originais após salvar
      })
      .catch((err) => {
        alert('Erro ao salvar alterações: ' + err.message);
      });
  }

  function handleCancelEdit() {
    setEditedItems(order?.items || []);
    setEditedServices(order?.services || []);
    setSelectedItemIds(order?.items.filter((item: any) => item.incluir_na_proforma !== 0).map((item: any) => item.id) || []);
    setReorderedItems(order?.items || []);
    setIsEditing(false);
    fetchOrder(); // Garante atualização dos serviços e itens originais
  }

  function handleItemDiscountChange(idx, value) {
    const newItems = [...editedItems];
    newItems[idx].desconto = parseFloat(value) || 0;
    setEditedItems(newItems);
  }

  // Cálculo do total da proforma e total produtos para o resumo, considerando valorProforma se em edição
  const proformaItems = isEditing && order && order.status_pedido === 'aguardando_proforma'
    ? reorderedItems.filter(item => selectedItemIds.includes(item.id))
    : (order?.items || []).filter(item => item.incluir_na_proforma !== 0);
  
  // Para o cálculo do valor da proforma, considerar todos os itens se nenhum estiver selecionado
  const itemsForProforma = isEditing && order && order.status_pedido === 'aguardando_proforma'
    ? (selectedItemIds.length > 0 
        ? reorderedItems.filter(item => selectedItemIds.includes(item.id))
        : reorderedItems) // Se nenhum item selecionado, considerar todos
    : (order?.items || []).filter(item => item.incluir_na_proforma !== 0);
  
  // Para o cálculo do total de produtos (sempre considerar todos os itens em edição)
  const allItemsForTotal = isEditing && order && order.status_pedido === 'aguardando_proforma'
    ? reorderedItems
    : (order?.items || []);
  
  // Calcular total dos produtos considerando os valores editados
  const totalProdutosProforma = allItemsForTotal.reduce((sum, item) => {
    const editedItem = editedItems.find(edited => edited.id === item.id);
    let valorUnitario;
    
    if (editedItem && editedItem.valorProforma !== undefined && editedItem.valorProforma !== null) {
      // Usar valor editado se existir
      valorUnitario = editedItem.valorProforma;
    } else if (item.valorProforma !== undefined && item.valorProforma !== null) {
      // Usar valorProforma original se existir
      valorUnitario = item.valorProforma;
    } else {
      // Usar preço unitário original
      valorUnitario = item.unitPrice || item.preco_unitario || 0;
    }
    
    return sum + (item.quantity || item.quantidade) * valorUnitario;
  }, 0);
  
  const totalServicosProforma = (order?.services || []).reduce((sum, s) => sum + (Number(s.value || 0) * Number(s.quantity || 1)), 0);
  
  // Calcular total dos produtos apenas para a proforma (apenas itens selecionados)
  const totalProdutosParaProforma = itemsForProforma.reduce((sum, item) => {
    const editedItem = editedItems.find(edited => edited.id === item.id);
    let valorUnitario;
    
    if (editedItem && editedItem.valorProforma !== undefined && editedItem.valorProforma !== null) {
      // Usar valor editado se existir
      valorUnitario = editedItem.valorProforma;
    } else if (item.valorProforma !== undefined && item.valorProforma !== null) {
      // Usar valorProforma original se existir
      valorUnitario = item.valorProforma;
    } else {
      // Usar preço unitário original
      valorUnitario = item.unitPrice || item.preco_unitario || 0;
    }
    
    return sum + (item.quantity || item.quantidade) * valorUnitario;
  }, 0);
  
  const valorProformaResumo = totalProdutosParaProforma + totalServicosProforma;

  // Função para salvar apenas os serviços extras
  const [savingServices, setSavingServices] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  function handleSaveServices() {
    setSavingServices(true);
    fetch(`/api/orders/${orderId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        services: editedServices,
      }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error('Erro ao salvar serviços');
        const data = await res.json();
        setOrder(data.data);
        setEditandoServicos(false); // Volta ao status inicial
        setEditedServices([]); // Limpa edição temporária
        setSaveSuccess(true);
        setTimeout(() => setSaveSuccess(false), 1000);
      })
      .catch((err) => {
        alert('Erro ao salvar serviços: ' + err.message);
      })
      .finally(() => setSavingServices(false));
  }

  function handleCancelEditServices() {
    setEditedServices(order?.services || []);
    setEditandoServicos(false);
  }

  // Ajustar useEffect para não ativar isEditing automaticamente quando status_analise === 'aguardando_proforma'
  useEffect(() => {
    if (order && order.status_proforma === 'pendente' && order.status_pedido === 'aguardando_analise') {
      setEditedItems(order.items || []);
      setEditedServices(order.services || []);
      // Não ative o modo edição automaticamente!
      // setIsEditing(true);  <-- Removido!
    } else if (order && order.status_proforma === 'pendente' && order.status_pedido === 'aguardando_proforma') {
      setIsEditing(false);
      // Carregar os itens com os valores editados anteriormente
      setEditedItems(order.items?.map(item => ({
        ...item,
        valorProforma: item.valorProforma !== undefined && item.valorProforma !== null
          ? item.valorProforma
          : (item.unitPrice || item.preco_unitario)
      })) || []);
      setEditedServices(order.services || []);
    } else if (order && order.status_proforma !== 'pendente') {
      setIsEditing(false);
      setEditedItems([]);
      setEditedServices([]);
    }
  }, [order?.status_proforma, order?.status_pedido]);

  // Inicializar editedItems quando entrar em modo de edição
  useEffect(() => {
    if (isEditing && order && order.status_pedido === 'aguardando_proforma') {
      // Garantir que editedItems tenha todos os itens com valores corretos
      const itemsWithValues = (order.items || []).map(item => ({
        ...item,
        valorProforma: item.valorProforma !== undefined && item.valorProforma !== null
          ? item.valorProforma
          : (item.unitPrice || item.preco_unitario || 0)
      }));
      setEditedItems(itemsWithValues);
      
      // Selecionar todos os itens por padrão quando entrar em modo de edição
      if (selectedItemIds.length === 0) {
        setSelectedItemIds((order.items || []).map(item => item.id));
      }
    }
  }, [isEditing, order?.items, order?.status_pedido]);

  const [tab, setTab] = useState("details");

  // Limpar download automático quando mudar de aba
  useEffect(() => {
    if (tab !== 'documents') {
      setAutoDownloadProforma(null);
    }
  }, [tab]);

  // Função para abrir o popup da proforma (ajustada)
  const handleOpenProformaPopup = async (proformaNumber: string | undefined | null) => {
    let realProformaNumber = proformaNumber;
    if (!realProformaNumber || realProformaNumber === 'PREVIEW') {
      // Buscar o número real da proforma pelo orderId
      try {
        const res = await fetch(`/api/proforma?orderId=${order.id}`);
        const data = await res.json();
        if (data?.data?.numero) {
          realProformaNumber = data.data.numero;
        } else {
          alert('Proforma ainda não gerada para este pedido.');
          return;
        }
      } catch (err) {
        alert('Erro ao buscar número da proforma.');
        return;
      }
    }
    try {
      const response = await fetch(`/api/proforma/${realProformaNumber}/snapshot`);
      const result = await response.json();
      if (!result.success || !result.data) {
        alert('Proforma não encontrada ou dados incompletos.');
        return;
      }
      setProformaPopup({ open: true, data: result.data, number: realProformaNumber || null });
    } catch (error) {
      alert('Erro ao carregar proforma: ' + (error instanceof Error ? error.message : 'Erro desconhecido'));
    }
  };

  if (loading) return <div className="p-8 text-center">Carregando...</div>
  if (error) return <div className="p-8 text-center text-red-600">{error}</div>
  if (!order) return <div className="p-8 text-center">Pedido não encontrado</div>

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <div className="flex items-center gap-2 mb-4">
        <Button variant="outline" size="icon" onClick={() => router.push("/admin/orders")}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h1 className="text-2xl font-bold flex items-center gap-3">
            {t("order")}: {order.number || order.numero}
            <PedidoStatusBadge status={order.status_pedido} statusFinalizado={order.status_finalizado} />
          </h1>
          {order.cliente_nome && (
            <p className="text-sm text-muted-foreground mt-1">
              <span className="font-medium">{t("client")}:</span> {order.cliente_nome}
              {order.cliente_documento && (
                <span className="ml-2 text-xs text-gray-500">
                  ({order.cliente_documento})
                </span>
              )}
            </p>
          )}
        </div>
      </div>
      {/* Botão Gerar Proforma - agora acima do Editar Proforma, com mesmo tamanho */}
      {order.status_pedido === 'aguardando_proforma' && order.status_proforma === 'pendente' && (
        <Button
          className="mb-2 w-fit bg-orange-500 text-white hover:bg-orange-600"
          size="lg"
          onClick={() => setShowProformaPopup(true)}
        >
          {t("generateProforma")}
        </Button>
      )}
      {/* Botão Editar Proforma - mostrar apenas quando pode gerar proforma */}
      {order.status_pedido === 'aguardando_proforma' && order.status_proforma === 'pendente' && (
        <Button className="mb-4" size="lg" onClick={() => setIsEditing(true)}>
          {t("editProforma")}
        </Button>
      )}

      {/* Botão Confirmar Análise ou Gerar Proforma centralizado abaixo da legenda */}
      {tab !== 'finalizacao' && tab !== 'documents' && order.status_pedido === "aguardando_analise" && (
        <div className="mb-4 flex">
          <Button
            size="sm"
            variant="default"
            className="flex items-center justify-center gap-2 px-3 h-9 rounded-md font-medium text-sm bg-blue-600 text-white hover:bg-blue-700 min-w-[220px]"
            onClick={handleConfirmAnalysis}
          >
            <CheckCircle className="h-4 w-4" /> {t("confirmAnalysis")}
          </Button>
        </div>
      )}

      <Tabs value={tab} onValueChange={setTab} defaultValue="details">
        <TabsList className="mb-6">
          <TabsTrigger value="details">{t("details")}</TabsTrigger>
          <TabsTrigger value="documents">{t("documents")}</TabsTrigger>
          <TabsTrigger value="finalizacao">{t("orderAction")}</TabsTrigger>
        </TabsList>
        <TabsContent value="details">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>{t("orderItems")}</CardTitle>
            </CardHeader>
            <CardContent>
              {/* Tabela reordenável de produtos */}
              <div className="mt-6">
                <ReorderableTable
                  items={reorderedItems}
                  onReorder={setReorderedItems}
                  orderId={orderId}
                  showCheckbox={isEditing && order.status_pedido === 'aguardando_proforma'}
                  selectedItemIds={selectedItemIds}
                  onItemSelectionChange={(itemId, checked) => {
                    if (checked) {
                      setSelectedItemIds([...selectedItemIds, itemId]);
                    } else {
                      setSelectedItemIds(selectedItemIds.filter(id => id !== itemId));
                    }
                  }}
                  columns={[
                    {
                      key: "code",
                      label: t("code"),
                      render: (item) => item.code || item.codigo
                    },
                    {
                      key: "name",
                      label: t("product"),
                      render: (item) => (
                        <div className="flex items-center gap-2">
                          {item.name || item.nome}
                          {item.incluir_na_proforma === 0 && (
                            <Badge variant="outline" className="ml-2">{t("notIncluded")}</Badge>
                          )}
                        </div>
                      )
                    },
                    {
                      key: "quantity",
                      label: t("quantity"),
                      render: (item) => item.quantity || item.quantidade
                    },
                    {
                      key: "unitPrice",
                      label: t("unitPrice"),
                      render: (item, idx) => {
                        if (isEditing && order.status_pedido === 'aguardando_proforma') {
                          const editedItem = editedItems.find(edited => edited.id === item.id);
                          return (
                            <Input
                              type="number"
                              value={
                                editedItem?.valorProforma !== undefined && editedItem?.valorProforma !== null
                                  ? editedItem.valorProforma
                                  : (item.unitPrice || item.preco_unitario || "")
                              }
                              min="0"
                              step="0.01"
                              onChange={e => {
                                const newItems = [...editedItems];
                                const itemIndex = newItems.findIndex(edited => edited.id === item.id);
                                if (itemIndex !== -1) {
                                  newItems[itemIndex].valorProforma = parseFloat(e.target.value) || 0;
                                  setEditedItems(newItems);
                                }
                              }}
                              disabled={!selectedItemIds.includes(item.id)}
                              style={{ maxWidth: 100 }}
                            />
                          )
                        }
                        return `$ ${Number(item.unitPrice).toFixed(2)}`
                      }
                    },
                    {
                      key: "totalPrice",
                      label: t("subtotal"),
                      render: (item, idx) => {
                        if (isEditing && order.status_pedido === 'aguardando_proforma') {
                          const editedItem = editedItems.find(edited => edited.id === item.id);
                          const valorProforma = editedItem?.valorProforma !== undefined && editedItem?.valorProforma !== null
                            ? editedItem.valorProforma
                            : (item.unitPrice || item.preco_unitario || 0)
                          return `$ ${((item.quantity || item.quantidade) * valorProforma).toFixed(2)}`;
                        }
                        // Fora do modo edição, mostrar o valor personalizado
                        return `$ ${((item.quantity || item.quantidade) * (item.unitPrice || 0)).toFixed(2)}`;
                      }
                    }
                  ]}
                />
              </div>

              {/* Tabela de visualização dos serviços extras - sempre visível, mesmo se vazia */}
              {!editandoServicos && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold mb-4">{t("extraServices")}</h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        {/* Colunas "fantasmas" para alinhar com Ordem, Código, Produto */}
                        <TableHead className="w-12"><span className="invisible">-</span></TableHead>
                        <TableHead className="w-12"><span className="invisible">-</span></TableHead>
                        <TableHead className="min-w-[250px]">{t("service")}</TableHead>
                        <TableHead>{t("quantity")}</TableHead>
                        <TableHead className="text-right">{t("value")}</TableHead>
                        <TableHead className="text-right">{t("subtotal")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {(order.services && order.services.length > 0) ? order.services.map((service, idx) => (
                        <TableRow key={idx}>
                          {/* Células vazias para alinhar com Ordem, Código, Produto */}
                          <TableCell className="w-12"><span className="invisible">-</span></TableCell>
                          <TableCell className="w-12"><span className="invisible">-</span></TableCell>
                          <TableCell className="min-w-[250px]">{service.name}</TableCell>
                          <TableCell>{service.quantity}</TableCell>
                          <TableCell className="text-right">$ {Number(service.value).toFixed(2)}</TableCell>
                          <TableCell className="text-right">$ {(service.quantity * service.value).toFixed(2)}</TableCell>
                        </TableRow>
                      )) : (
                        <TableRow>
                          <TableCell colSpan={6} className="text-center text-muted-foreground">{t("noExtraServicesAdded")}</TableCell>
                        </TableRow>
                      )}
                    </TableBody>
                  </Table>
                </div>
              )}

              {/* Botão Adicionar Serviço - só aparece se não está editando serviços e status_analise === 'aguardando_analise' */}
              {!editandoServicos && order.status_pedido === 'aguardando_analise' && (
                <div className="mt-6">
                  <Button size="lg" className="min-w-[160px]" onClick={handleAddService}>
                    {t("addService")}
                  </Button>
                </div>
              )}

              {/* Tabela de edição de serviços extras - só aparece se editandoServicos === true */}
              {editandoServicos && (
                <div className="mt-6">
                  <h3 className="text-lg font-semibold mb-4">{t("editExtraServices")}</h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>{t("service")}</TableHead>
                        <TableHead>{t("quantity")}</TableHead>
                        <TableHead>{t("value")}</TableHead>
                        <TableHead>{t("total")}</TableHead>
                        <TableHead>{t("actions")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {editedServices.map((service, idx) => (
                        <TableRow key={idx}>
                          <TableCell>
                            <Input
                              value={service.name}
                              onChange={(e) => handleServiceNameChange(idx, e.target.value)}
                              placeholder="Nome do serviço"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              value={service.quantity}
                              onChange={(e) => handleServiceQuantityChange(idx, e.target.value)}
                              min="1"
                            />
                          </TableCell>
                          <TableCell>
                            <Input
                              type="number"
                              value={service.value}
                              onChange={(e) => handleServiceValueChange(idx, e.target.value)}
                              step="0.01"
                            />
                          </TableCell>
                          <TableCell>$ {(service.quantity * service.value).toFixed(2)}</TableCell>
                          <TableCell>
                            <Button size="sm" variant="outline" onClick={() => handleRemoveService(idx)}>
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                  <div className="mt-6 flex gap-2 items-center">
                    <Button size="lg" className="min-w-[160px]" onClick={handleAddService}>{t("addService")}</Button>
                    <Button size="lg" className="min-w-[120px]" onClick={handleSaveServices} disabled={savingServices}>
                                              {savingServices ? t("saving") : t("save")}
                    </Button>
                    <Button size="lg" variant="outline" className="min-w-[120px]" onClick={handleCancelEditServices} disabled={savingServices}>
                                              {t("cancel")}
                    </Button>
                    {saveSuccess && <span className="text-green-600 ml-2">{t("saved")}!</span>}
                  </div>
                </div>
              )}

              {/* Botões de seleção de produtos para proforma - só aparece se status_analise === 'aguardando_proforma' && status_proforma === 'pendente' */}
              {order.status_pedido === 'aguardando_proforma' && order.status_proforma === 'pendente' && isEditing && (
                <div className="mt-6">
                  <div className="flex gap-2 mt-2">
                    <Button size="lg" className="min-w-[160px]" onClick={handleSaveEdit}>{t("saveSelection")}</Button>
                    <Button size="lg" variant="outline" className="min-w-[160px]" onClick={handleCancelEdit}>{t("cancel")}</Button>
                  </div>
                  {/* Valor da Proforma */}
                  <div className="mt-4 font-bold text-blue-700">
                    {t("proformaValue")}: ${valorProformaResumo.toFixed(2)}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
        <TabsContent value="documents">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>{t("orderDocuments")}</CardTitle>
            </CardHeader>
            <CardContent>
              {/* Função para aplicar classes condicionais baseadas na disponibilidade */}
              {(() => {
                const getDocumentCardClasses = (isAvailable: boolean) => {
                  return isAvailable 
                    ? "flex flex-col items-center border rounded p-4 bg-green-200 border-green-400" 
                    : "flex flex-col items-center border rounded p-4 bg-muted/50";
                };
                
                return (
                  <>
                    {/* Cards dos documentos principais */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
                      {/* Pedido */}
                      <div className={getDocumentCardClasses(true)}>
                        <FileText className="h-7 w-7 mb-2 text-blue-600" />
                        <span className="font-semibold mb-1">{t("order")}</span>
                        <span className="text-xs text-gray-500 mb-2">{t("available")}</span>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="w-full"
                          onClick={() => {
                            window.open(`/api/orders/${order.id}/download`, '_blank');
                          }}
                        >
                          {t("download")}
                        </Button>
                      </div>
                      {/* Proforma Invoice Card */}
                      <div
                        className={`${getDocumentCardClasses(order?.status_proforma === 'gerada')} cursor-pointer hover:shadow-lg transition-shadow`}
                        onClick={() => {
                          handleOpenProformaPopup(order?.proforma?.numero);
                        }}
                      >
                        <FileText className="h-7 w-7 mb-2 text-orange-500" />
                        <span className="font-semibold mb-1">Proforma Invoice</span>
                        <span className="text-xs text-gray-500 mb-2">{order?.status_proforma === 'gerada' ? t("available") : t("generate")}</span>
                        <Button
                          variant="outline"
                          size="sm"
                          className="w-full"
                          onClick={e => {
                            e.stopPropagation();
                            handleOpenProformaPopup(order?.proforma?.numero);
                          }}
                          disabled={order?.status_proforma !== 'gerada'}
                        >
                          Download
                        </Button>
                      </div>
                      {/* Commercial Invoice */}
                      <div className={getDocumentCardClasses(!!order?.commercialInvoiceAvailable)}>
                        <FileText className="h-7 w-7 mb-2 text-green-600" />
                        <span className="font-semibold mb-1">Commercial Invoice</span>
                        <span className="text-xs text-gray-500 mb-2">{order?.commercialInvoiceAvailable ? t("available") : t("generate")}</span>
                        <div className="flex gap-2 w-full">
                          <Button variant="outline" size="sm" className="flex-1" disabled={!order?.commercialInvoiceAvailable}>{t("download")}</Button>
                          <Button variant="default" size="sm" className="flex-1">{t("generate")}</Button>
                        </div>
                      </div>
                      {/* Packlist */}
                      <div className={getDocumentCardClasses(!!order?.packlistAvailable)}>
                        <FileText className="h-7 w-7 mb-2 text-purple-600" />
                        <span className="font-semibold mb-1">Packlist</span>
                        <span className="text-xs text-gray-500 mb-2">{order?.packlistAvailable ? t("available") : t("generate")}</span>
                        <div className="flex gap-2 w-full">
                          <Button variant="outline" size="sm" className="flex-1" disabled={!order?.packlistAvailable}>{t("download")}</Button>
                          <Button variant="default" size="sm" className="flex-1">{t("generate")}</Button>
                        </div>
                      </div>
                    </div>
                    {/* Campos para upload/download de documentos extras (agora em cards) */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mt-4">
                      {[...Array(6)].map((_, idx) => {
                        const doc = order?.extraDocuments?.[idx] || null;
                        const hasFile = !!doc?.fileName;
                        return (
                          <div key={idx} className={getDocumentCardClasses(hasFile)}>
                            {/* Ícone de status */}
                            {hasFile ? (
                              <span title={t("fileAvailable")} className="mb-2 text-green-600 flex items-center"><svg width="28" height="28" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#22c55e"/><path d="M8 12.5l2.5 2.5L16 9.5" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
                            ) : (
                                <span title={t("noFile")} className="mb-2 text-gray-400 flex items-center"><svg width="28" height="28" fill="none" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="#d1d5db"/><path d="M8 12l4 4 4-8" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/></svg></span>
                            )}
                            <span className="font-semibold mb-1">{t("extraDocument")} {idx + 1}</span>
                            {/* Nome do arquivo ou mensagem */}
                            {hasFile ? (
                              <span className="text-sm text-gray-700 truncate max-w-[120px] mb-2">{doc.fileName}</span>
                            ) : (
                              <span className="text-sm text-gray-400 italic mb-2">{t("noFile")}</span>
                            )}
                            {/* Botões */}
                            <div className="flex gap-2 w-full mb-2">
                              <Button variant="outline" size="sm" className="flex-1">{t("upload")}</Button>
                              <Button variant="outline" size="sm" className="flex-1" disabled={!hasFile}>{t("download")}</Button>
                            </div>
                            {/* Status opcional */}
                            {hasFile && doc.uploadedAt && (
                              <span className="text-xs text-gray-500">{t("sentAt")} {new Date(doc.uploadedAt).toLocaleString()}</span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </>
                );
              })()}
              {/* Lista de documentos já existentes, se houver */}
              {order?.documents && order.documents.length > 0 ? (
                <div className="mt-6">
                  <h4 className="font-semibold mb-2">{t("documentsAlreadySent")}:</h4>
                  <ul className="list-disc pl-5 text-sm text-muted-foreground">
                    {order.documents.map((doc: any, index: number) => (
                      <li key={index}>{doc.name} ({t("type")}: {doc.type})</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="mt-6">{t("noDocumentsFoundForOrder")}</p>
              )}
            </CardContent>
          </Card>
          
          {/* Componente de download automático da proforma na aba documentos */}
          {autoDownloadProforma && (
            <>
              {/* Script html2pdf */}
              <Script src="https://cdnjs.cloudflare.com/ajax/libs/html2pdf.js/0.10.1/html2pdf.bundle.min.js" />
              
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
              <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl h-[90vh] flex flex-col">
                {/* Header */}
                <div className="flex justify-between items-center p-4 border-b">
                  <h2 className="text-xl font-bold">{t("proformaPreview")} - {autoDownloadProforma.number}</h2>
                  <div className="flex gap-2">
                                         <button
                       onClick={() => {
                         const element = document.querySelector('.proforma-container');
                         if (element) {
                           import('html2pdf.js').then((html2pdf) => {
                             const opt = {
                               margin: [3, 5, 5, 8],
                               filename: `proforma-${autoDownloadProforma.number}.pdf`,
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
                      onClick={() => setAutoDownloadProforma(null)}
                      className="bg-red-600 text-white px-4 py-2 rounded-md hover:bg-red-700"
                    >
                      {t("close")}
                    </button>
                  </div>
                </div>
                
                {/* Content */}
                                 <div className="flex-1 overflow-auto p-4">
                   <div className="proforma-container bg-white shadow-lg" style={{ width: 760, margin: '0 auto', padding: '4px 8px 8px 4px', fontSize: 12, fontFamily: 'Arial, sans-serif', boxSizing: 'border-box' }}>
                     <ProformaPreviewModel1 proformaData={autoDownloadProforma.data} isPopup={true} />
                   </div>
                 </div>
               </div>
             </div>
           </>
         )}
        </TabsContent>
        <TabsContent value="finalizacao">
          <Card>
            <CardHeader>
              <CardTitle>{t("orderAction")}</CardTitle>
            </CardHeader>
            <CardContent>
              {order?.status_finalizado === 'finalizado' ? (
                <div className="flex flex-col items-start gap-4">
                  <span className="inline-flex items-center gap-2 bg-gray-400 text-white px-3 py-1 rounded font-semibold text-sm">
                    <Clock className="h-4 w-4" /> {t("orderFinished")}
                  </span>
                  <p className="text-gray-600 text-sm max-w-xl">
                    {t("orderFinishedDescription")}
                  </p>
                </div>
              ) : (
                <div className="flex flex-row items-center gap-4">
                  <Button
                    variant="outline"
                    className="bg-blue-500 text-white hover:bg-blue-600 min-w-[110px] h-10 flex items-center justify-center text-sm font-semibold gap-2"
                    onClick={async () => {
                      await fetch(`/api/orders/${orderId}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ status_pedido: 'Producao' })
                      });
                      setOrder({ ...order, status_pedido: 'Producao' });
                    }}
                  >
                    <CheckCircle className="h-5 w-5 mr-2" /> {t("production")}
                  </Button>
                  <Button
                    variant="outline"
                    className="bg-cyan-500 text-white hover:bg-cyan-600 min-w-[110px] h-10 flex items-center justify-center text-sm font-semibold gap-2"
                    onClick={async () => {
                      await fetch(`/api/orders/${orderId}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ status_pedido: 'Carregamento' })
                      });
                      setOrder({ ...order, status_pedido: 'Carregamento' });
                    }}
                  >
                    <FileText className="h-5 w-5 mr-2" /> {t("loading")}
                  </Button>
                  <Button
                    variant="outline"
                    className="bg-pink-500 text-white hover:bg-pink-600 min-w-[110px] h-10 flex items-center justify-center text-sm font-semibold gap-2"
                    onClick={async () => {
                      await fetch(`/api/orders/${orderId}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ status_pedido: 'Transporte' })
                      });
                      setOrder({ ...order, status_pedido: 'Transporte' });
                    }}
                  >
                    <ArrowLeft className="h-5 w-5 mr-2" /> {t("transport")}
                  </Button>
                  <Button
                    variant="outline"
                    className="bg-gray-400 text-white hover:bg-gray-500 min-w-[110px] h-10 flex items-center justify-center text-sm font-semibold gap-2"
                    onClick={async () => {
                      await fetch(`/api/orders/${orderId}`, {
                        method: 'PUT',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ status_pedido: 'finalizado' })
                      });
                      setOrder({ ...order, status_pedido: 'finalizado' });
                    }}
                  >
                    <Clock className="h-5 w-5 mr-2" /> {t("finishProcess")}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Popup de Proforma */}
      {proformaPopup.open && order.status_proforma === 'gerada' && (
        <ProformaPreviewModal
          open={proformaPopup.open}
          onClose={() => setProformaPopup({ open: false, data: null, number: null })}
          proformaData={proformaPopup.data}
          proformaNumber={proformaPopup.number}
        />
      )}

      {/* Popup de dúvida por item */}
      {questionPopup.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
          <div className="bg-white rounded-lg shadow-lg p-6 w-full max-w-md">
            <h3 className="font-bold mb-2">{t("productQuestions")}</h3>
            <div className="mb-3 max-h-40 overflow-y-auto border rounded p-2 bg-muted/50 text-xs">
              {questionHistory?.length === 0 && <span className="text-muted-foreground">{t("noQuestionsYet")}</span>}
              {questionHistory?.map((q, idx) => (
                <div key={idx} className={q.sender_type === "admin" ? "text-right" : "text-left"}>
                  <span className={q.sender_type === "admin" ? "text-blue-700" : "text-green-700"}>
                    <b>{q.sender_type === "admin" ? t("admin") : t("client")}:</b>
                  </span> {q.question}
                  {q.answer && (
                    <div className="mt-1 text-green-700"><b>{t("answer")}:</b> {q.answer}</div>
                  )}
                  <span className="ml-2 text-muted-foreground">{q.created_at && new Date(q.created_at).toLocaleString()}</span>
                </div>
              ))}
            </div>
            <textarea
              className="border rounded w-full p-2 mb-4"
              rows={3}
              placeholder={t("typeYourQuestionForClient")}
              value={questionInput}
              onChange={e => setQuestionInput(e.target.value)}
            />
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setQuestionPopup({ open: false, itemId: null })}>{t("cancel")}</Button>
              <Button onClick={handleSendQuestion} disabled={sendingQuestion || !questionInput.trim()}>
                {t("send")}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Totais sempre visíveis */}
      {order && (
        <div className="flex flex-col md:flex-row gap-4 mt-6">
          {isEditing && order.status_pedido === 'aguardando_proforma' ? (
            <>
              <div className="font-medium">{t("totalProducts")}: $ {totalProdutosProforma.toFixed(2)}</div>
              <div className="font-medium">{t("totalServices")}: $ {totalServicosProforma.toFixed(2)}</div>
              <div className="font-bold">{t("totalOrder")}: $ {(totalProdutosProforma + totalServicosProforma).toFixed(2)}</div>
            </>
          ) : (
            <>
              <div className="font-medium">{t("totalProducts")}: $ {((order?.items || []).reduce((sum, item) => sum + Number(item.totalPrice || item.valor_total || 0), 0)).toFixed(2)}</div>
              <div className="font-medium">{t("totalServices")}: $ {((order?.services || []).reduce((sum, s) => sum + (Number(s.value || 0) * Number(s.quantity || 1)), 0)).toFixed(2)}</div>
              <div className="font-bold">{t("totalOrder")}: $ {(
                (order?.items || []).reduce((sum, item) => sum + Number(item.totalPrice || item.valor_total || 0), 0) +
                (order?.services || []).reduce((sum, s) => sum + (Number(s.value || 0) * Number(s.quantity || 1)), 0)
              ).toFixed(2)}</div>
            </>
          )}
        </div>
      )}

      <ChatPorPedido orderId={orderId} userType="admin" userId={1} />

      {/* Modal de criação de Proforma */}
      {showProformaPopup && order && (
        <ProformaPopup
          isOpen={showProformaPopup}
          onClose={() => setShowProformaPopup(false)}
          pedido={order}
          onProformaGenerated={async () => {
            setShowProformaPopup(false);
            await fetchOrder();
            toast({
              title: "Proforma gerada com sucesso!",
              description: "A proforma foi salva na aba Documentos do pedido.",
              duration: 4000,
            });
          }}
        />
      )}
    </div>
  )
} 