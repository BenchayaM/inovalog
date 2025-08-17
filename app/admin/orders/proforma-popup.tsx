'use client'

import { useState, useEffect } from "react"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
  DialogDescription,
} from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Label } from "@/components/ui/label"
import { FileText, AlertCircle } from 'lucide-react'
import { useTranslation } from "@/lib/TranslationProvider"
import ProformaPreviewDetailed from "@/app/admin/documents/proforma-preview-detailed"
import ProformaPreviewModel1 from "@/app/admin/documents/proforma-preview-model1"

// Tipos
interface ProformaPopupProps {
  isOpen: boolean
  onClose: () => void
  pedido: any
  onProformaGenerated: (pedidoId: number, proformaData: any, result?: { proformaNumber?: string }) => void
}

interface Exporter {
  id: number
  nome_empresa: string
  endereco: string
  telefone: string
  email: string
  website: string
  logo_url: string
  carimbo_url: string
  nome_contato: string
  cargo_contato: string
  telefone_contato: string
  email_contato: string
  bank_details: {
    informacoes_bancarias?: string
  }
}

interface Incoterm {
  id: number
  codigo: string
  nome: string
}

interface PaymentType {
  id: number
  codigo: string
  nome: string
}

interface ShippingPort {
  id: number
  codigo: string
  nome: string
  pais: string
}

interface DeliveryCondition {
  id: number
  nome: string
  dias_minimo: number
  dias_maximo: number
}

interface PackagingType {
  id: number
  codigo: string
  nome: string
}

export default function ProformaPopup({ isOpen, onClose, pedido, onProformaGenerated }: ProformaPopupProps) {
  const { t } = useTranslation()
  const [step, setStep] = useState(1)
  const [selectedModel, setSelectedModel] = useState<number | null>(null)
  const [formData, setFormData] = useState({
    exporterId: "",
    incotermId: "",
    shippingPortId: "",
    destinationPortId: "",
    paymentTypeId: "",
    deliveryConditionId: "",
    packagingTypeId: "",
    validityDays: "30",
    specialTerms: "",
    currency: "USD",
  })

  // Novo estado para preview detalhado
  const [previewData, setPreviewData] = useState<any | null>(null)
  const [editMode, setEditMode] = useState<null | number>(null) // 1: config, 2: produtos

  // Estados para dados do banco
  const [exporters, setExporters] = useState<Exporter[]>([])
  const [incoterms, setIncoterms] = useState<Incoterm[]>([])
  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([])
  const [shippingPorts, setShippingPorts] = useState<ShippingPort[]>([])
  const [deliveryConditions, setDeliveryConditions] = useState<DeliveryCondition[]>([])
  const [packagingTypes, setPackagingTypes] = useState<PackagingType[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // No ProformaPopup, adicione estados para os itens e serviços editados
  const [editedItems, setEditedItems] = useState<any[]>([])
  const [editedServices, setEditedServices] = useState<any[]>([])
  const [selectedItemIds, setSelectedItemIds] = useState<number[]>([])

  // Carregar dados do banco quando o popup abrir
  useEffect(() => {
    if (isOpen) {
      loadData()
    }
  }, [isOpen])

  // Função para carregar dados do banco
  const loadData = async () => {
    setLoading(true)
    setError(null)
    
    try {
      // Carregar exportadores
      const exportersRes = await fetch('/api/exporters')
      const exportersData = await exportersRes.json()
      setExporters(exportersData.data || [])
      
      // Carregar incoterms
      const incotermsRes = await fetch('/api/incoterms')
      const incotermsData = await incotermsRes.json()
      setIncoterms(incotermsData.data || [])
      
      // Carregar tipos de pagamento
      const paymentTypesRes = await fetch('/api/payment-types')
      const paymentTypesData = await paymentTypesRes.json()
      setPaymentTypes(paymentTypesData.data || [])
      
      // Carregar portos
      const portsRes = await fetch('/api/shipping-ports')
      const portsData = await portsRes.json()
      setShippingPorts(portsData.data || [])
      
      // Carregar condições de entrega
      const deliveryRes = await fetch('/api/delivery-conditions')
      const deliveryData = await deliveryRes.json()
      setDeliveryConditions(deliveryData.data || [])
      
      // Carregar tipos de embalagem
      const packagingRes = await fetch('/api/packaging-types')
      const packagingData = await packagingRes.json()
      setPackagingTypes(packagingData.data || [])
      
      setLoading(false)
    } catch (err) {
      console.error("Erro ao carregar dados:", err)
      setError(t("errorLoadingData"))
      setLoading(false)
    }
  }

  // Função para carregar dados atualizados do pedido (com descontos e serviços)
  const loadOrderData = async () => {
    if (!pedido?.id) return;
    
    try {
      // Carregar dados atualizados do pedido incluindo itens e serviços
      const response = await fetch(`/api/orders/${pedido.id}`)
      if (!response.ok) throw new Error('Falha ao carregar dados do pedido')
      
      const data = await response.json()
      if (data.success) {
        // Atualizar o pedido com dados mais recentes
        const updatedPedido = {
          ...pedido,
          items: data.data.items || [],
          services: data.data.services || [],
          total: data.data.valor_total || pedido.total
        }
        
        // Se estamos no passo 4 (revisão), atualizar os dados para preview
        if (step === 4 && previewData) {
          const exporter = exporters.find((e) => e.id.toString() === formData.exporterId);
          const incoterm = incoterms.find((i) => i.id.toString() === formData.incotermId);
          const paymentType = paymentTypes.find((p) => p.id.toString() === formData.paymentTypeId);
          const deliveryCondition = deliveryConditions.find((d) => d.id.toString() === formData.deliveryConditionId);
          const packagingType = packagingTypes.find((p) => p.id.toString() === formData.packagingTypeId);
          const shippingPort = shippingPorts.find((p) => p.id.toString() === formData.shippingPortId);
          const destinationPort = shippingPorts.find((p) => p.id.toString() === formData.destinationPortId);
          // Montar objeto exportador completo com fallback para nomes alternativos
          const exportadorData = exporter ? { ...exporter } : {};
          console.log('EXPORTADOR DATA PARA PREVIEW:', exportadorData);
          // Montar objeto cliente completo com fallback
          const clienteData = pedido.cliente ? {
            nome: pedido.cliente.nome || pedido.cliente.razao_social || '',
            endereco: pedido.cliente.endereco || pedido.cliente.address || '',
            telefone: pedido.cliente.telefone || pedido.cliente.phone || '',
            email: pedido.cliente.email || '',
            attn: pedido.cliente.nome_contato || '',
            documento: pedido.cliente.documento || '',
            cep: pedido.cliente.cep || '',
            pais: pedido.cliente.pais || '',
            cidade: pedido.cliente.cidade || '',
            estado: pedido.cliente.estado || '',
          } : { nome: '', endereco: '', telefone: '', email: '', attn: '', documento: '', cep: '', pais: '', cidade: '', estado: '' };
          setPreviewData({
            numero: `PREVIEW`,
            dataEmissao: new Date().toLocaleDateString(),
            dataValidade: formData.validityDays + ' dias',
            exportador: {
              nome: exporter?.nome_empresa || '',
              endereco: exporter?.endereco || '',
              telefone: exporter?.telefone || '',
              email: exporter?.email || '',
              website: exporter?.website || '',
              logo: exporter?.logo_url || '',
              logo_url: exporter?.logo_url || '',
              carimbo_url: exporter?.carimbo_url || '',
              cnpj: exporter && 'cnpj' in exporter ? exporter.cnpj : '',
              pais: exporter && 'pais' in exporter ? exporter.pais : '',
              razaoSocial: exporter && 'razaoSocial' in exporter ? exporter.razaoSocial : '',
              bank_details: exporter?.bank_details || {}
            },
            cliente: {
              nome: pedido.cliente.nome || '',
              endereco: pedido.cliente.endereco || '',
              telefone: pedido.cliente.telefone || '',
              email: pedido.cliente.email || '',
              attn: pedido.cliente.nome_contato || '',
              documento: pedido.cliente.documento || '',
              cep: pedido.cliente.cep || '',
              pais: pedido.cliente.pais || '',
              cidade: pedido.cliente.cidade || '',
              estado: pedido.cliente.estado || '',
            },
            configuracao: {
              moeda: formData.currency || 'USD',
              incoterm: incoterm?.codigo || '',
              porto: shippingPort?.nome || '',
              portoEmbarque: shippingPort?.nome || '',
              portoDestino: destinationPort?.nome || '',
              condicaoEntrega: deliveryCondition?.nome || '',
              tipoPagamento: paymentType?.nome || '',
              observacoes: formData.specialTerms || '',
            },
            items: updatedPedido.items?.filter((item: any) => item.incluir_na_proforma !== 0).map((item: any, idx: number) => ({
              ...item,
              itemNo: String(idx + 1),
              nome: item.name || item.nome || item.descricao || '',
              codigo: item.codigo || '',
              ncm: item.ncm || '',
              precoUnitario: Number(item.unitPrice || item.preco_unitario || 0),
              quantidade: Number(item.quantity || item.quantidade || 1),
              valorProforma: item.valorProforma !== undefined && item.valorProforma !== null
                ? Number(item.valorProforma)
                : Number(item.unitPrice || item.preco_unitario || 0),
            })) || [],
            servicos: updatedPedido.services?.map((service: any, idx: number) => ({
              codigo: `S${idx + 1}`,
              descricao: service.name,
              quantidade: Number(service.quantity || 1),
              precoUnitario: Number(service.value || 0),
              total: Number(service.quantity || 1) * Number(service.value || 0),
            })) || [],
            dadosBancarios: exporter && exporter.bank_details ? {
              bankingInformation: exporter.bank_details.informacoes_bancarias || '',
            } : {
              bankingInformation: '',
            },
          });
        }
      }
    } catch (err) {
      console.error("Erro ao carregar dados atualizados do pedido:", err)
    }
  }

  // Resetar o estado quando o popup fechar
  useEffect(() => {
    if (!isOpen) {
      setStep(1)
      setSelectedModel(null)
      setFormData({
        exporterId: "",
        incotermId: "",
        shippingPortId: "",
        destinationPortId: "",
        paymentTypeId: "",
        deliveryConditionId: "",
        packagingTypeId: "",
        validityDays: "30",
        specialTerms: "",
        currency: "USD",
      })
    }
  }, [isOpen])

  // Função para avançar para o próximo passo
  const handleNext = () => {
    if (step === 1 && !selectedModel) return;
    if (step === 2 && !formData.exporterId) return;
    if (step === 3 && (!formData.incotermId || !formData.paymentTypeId)) return;
    if (step === 4) {
      // Carregar dados atualizados do pedido antes de montar o preview
      loadOrderData().then(() => {
        // Montar dados para preview detalhado SOMENTE se todos os dados essenciais estiverem carregados
        if (exporters.find((e) => e.id.toString() === formData.exporterId) && pedido.cliente && pedido.items && pedido.items.length > 0) {
          console.log('formData.exporterId:', formData.exporterId);
          const exporter = exporters.find((e) => String(e.id) === String(formData.exporterId));
          console.log('EXPORTER SELECIONADO:', exporter);
          const incoterm = incoterms.find((i) => i.id.toString() === formData.incotermId);
          const paymentType = paymentTypes.find((p) => p.id.toString() === formData.paymentTypeId);
          const deliveryCondition = deliveryConditions.find((d) => d.id.toString() === formData.deliveryConditionId);
          const packagingType = packagingTypes.find((p) => p.id.toString() === formData.packagingTypeId);
          
          // LOGS DE DEPURAÇÃO PARA PORTOS
          console.log('formData.shippingPortId', formData.shippingPortId);
          console.log('formData.destinationPortId', formData.destinationPortId);
          console.log('shippingPorts', shippingPorts);
          const shippingPort = shippingPorts.find((p) => p.id.toString() === formData.shippingPortId);
          const destinationPort = shippingPorts.find((p) => p.id.toString() === formData.destinationPortId);
          console.log('shippingPort', shippingPort);
          console.log('destinationPort', destinationPort);
          setPreviewData({
            numero: `PREVIEW`,
            dataEmissao: new Date().toLocaleDateString(),
            dataValidade: formData.validityDays + ' dias',
            exportador: {
              nome: exporter?.nome_empresa || '',
              endereco: exporter?.endereco || '',
              telefone: exporter?.telefone || '',
              email: exporter?.email || '',
              website: exporter?.website || '',
              logo: exporter?.logo_url || '',
              logo_url: exporter?.logo_url || '',
              carimbo_url: exporter?.carimbo_url || '',
              cnpj: exporter && 'cnpj' in exporter ? exporter.cnpj : '',
              pais: exporter && 'pais' in exporter ? exporter.pais : '',
              razaoSocial: exporter && 'razaoSocial' in exporter ? exporter.razaoSocial : '',
              bank_details: exporter?.bank_details || {}
            },
            cliente: {
              nome: pedido.cliente.nome || '',
              endereco: pedido.cliente.endereco || '',
              telefone: pedido.cliente.telefone || '',
              email: pedido.cliente.email || '',
              attn: pedido.cliente.nome_contato || '',
              documento: pedido.cliente.documento || '',
              cep: pedido.cliente.cep || '',
              pais: pedido.cliente.pais || '',
              cidade: pedido.cliente.cidade || '',
              estado: pedido.cliente.estado || '',
            },
            configuracao: {
              moeda: formData.currency || 'USD',
              incoterm: incoterm?.codigo || '',
              porto: shippingPort?.nome || '',
              portoEmbarque: shippingPort?.nome || '',
              portoDestino: destinationPort?.nome || '',
              condicaoEntrega: deliveryCondition?.nome || '',
              tipoPagamento: paymentType?.nome || '',
              observacoes: formData.specialTerms || '',
            },
            items: pedido.items.filter((item: any) => item.incluir_na_proforma !== 0).map((item, idx) => ({
              ...item,
              itemNo: String(idx + 1),
              descricao: item.descricao || item.name || '',
              ncm: item.ncm || '',
              precoUnitario: item.valorProforma !== undefined && item.valorProforma !== null
                ? Number(item.valorProforma)
                : Number(item.preco_unitario || item.unitPrice || 0),
              quantidade: Number(item.quantidade || item.quantity || 1),
              valorProforma: item.valorProforma !== undefined && item.valorProforma !== null
                ? Number(item.valorProforma)
                : Number(item.preco_unitario || item.unitPrice || 0),
              name: item.name || item.descricao || '', // Garantir que o campo name esteja presente
            })),
            servicos: pedido.services?.map((service, idx) => ({
              codigo: `S${idx + 1}`,
              descricao: service.name,
              quantidade: Number(service.quantity || 1),
              precoUnitario: Number(service.value || 0),
              total: Number(service.quantity || 1) * Number(service.value || 0),
            })) || [],
            dadosBancarios: {
              bankingInformation: exporter?.bank_details?.informacoes_bancarias || '',
            },
            orderNumber: pedido.numero || pedido.number || '',
            totais: {
              subtotal: 0,
              totalServicos: 0,
              valorTotal: 0,
              pesoTotal: 0,
              cbmTotal: 0,
            }
          });
        } else {
          // Se faltar algum dado essencial, não monta o preview
          setPreviewData(null);
        }
        setStep(5);
      });
    } else {
      setStep(step + 1);
    }
  }

  // Função para voltar ao passo anterior
  const handlePrevious = () => {
    if (step === 5) {
      setStep(4);
      return;
    }
    if (step > 1) {
      setStep(step - 1)
    }
  }

  // Função para confirmar e gerar proforma após preview
  const handleConfirmAndGenerate = async () => {
    console.log("[DEBUG] Iniciando geração da proforma...");
    console.log("[DEBUG] Dados do pedido:", pedido);
    console.log("[DEBUG] Form data:", formData);
    
    // Usar os itens e serviços editados no preview, ou os originais se não foram editados
    // Filtrar apenas itens que devem ser incluídos na proforma
    const allItems = editedItems.length > 0 ? editedItems : (previewData.items || []);
    const finalItems = allItems.filter(item => item.incluir_na_proforma !== 0);
    const finalServices = editedServices.length > 0 ? editedServices : (previewData.servicos || []);
    
    // Ao preparar os itens para envio ao backend na geração da proforma:
    const itemsToSend = finalItems.map(item => ({
      ...item,
      quantidade: Number(item.quantidade || item.quantity || 1), // Garantir que a quantidade seja preservada
      precoUnitario: item.valorProforma !== undefined && item.valorProforma !== null
        ? Number(item.valorProforma)
        : Number(item.unitPrice || item.preco_unitario || 0),
      valorProforma: item.valorProforma !== undefined && item.valorProforma !== null
        ? Number(item.valorProforma)
        : Number(item.unitPrice || item.preco_unitario || 0),
    }));
    
    // Preparar os serviços no formato correto para o backend
    const servicesToSend = finalServices.map(service => ({
      codigo: service.codigo || `S${Math.random().toString(36).substr(2, 9)}`,
      descricao: service.descricao || service.name || 'Service',
      quantidade: Number(service.quantidade || service.quantity || 1),
      precoUnitario: Number(service.precoUnitario || service.value || 0),
      total: Number(service.quantidade || service.quantity || 1) * Number(service.precoUnitario || service.value || 0),
    }));
    
    // Preparar dados da proforma
    const proformaData = {
      ...JSON.parse(JSON.stringify(previewData)), // deep copy fiel de todos os campos do preview
      orderId: pedido.id, // Garante que o campo orderId é enviado
      shippingPortId: formData.shippingPortId,
      destinationPortId: formData.destinationPortId,
      // Garante que os nomes dos portos estejam em configuracao
      configuracao: {
        ...previewData.configuracao,
        portoEmbarque: shippingPorts.find((p) => p.id.toString() === formData.shippingPortId)?.nome || '',
        portoDestino: shippingPorts.find((p) => p.id.toString() === formData.destinationPortId)?.nome || '',
      },
      items: itemsToSend, // Adiciona os itens preparados
      servicos: servicesToSend, // Adiciona os serviços preparados
    };
    
    console.log("[DEBUG] Filtragem de itens:", {
      totalItems: allItems.length,
      itemsIncluidos: finalItems.length,
      itemsExcluidos: allItems.filter(item => item.incluir_na_proforma === 0).map(item => ({
        id: item.id,
        nome: item.name || item.nome,
        incluir_na_proforma: item.incluir_na_proforma
      }))
    });
    
    console.log("[DEBUG] Dados finais enviados para API:", {
      itemsToSend: itemsToSend.map(item => ({
        id: item.id,
        nome: item.name || item.nome,
        incluir_na_proforma: item.incluir_na_proforma
      }))
    });
    
    console.log("[DEBUG] Dados da proforma preparados:", proformaData);
    console.log("[DEBUG] Dados da proforma enviados para o backend:", proformaData);
    
    // Enviar para a API e obter o número da proforma
    try {
      console.log("[DEBUG] Enviando requisição para /api/proforma...");
      const response = await fetch('/api/proforma', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(proformaData),
      });
      
      console.log("[DEBUG] Status da resposta:", response.status);
      const result = await response.json();
      console.log("[DEBUG] Resultado da API:", result);
      
      if (result.success) {
        console.log("[DEBUG] Proforma gerada com sucesso. Número:", result.proformaNumber);
        if (typeof onProformaGenerated === 'function') {
          onProformaGenerated(pedido.id, proformaData, { proformaNumber: result.proformaNumber });
        }
        alert(t('proformaGeneratedSuccessfully'));
      } else {
        console.error("[DEBUG] Erro na API:", result.error);
        alert(`${t('errorGeneratingProforma')}: ${result.error}`);
      }
    } catch (err) {
      console.error("[DEBUG] Erro na requisição:", err);
      alert(t('errorGeneratingProforma'));
    }
  }

  // Funções para editar config/produtos no preview
  const handleEditPreview = (mode: number) => {
    setEditMode(mode);
    if (mode === 1) setStep(3); // Editar config volta para condições
    if (mode === 2) setStep(4); // Editar produtos volta para revisão
  }

  // Renderizar conteúdo com base no passo atual
  const renderStepContent = () => {
    switch (step) {
      case 1:
        return renderModelSelection()
      case 2:
        return renderExporterSelection()
      case 3:
        return renderConditionsSelection()
      case 4:
        return renderReview()
      case 5:
        return renderPreviewStep()
      default:
        return null
    }
  }

  // Passo 1: Seleção do modelo
  const renderModelSelection = () => {
    return (
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-medium">{t("selectProformaModel")}</h3>
          <p className="text-sm text-muted-foreground">{t("chooseModelForProductType")}</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Modelo 1 - Produtos Normais */}
          <Card
            className={`p-4 cursor-pointer border-2 ${
              selectedModel === 1 ? "border-primary" : "border-border"
            } hover:border-primary/70 transition-colors`}
            onClick={() => setSelectedModel(1)}
          >
            <div className="space-y-4">
              <h4 className="font-medium text-center">{t("model1NormalProducts")}</h4>
              <p className="text-sm text-center text-muted-foreground">{t("forMachinesEquipmentTools")}</p>
              
              <div className="bg-muted/50 h-32 flex items-center justify-center rounded-md">
                <p className="text-sm text-muted-foreground">{t("previewModel")} 1</p>
              </div>
              
              <div className="text-xs space-y-1 text-muted-foreground">
                <div className="flex items-center gap-1">
                  <span>•</span>
                  <span>{t("simpleProductList")}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span>•</span>
                  <span>{t("cbmPerUnit")}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span>•</span>
                  <span>{t("quantityAndPrice")}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span>•</span>
                  <span>{t("totalWeight")}</span>
                </div>
              </div>
            </div>
          </Card>

          {/* Modelo 2 - Produtos em m² */}
          <Card
            className={`p-4 cursor-pointer border-2 ${
              selectedModel === 2 ? "border-primary" : "border-border"
            } hover:border-primary/70 transition-colors`}
            onClick={() => setSelectedModel(2)}
          >
            <div className="space-y-4">
              <h4 className="font-medium text-center">{t("model2ProductsInM2")}</h4>
              <p className="text-sm text-center text-muted-foreground">{t("forGlassMirrorsSheets")}</p>
              
              <div className="bg-muted/50 h-32 flex items-center justify-center rounded-md">
                <p className="text-sm text-muted-foreground">{t("previewModel")} 2</p>
              </div>
              
              <div className="text-xs space-y-1 text-muted-foreground">
                <div className="flex items-center gap-1">
                  <span>•</span>
                  <span>{t("dimensionsLWT")}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span>•</span>
                  <span>{t("sheetsAndCrates")}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span>•</span>
                  <span>{t("automaticM2Calculation")}</span>
                </div>
                <div className="flex items-center gap-1">
                  <span>•</span>
                  <span>{t("netGrossWeight")}</span>
                </div>
              </div>
            </div>
          </Card>
        </div>

        {!selectedModel && (
          <div className="flex items-center gap-2 p-2 bg-amber-50 text-amber-800 rounded-md text-sm">
            <AlertCircle className="h-4 w-4" />
            <p>{t("selectModelToContinue")}</p>
          </div>
        )}
      </div>
    )
  }

  // Passo 2: Seleção do exportador
  const renderExporterSelection = () => {
    return (
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-medium">{t("exporter")}</h3>
          <p className="text-sm text-muted-foreground">{t("selectExporterForProforma")}</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : error ? (
          <div className="flex items-center gap-2 p-4 bg-red-50 text-red-800 rounded-md">
            <AlertCircle className="h-5 w-5" />
            <p>{error}</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="exporter">{t("selectExporter")} *</Label>
              <Select
                value={formData.exporterId}
                onValueChange={(value) => setFormData({ ...formData, exporterId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("selectExporter")} />
                </SelectTrigger>
                <SelectContent>
                  {exporters.map((exporter) => (
                    <SelectItem key={exporter.id} value={exporter.id.toString()}>
                      {exporter.nome_empresa}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {formData.exporterId && (
              <div className="bg-muted p-4 rounded-md">
                <h4 className="font-medium mb-2">{t("exporterDetails")}</h4>
                <div className="text-sm space-y-1">
                  <p>
                    <strong>{t("name")}:</strong>{" "}
                    {exporters.find((e) => e.id.toString() === formData.exporterId)?.nome_empresa}
                  </p>
                  {/* Aqui poderiam ser exibidos mais detalhes do exportador */}
                </div>
              </div>
            )}

            {!formData.exporterId && (
              <div className="flex items-center gap-2 p-2 bg-amber-50 text-amber-800 rounded-md text-sm">
                <AlertCircle className="h-4 w-4" />
                <p>{t("selectExporterToContinue")}</p>
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  // Passo 3: Seleção das condições comerciais
  const renderConditionsSelection = () => {
    return (
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-medium">{t("commercialConditions")}</h3>
          <p className="text-sm text-muted-foreground">{t("defineCommercialTerms")}</p>
        </div>

        {loading ? (
          <div className="flex justify-center py-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
          </div>
        ) : error ? (
          <div className="flex items-center gap-2 p-4 bg-red-50 text-red-800 rounded-md">
            <AlertCircle className="h-5 w-5" />
            <p>{error}</p>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="incoterm">{t("incoterm")} *</Label>
                <Select
                  value={formData.incotermId}
                  onValueChange={(value) => setFormData({ ...formData, incotermId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("selectIncoterm")} />
                  </SelectTrigger>
                  <SelectContent>
                    {incoterms.map((incoterm) => (
                      <SelectItem key={incoterm.id} value={incoterm.id.toString()}>
                        {incoterm.codigo} - {incoterm.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="shippingPort">{t("shippingPort")}</Label>
                <Select
                  value={formData.shippingPortId}
                  onValueChange={(value) => setFormData({ ...formData, shippingPortId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("selectPort")} />
                  </SelectTrigger>
                  <SelectContent>
                    {shippingPorts.map((port) => (
                      <SelectItem key={port.id} value={port.id.toString()}>
                        {port.codigo} - {port.nome} ({port.pais})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="destinationPort">{t("destinationPort")}</Label>
                <Select
                  value={formData.destinationPortId}
                  onValueChange={(value) => setFormData({ ...formData, destinationPortId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("selectDestinationPort")} />
                  </SelectTrigger>
                  <SelectContent>
                    {shippingPorts.length > 0 && shippingPorts.map((port) => (
                      <SelectItem key={port.id} value={port.id.toString()}>
                        {port.codigo} - {port.nome} ({port.pais})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {shippingPorts.length === 0 && (
                  <div className="text-sm text-muted-foreground mt-1">{t("noPortsRegistered")}</div>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="paymentType">{t("paymentTerms")} *</Label>
                <Select
                  value={formData.paymentTypeId}
                  onValueChange={(value) => setFormData({ ...formData, paymentTypeId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("selectPaymentTerms")} />
                  </SelectTrigger>
                  <SelectContent>
                    {paymentTypes.map((payment) => (
                      <SelectItem key={payment.id} value={payment.id.toString()}>
                        {payment.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="deliveryCondition">{t("deliveryCondition")}</Label>
                <Select
                  value={formData.deliveryConditionId}
                  onValueChange={(value) => setFormData({ ...formData, deliveryConditionId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("selectDeliveryCondition")} />
                  </SelectTrigger>
                  <SelectContent>
                    {deliveryConditions.map((condition) => (
                      <SelectItem key={condition.id} value={condition.id.toString()}>
                        {condition.nome} ({condition.dias_minimo}-{condition.dias_maximo} {t("days")})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="packagingType">{t("packagingType")}</Label>
                <Select
                  value={formData.packagingTypeId}
                  onValueChange={(value) => setFormData({ ...formData, packagingTypeId: value })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder={t("selectPackagingType")} />
                  </SelectTrigger>
                  <SelectContent>
                    {packagingTypes.map((packaging) => (
                      <SelectItem key={packaging.id} value={packaging.id.toString()}>
                        {packaging.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="validityDays">{t("validityDays")}</Label>
                <Input
                  id="validityDays"
                  type="number"
                  value={formData.validityDays}
                  onChange={(e) => setFormData({ ...formData, validityDays: e.target.value })}
                  min="1"
                  max="90"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="specialTerms">{t("specialTerms")}</Label>
              <Textarea
                id="specialTerms"
                value={formData.specialTerms}
                onChange={(e) => setFormData({ ...formData, specialTerms: e.target.value })}
                placeholder={t("enterSpecialTerms")}
                rows={3}
              />
            </div>

            {(!formData.incotermId || !formData.paymentTypeId) && (
              <div className="flex items-center gap-2 p-2 bg-amber-50 text-amber-800 rounded-md text-sm">
                <AlertCircle className="h-4 w-4" />
                <p>{t("fillRequiredFieldsToContinue")}</p>
              </div>
            )}
          </div>
        )}
      </div>
    )
  }

  // Passo 4: Revisão
  const renderReview = () => {
    if (!pedido) return null

    return (
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-medium">{t("reviewProforma")}</h3>
          <p className="text-sm text-muted-foreground">{t("reviewBeforeGeneration")}</p>
        </div>

        <div className="space-y-4">
          <div className="bg-muted p-4 rounded-md">
            <h4 className="font-medium mb-2">{t("orderDetails")}</h4>
            <div className="text-sm space-y-1">
              <p>
                <strong>{t("orderNumber")}:</strong> {pedido.numero || pedido.number}
              </p>
              <p>
                <strong>{t("client")}:</strong> {pedido.clientName || pedido.cliente_nome || pedido.cliente?.nome || "-"}
              </p>
              <p>
                <strong>{t("items")}:</strong> {pedido.items?.length || 0}
              </p>
              <p>
                <strong>{t("total")}:</strong> {pedido.total}
              </p>
            </div>
          </div>

          <div className="bg-muted p-4 rounded-md">
            <h4 className="font-medium mb-2">{t("proformaSettings")}</h4>
            <div className="text-sm space-y-1">
              <p>
                <strong>{t("model")}:</strong> {selectedModel === 1 ? t("model1NormalProducts") : t("model2ProductsInM2")}
              </p>
              <p>
                <strong>{t("exporter")}:</strong>{" "}
                {exporters.find((e) => e.id.toString() === formData.exporterId)?.nome_empresa}
              </p>
              <p>
                <strong>{t("incoterm")}:</strong>{" "}
                {incoterms.find((i) => i.id.toString() === formData.incotermId)?.codigo}
              </p>
              <p>
                <strong>{t("paymentTerms")}:</strong>{" "}
                {paymentTypes.find((p) => p.id.toString() === formData.paymentTypeId)?.nome}
              </p>
              {formData.deliveryConditionId && (
                <p>
                  <strong>{t("deliveryCondition")}:</strong>{" "}
                  {deliveryConditions.find((d) => d.id.toString() === formData.deliveryConditionId)?.nome}
                </p>
              )}
              <p>
                <strong>{t("validity")}:</strong> {formData.validityDays} {t("days")}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 p-4 bg-blue-50 text-blue-800 rounded-md">
            <FileText className="h-5 w-5" />
            <p>{t("readyToGenerateProforma")}</p>
          </div>
        </div>
      </div>
    )
  }

  // Novo passo: preview detalhado
  const renderPreviewStep = () => {
    if (!previewData) return null;
    if (selectedModel === 1) {
      return (
        <div className="space-y-6">
          {/* Container A4 com proporções corretas */}
          <div 
            className="bg-white border rounded-lg mx-auto shadow-lg"
            style={{
              width: '210mm',
              height: '297mm',
              maxWidth: '100%',
              maxHeight: '80vh',
              aspectRatio: '1/1.414',
              overflow: 'auto',
              padding: '20px',
              boxSizing: 'border-box'
            }}
          >
            <ProformaPreviewModel1 proformaData={previewData} isPopup={true} />
          </div>
        </div>
      );
    }
    return (
      <div className="space-y-6">
        {/* Container A4 com proporções corretas */}
        <div 
          className="bg-white border rounded-lg mx-auto shadow-lg"
          style={{
            width: '210mm',
            height: '297mm',
            maxWidth: '100%',
            maxHeight: '80vh',
            aspectRatio: '1/1.414',
            overflow: 'auto',
            padding: '20px',
            boxSizing: 'border-box'
          }}
        >
          <ProformaPreviewDetailed
            proformaData={previewData}
            shippingPorts={shippingPorts}
            onEdit={handleEditPreview}
            showEditButtons={true}
            onItemsChange={setEditedItems}
            onServicesChange={setEditedServices}
            cleanPreview={false}
          />
        </div>
      </div>
    );
  }

  // Renderizar indicadores de passo
  const renderStepIndicators = () => {
    const steps = [
      { number: 1, label: t("model") },
      { number: 2, label: t("exporter") },
      { number: 3, label: t("conditions") },
      { number: 4, label: t("review") },
      { number: 5, label: t("preview") },
    ]

    return (
      <div className="flex justify-center mb-6">
        <div className="flex items-center">
          {steps.map((s, index) => (
            <div key={s.number} className="flex items-center">
              <div
                className={`flex items-center justify-center w-8 h-8 rounded-full ${
                  step >= s.number ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}
              >
                {s.number}
              </div>
              <div className="text-xs text-muted-foreground mx-1">{s.label}</div>
              {index < steps.length - 1 && (
                <div
                  className={`w-8 h-0.5 ${step > s.number ? "bg-primary" : "bg-muted"}`}
                ></div>
              )}
            </div>
          ))}
        </div>
      </div>
    )
  }

  useEffect(() => {
    if (pedido && pedido.items) {
      // Filtrar apenas itens que devem ser incluídos na proforma
      const itemsToInclude = pedido.items.filter((item: any) => item.incluir_na_proforma !== 0);
      setEditedItems(itemsToInclude);
      setEditedServices(pedido.services || []);
      setSelectedItemIds(itemsToInclude.map((item: any) => item.id));
      
      console.log("[DEBUG] Carregamento de itens do pedido:", {
        totalItems: pedido.items.length,
        itemsIncluidos: itemsToInclude.length,
        itemsExcluidos: pedido.items.filter((item: any) => item.incluir_na_proforma === 0).map((item: any) => ({
          id: item.id,
          nome: item.name || item.nome,
          incluir_na_proforma: item.incluir_na_proforma
        }))
      });
    }
  }, [pedido]);

  if (!isOpen || !pedido) return null

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-[95vw] w-[1400px] min-w-[1000px] max-h-[95vh] overflow-y-auto overflow-x-auto">
        <DialogHeader>
          <DialogTitle>
            {t("generateProformaInvoice")} - {t("order")} {pedido.numero || pedido.number}
          </DialogTitle>
          <DialogDescription>
            {t("configureAndGenerateProformaDescription")}
          </DialogDescription>
        </DialogHeader>

        {renderStepIndicators()}
        {renderStepContent()}

        <DialogFooter className="flex justify-between">
          <div>
            {step > 1 && (
              <Button variant="outline" onClick={handlePrevious}>
                {t("previous")}
              </Button>
            )}
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={onClose}>
              {t("cancel")}
            </Button>
            <Button
              onClick={step < 5 ? handleNext : handleConfirmAndGenerate}
              disabled={(step === 1 && !selectedModel) || (step === 2 && !formData.exporterId)}
            >
              {step < 5 ? t("next") : t("generateProforma")}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
