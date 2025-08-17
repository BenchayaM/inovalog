"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Switch } from "@/components/ui/switch"
import {
  Search,
  Plus,
  Edit,
  Trash2,
  ArrowLeft,
  Users,
  Phone,
  Mail,
  MapPin,
  Building,
  CreditCard,
  FileText,
  Loader2,
  Eye,
} from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"
import Link from "next/link"

// Interface para tipagem dos clientes
interface Customer {
  id: number
  nome: string
  tipo: string
  documento?: string
  email?: string
  telefone?: string
  endereco?: string
  cidade?: string
  estado?: string
  pais: string
  nome_contato?: string
  cargo_contato?: string
  status: string
  limite_credito?: number
  moeda_preferida?: string
  login?: string
  created_at?: string
  ativo: number
}

// Interface para as regras de desconto
interface DiscountRule {
  id?: number
  categoria: string
  tipo: "desconto" | "acrescimo"
  percentual: number
  observacao: string
}

export default function CustomersPage() {
  const { t, currentLanguage } = useTranslation()
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState("all")
  const [typeFilter, setTypeFilter] = useState("all")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null)
  const [isLoadingCustomers, setIsLoadingCustomers] = useState(false)
  const [customers, setCustomers] = useState<Customer[]>([])

  const [discountRules, setDiscountRules] = useState<DiscountRule[]>([])
  const [newDiscountRule, setNewDiscountRule] = useState({
    categoria: "",
    tipo: "desconto" as "desconto" | "acrescimo",
    percentual: 0,
    observacao: "",
  })
  const [categories, setCategories] = useState<Array<{id: number, nome: string}>>([])

  const [formData, setFormData] = useState({
    nome: "",
    tipo: "empresa",
    documento: "",
    pais: "",
    estado: "",
    cidade: "",
    endereco: "",
    cep: "",
    telefone: "",
    email: "",
    website: "",
    nome_contato: "",
    cargo_contato: "",
    telefone_contato: "",
    email_contato: "",
    limite_credito: 0,
    moeda_preferida: "USD",
    observacoes: "",
    login: "",
    senha: "",
    confirmar_senha: "",
    status: "ativo",
  })

  const [isLoading, setIsLoading] = useState(false)
  const [message, setMessage] = useState({ type: "", text: "" })

  const [page, setPage] = useState(1)
  const [limit, setLimit] = useState(20)
  const [totalPages, setTotalPages] = useState(1)
  const [totalCustomers, setTotalCustomers] = useState(0)

  const [allPorts, setAllPorts] = useState<any[]>([]);
  const [selectedPorts, setSelectedPorts] = useState<number[]>([]);

  const [isEditingLogin, setIsEditingLogin] = useState(false);

  // Carregar clientes ao montar o componente e quando mudar a página
  useEffect(() => {
    fetchCustomers()
  }, [page, limit])

  // Carregar categorias ao montar o componente
  useEffect(() => {
    fetchCategories()
  }, [])

  // Carregar todos os portos disponíveis
  useEffect(() => {
    fetch('/api/shipping-ports')
      .then(res => res.json())
      .then(data => setAllPorts(data.data || []));
  }, []);

  // Carregar os portos do cliente em edição
  useEffect(() => {
    if (editingCustomer && editingCustomer.id) {
      fetch(`/api/customers/${editingCustomer.id}/ports`)
        .then(res => res.json())
        .then(data => setSelectedPorts((data.data || []).map((p: any) => p.id)));
    } else {
      setSelectedPorts([]);
    }
  }, [editingCustomer]);

  // Função para buscar clientes paginados
  const fetchCategories = async () => {
    try {
      console.log('🔍 Buscando categorias...')
      const response = await fetch('/api/product-categories')
      const data = await response.json()
      console.log('📦 Resposta da API:', data)
      
      if (data.success) {
        // Extrair apenas as categorias principais (sem grupos e subgrupos)
        const categoriasPrincipais = (data.data || []).map((cat: any) => ({
          id: cat.id,
          nome: cat.nome
        }))
        console.log('✅ Categorias extraídas:', categoriasPrincipais)
        setCategories(categoriasPrincipais)
      } else {
        console.error('❌ Erro na API:', data.error)
      }
    } catch (error) {
      console.error('❌ Erro ao buscar categorias:', error)
    }
  }

  const fetchCustomers = async () => {
    setIsLoadingCustomers(true)
    try {
      const response = await fetch(`/api/customers?page=${page}&limit=${limit}`)
      const result = await response.json()

      if (result.success && Array.isArray(result.data)) {
        setCustomers(result.data)
        setTotalPages(result.totalPages || 1)
        setTotalCustomers(result.total || 0)
      } else {
        console.error("Erro ao buscar clientes:", result.error || "Formato de resposta inválido")
        setCustomers([])
        setTotalPages(1)
        setTotalCustomers(0)
      }
    } catch (error) {
      console.error("Erro ao buscar clientes:", error)
      setCustomers([])
      setTotalPages(1)
      setTotalCustomers(0)
    } finally {
      setIsLoadingCustomers(false)
    }
  }

  const statusOptions = [
    { value: "all", label: t("allStatus") },
    { value: "ativo", label: t("active") },
    { value: "pendente", label: t("pending") },
    { value: "inativo", label: t("inactive") },
    { value: "bloqueado", label: t("blocked") },
  ]

  const typeOptions = [
    { value: "all", label: t("allTypes") },
    { value: "empresa", label: t("company") },
    { value: "pessoa_fisica", label: t("individual") },
  ]

  const filteredCustomers = customers.filter((customer) => {
    const matchesSearch =
      customer.nome?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.nome_contato?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.pais?.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesStatus = statusFilter === "all" || customer.status === statusFilter
    const matchesType = typeFilter === "all" || customer.tipo === typeFilter

    return matchesSearch && matchesStatus && matchesType
  })

  const getStatusBadge = (status: string) => {
    const colors = {
      ativo: "bg-green-100 text-green-800",
      pendente: "bg-yellow-100 text-yellow-800",
      inativo: "bg-gray-100 text-gray-800",
      bloqueado: "bg-red-100 text-red-800",
    }

    const labels = {
      ativo: currentLanguage === "en-US" ? "Active" : "Ativo",
      pendente: currentLanguage === "en-US" ? "Pending" : "Pendente",
      inativo: currentLanguage === "en-US" ? "Inactive" : "Inativo",
      bloqueado: currentLanguage === "en-US" ? "Blocked" : "Bloqueado",
    }

    return <Badge className={colors[status] || colors.inativo}>{labels[status] || status}</Badge>
  }

  const getTypeBadge = (tipo: string) => {
    const colors = {
      empresa: "bg-blue-100 text-blue-800",
      pessoa_fisica: "bg-purple-100 text-purple-800",
    }

    const labels = {
      empresa: currentLanguage === "en-US" ? "Company" : "Empresa",
      pessoa_fisica: currentLanguage === "en-US" ? "Individual" : "Pessoa Física",
    }

    return (
      <Badge variant="outline" className={colors[tipo]}>
        {labels[tipo] || tipo}
      </Badge>
    )
  }

  const handleSaveCustomer = async () => {
    setIsLoading(true)
    setMessage({ type: "", text: "" })

    try {
      // Validações
      if (!formData.nome || !formData.pais) {
        setMessage({ type: "error", text: "Nome e país são obrigatórios" })
        setIsLoading(false)
        return
      }

      if (formData.senha && formData.senha !== formData.confirmar_senha) {
        setMessage({ type: "error", text: "Senhas não coincidem" })
        setIsLoading(false)
        return
      }

      // Não enviar senha se estiver vazia (para não alterar a senha existente)
      const { senha, confirmar_senha, ...formDataWithoutPassword } = formData;
      console.log('🔍 Senha no formulário:', senha ? 'Preenchida' : 'Vazia');
      console.log('🔍 Confirmar senha no formulário:', confirmar_senha ? 'Preenchida' : 'Vazia');
      console.log('🔍 Senhas coincidem:', senha === confirmar_senha);
      
      const dataToSend = { 
        ...formDataWithoutPassword, 
        ...(senha && senha.length > 0 ? { senha } : {}),
        discountRules, 
        selectedPorts 
      };
      
      console.log('📤 Dados sendo enviados para a API:', dataToSend);
      let response, result;
      if (editingCustomer && editingCustomer.id) {
        // Edição: PUT
        response = await fetch(`/api/customers/${editingCustomer.id}`, {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(dataToSend),
        });
      } else {
        // Cadastro: POST
        response = await fetch("/api/customers", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(dataToSend),
        });
      }
      result = await response.json();
      
      console.log('📤 Resposta da API de salvamento:', result);

      if (result.success) {
        setMessage({ type: "success", text: editingCustomer ? "Cliente atualizado com sucesso!" : "Cliente criado com sucesso!" })
        // Limpar formulário
        setFormData({
          nome: "",
          tipo: "empresa",
          documento: "",
          pais: "",
          estado: "",
          cidade: "",
          endereco: "",
          cep: "",
          telefone: "",
          email: "",
          website: "",
          nome_contato: "",
          cargo_contato: "",
          telefone_contato: "",
          email_contato: "",
          limite_credito: 0,
          moeda_preferida: "USD",
          observacoes: "",
          login: "",
          senha: "",
          confirmar_senha: "",
          status: "ativo",
        })
        setEditingCustomer(null);
        setSelectedPorts([]);
        // Atualizar lista de clientes
        await fetchCustomers()
        // Fechar o diálogo após 2 segundos
        setTimeout(() => {
          setIsDialogOpen(false)
          setMessage({ type: "", text: "" })
        }, 2000)
      } else {
        setMessage({ type: "error", text: result.error || (editingCustomer ? "Erro ao atualizar cliente" : "Erro ao criar cliente") })
      }
    } catch (error) {
      console.error("Erro:", error)
      setMessage({ type: "error", text: "Erro de conexão" })
    } finally {
      setIsLoading(false)
    }
  }

  const handleDeleteCustomer = async (customerId: number) => {
    if (!confirm(t("confirm_delete_customer"))) {
      return;
    }

    setMessage({ type: "", text: "" });

    try {
      const response = await fetch(`/api/customers/${customerId}`, {
        method: "DELETE",
      });

      const result = await response.json();

      if (result.success) {
        setMessage({ type: "success", text: t("customer_deleted_successfully") });
        // Atualiza a lista de clientes removendo o que foi deletado
        setCustomers((prev) => prev.filter((c) => c.id !== customerId));
      } else {
        setMessage({ type: "error", text: result.message || t("error_deleting_customer") });
      }
    } catch (error) {
      setMessage({ type: "error", text: t("error_connecting_to_server") });
    }
  };

  const handleStatusToggle = async (customer: Customer, newActiveState: boolean) => {
    const newStatus = newActiveState ? 'ativo' : 'inativo';
    const newAtivo = newActiveState ? 1 : 0;

    console.log('🔄 Alterando status do cliente:', {
      id: customer.id,
      nome: customer.nome,
      ativoAtual: customer.ativo,
      novoAtivo: newAtivo,
      statusAtual: customer.status,
      novoStatus: newStatus
    });

    // Atualiza a UI otimisticamente
    setCustomers(prev => 
      prev.map(c => c.id === customer.id ? { ...c, ativo: newAtivo, status: newStatus } : c)
    );

    try {
      const response = await fetch(`/api/customers/${customer.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ativo: newAtivo, status: newStatus }),
      });
      const result = await response.json();
      
      console.log('📤 Resposta da API:', result);
      
      if (!result.success) {
        // Reverte em caso de erro
        setCustomers(prev => 
          prev.map(c => c.id === customer.id ? { ...c, ativo: customer.ativo, status: customer.status } : c)
        );
        setMessage({ type: "error", text: `Falha ao atualizar: ${result.message}` });
      } else {
        setMessage({ type: "success", text: "Status atualizado com sucesso!" });
        // Recarregar a lista para garantir sincronização
        await fetchCustomers();
      }
    } catch (error) {
      console.error('❌ Erro ao atualizar status:', error);
      // Reverte em caso de erro
      setCustomers(prev => 
        prev.map(c => c.id === customer.id ? { ...c, ativo: customer.ativo, status: customer.status } : c)
      );
      setMessage({ type: "error", text: "Erro de conexão." });
    }
  };

  return (
    <div className="container mx-auto py-10 px-6">
      <div className="flex justify-between items-center mb-6">
        <div className="flex items-center gap-4">
          <Link href="/admin/register" passHref>
            <Button variant="outline" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">{currentLanguage === 'en-US' ? 'Customers' : 'Clientes'}</h1>
            <p className="text-muted-foreground">{currentLanguage === 'en-US' ? 'Manage your customers and information.' : 'Gerencie seus clientes e informações.'}</p>
          </div>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => setEditingCustomer(null)}>
              <Plus className="mr-2 h-4 w-4" /> {currentLanguage === 'en-US' ? 'New Customer' : 'Novo Cliente'}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingCustomer ? (currentLanguage === 'en-US' ? 'Edit Customer' : 'Editar Cliente') : (currentLanguage === 'en-US' ? 'New Customer' : 'Novo Cliente')}</DialogTitle>
              <DialogDescription>{currentLanguage === 'en-US' ? 'Fill in the customer information below.' : 'Preencha as informações do cliente abaixo.'}</DialogDescription>
            </DialogHeader>

            {/* Bloco: Informações Básicas */}
            <section className="mb-8">
              <h3 className="text-lg font-semibold mb-4">{currentLanguage === 'en-US' ? 'Basic Info' : 'Informações Básicas'}</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="tipo">{currentLanguage === 'en-US' ? 'Customer Type' : 'Tipo de Cliente'} *</Label>
                  <Select value={formData.tipo} onValueChange={(value) => setFormData({ ...formData, tipo: value })}>
                    <SelectTrigger><SelectValue placeholder={currentLanguage === 'en-US' ? 'Select type' : 'Selecione o tipo'} /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="empresa">{currentLanguage === 'en-US' ? 'Company' : 'Empresa'}</SelectItem>
                      <SelectItem value="pessoa_fisica">{currentLanguage === 'en-US' ? 'Individual' : 'Pessoa Física'}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="status">Status *</Label>
                  <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                    <SelectTrigger><SelectValue placeholder={currentLanguage === 'en-US' ? 'Select status' : 'Selecione o status'} /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ativo">{currentLanguage === 'en-US' ? 'Active' : 'Ativo'}</SelectItem>
                      <SelectItem value="pendente">{currentLanguage === 'en-US' ? 'Pending' : 'Pendente'}</SelectItem>
                      <SelectItem value="inativo">{currentLanguage === 'en-US' ? 'Inactive' : 'Inativo'}</SelectItem>
                      <SelectItem value="bloqueado">{currentLanguage === 'en-US' ? 'Blocked' : 'Bloqueado'}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="nome">{currentLanguage === 'en-US' ? 'Full Name / Company Name' : 'Nome Completo / Razão Social'} *</Label>
                <Input id="nome" value={formData.nome} onChange={(e) => setFormData({ ...formData, nome: e.target.value })} placeholder="Global Tech Solutions" />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="cnpj">{currentLanguage === 'en-US' ? 'Tax ID / CPF / CNPJ' : 'CPF / CNPJ'} *</Label>
                  <Input id="cnpj" value={formData.documento} onChange={(e) => setFormData({ ...formData, documento: e.target.value })} placeholder="12.345.678/0001-90"/>
                </div>
                <div>
                  <Label htmlFor="pais">{currentLanguage === 'en-US' ? 'Country' : 'País'} *</Label>
                  <Input id="pais" value={formData.pais} onChange={(e) => setFormData({ ...formData, pais: e.target.value })} placeholder="Brasil"/>
                </div>
              </div>
              {/* Campo multi-select de portos de destino */}
              <div className="mt-6 mb-2">
                <Label className="block font-medium mb-2">Portos de Destino</Label>
                <select
                  multiple
                  className="w-full border rounded p-2"
                  value={selectedPorts.map(String)}
                  onChange={e => {
                    const options = Array.from(e.target.selectedOptions);
                    setSelectedPorts(options.map(opt => Number(opt.value)));
                  }}
                >
                  {allPorts.filter((port: any) => port.ativo).map((port: any) => (
                    <option key={port.id} value={port.id}>
                      {port.nome} - {port.cidade} ({port.pais})
                    </option>
                  ))}
                </select>
                <small className="text-muted-foreground">Segure Ctrl (Windows) ou Command (Mac) para selecionar múltiplos portos.</small>
              </div>
            </section>

            {/* Bloco: Contato */}
            <section className="mb-8">
              <h3 className="text-lg font-semibold mb-4">{currentLanguage === 'en-US' ? 'Contact' : 'Contato'}</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input id="email" type="email" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} placeholder="contato@empresa.com"/>
                </div>
                <div>
                  <Label htmlFor="telefone">{currentLanguage === 'en-US' ? 'Phone' : 'Telefone'} *</Label>
                  <Input id="telefone" value={formData.telefone} onChange={(e) => setFormData({ ...formData, telefone: e.target.value })} placeholder="+55 11 99999-9999"/>
                </div>
              </div>
              <div>
                <Label htmlFor="endereco">{currentLanguage === 'en-US' ? 'Address' : 'Endereço'} *</Label>
                <Textarea id="endereco" value={formData.endereco} onChange={(e) => setFormData({ ...formData, endereco: e.target.value })} placeholder="Av. Principal, 123, Sala 4B" rows={2}/>
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label htmlFor="cidade">{currentLanguage === 'en-US' ? 'City' : 'Cidade'} *</Label>
                  <Input id="cidade" value={formData.cidade} onChange={(e) => setFormData({ ...formData, cidade: e.target.value })} placeholder="São Paulo"/>
                </div>
                <div>
                  <Label htmlFor="estado">{currentLanguage === 'en-US' ? 'State' : 'Estado'}</Label>
                  <Input id="estado" value={formData.estado} onChange={(e) => setFormData({ ...formData, estado: e.target.value })} placeholder="SP"/>
                </div>
                <div>
                  <Label htmlFor="cep">{currentLanguage === 'en-US' ? 'Zip/Postal Code' : 'CEP'}</Label>
                  <Input id="cep" value={formData.cep} onChange={(e) => setFormData({ ...formData, cep: e.target.value })} placeholder="01000-000"/>
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="contato_principal">{currentLanguage === 'en-US' ? 'Main Contact' : 'Contato Principal'}</Label>
                  <Input id="contato_principal" value={formData.nome_contato} onChange={(e) => setFormData({ ...formData, nome_contato: e.target.value })} placeholder="João da Silva"/>
                </div>
                <div>
                  <Label htmlFor="cargo_contato">{currentLanguage === 'en-US' ? 'Position' : 'Cargo'}</Label>
                  <Input id="cargo_contato" value={formData.cargo_contato} onChange={(e) => setFormData({ ...formData, cargo_contato: e.target.value })} placeholder="Gerente de Compras"/>
                </div>
              </div>
            </section>

            {/* Bloco: Acesso ao Sistema */}
            <section className="mb-8">
              <h3 className="text-lg font-semibold mb-4">{currentLanguage === 'en-US' ? 'System Access' : 'Acesso ao Sistema'}</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="login">{currentLanguage === 'en-US' ? 'Login Username' : 'Usuário de Login'} *</Label>
                  <Input
                    id="login"
                    value={formData.login}
                    onChange={e => setFormData({ ...formData, login: e.target.value })}
                    placeholder="usuario.cliente"
                    autoComplete="username"
                  />
                  <p className="text-xs text-muted-foreground mt-1">{currentLanguage === 'en-US' ? 'This will be the username for system access.' : 'Este será o nome de usuário para acesso ao sistema.'}</p>
                </div>
                <div>
                  <Label htmlFor="senha">{currentLanguage === 'en-US' ? 'Password' : 'Senha'} *</Label>
                  <Input id="senha" type="password" value={formData.senha} onChange={(e) => setFormData({ ...formData, senha: e.target.value })} placeholder="••••••••" autoComplete="new-password"/>
                  <p className="text-xs text-muted-foreground mt-1">{currentLanguage === 'en-US' ? 'Minimum 8 characters, with letters and numbers.' : 'Mínimo de 8 caracteres, com letras e números.'}</p>
                </div>
              </div>
              <div>
                <Label htmlFor="confirmar_senha">{currentLanguage === 'en-US' ? 'Confirm Password' : 'Confirmar Senha'} *</Label>
                <Input id="confirmar_senha" type="password" value={formData.confirmar_senha} onChange={(e) => setFormData({ ...formData, confirmar_senha: e.target.value })} placeholder="••••••••" autoComplete="new-password"/>
              </div>
              <div className="bg-blue-50 p-4 rounded-lg">
                <h4 className="font-medium text-blue-900 mb-2">{currentLanguage === 'en-US' ? 'System Access Information' : 'Informações de Acesso ao Sistema'}</h4>
                <ul className="text-sm text-blue-800 space-y-1">
                  <li>• {currentLanguage === 'en-US' ? 'The customer will be able to access the system via the' : 'O cliente poderá acessar o sistema pela tela de'} <strong>/login</strong>.</li>
                  <li>• {currentLanguage === 'en-US' ? 'Available features: view orders, quotes, and documents.' : 'Funcionalidades disponíveis: visualização de pedidos, cotações e documentos.'}</li>
                  <li>• {currentLanguage === 'en-US' ? 'The password can be changed by the customer in their profile.' : 'A senha pode ser alterada pelo cliente em seu perfil.'}</li>
                </ul>
              </div>
            </section>

            {/* Bloco: Comercial */}
            <section className="mb-8">
              <h3 className="text-lg font-semibold mb-4">{currentLanguage === 'en-US' ? 'Commercial' : 'Comercial'}</h3>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="credito_limite">{currentLanguage === 'en-US' ? 'Credit Limit' : 'Limite de Crédito'}</Label>
                  <Input id="credito_limite" type="number" step="0.01" value={formData.limite_credito} onChange={(e) => setFormData({ ...formData, limite_credito: Number(e.target.value) })} placeholder="50000.00"/>
                </div>
                <div>
                  <Label htmlFor="moeda_preferida">{currentLanguage === 'en-US' ? 'Preferred Currency' : 'Moeda Preferencial'}</Label>
                  <Select value={formData.moeda_preferida} onValueChange={(value) => setFormData({ ...formData, moeda_preferida: value })}>
                    <SelectTrigger><SelectValue placeholder={currentLanguage === 'en-US' ? 'Select currency' : 'Selecione a moeda'} /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="USD">USD - {currentLanguage === 'en-US' ? 'US Dollar' : 'Dólar Americano'}</SelectItem>
                      <SelectItem value="EUR">EUR - Euro</SelectItem>
                      <SelectItem value="BRL">BRL - {currentLanguage === 'en-US' ? 'Brazilian Real' : 'Real Brasileiro'}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div>
                <Label htmlFor="observacoes">{currentLanguage === 'en-US' ? 'Notes' : 'Observações'}</Label>
                <Textarea id="observacoes" value={formData.observacoes} onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })} placeholder={currentLanguage === 'en-US' ? 'Internal notes about the customer, special conditions, etc.' : 'Notas internas sobre o cliente, condições especiais, etc.'} rows={3}/>
              </div>
              <div className="mt-6">
                <Label className="font-semibold">{currentLanguage === 'en-US' ? 'Discount/Increase Rules' : 'Regras de Desconto/Acréscimo'}</Label>
                <Table className="mt-2">
                  <TableHeader>
                    <TableRow>
                      <TableHead>{currentLanguage === 'en-US' ? 'Category' : 'Categoria'}</TableHead>
                      <TableHead>{currentLanguage === 'en-US' ? 'Type' : 'Tipo'}</TableHead>
                      <TableHead>{currentLanguage === 'en-US' ? 'Percent' : 'Percentual (%)'}</TableHead>
                      <TableHead>{currentLanguage === 'en-US' ? 'Notes' : 'Observação'}</TableHead>
                      <TableHead></TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {discountRules.map((rule, idx) => (
                      <TableRow key={idx}>
                        <TableCell>
                          <Select value={rule.categoria} onValueChange={v => {
                            const newRules = [...discountRules];
                            newRules[idx].categoria = v;
                            setDiscountRules(newRules);
                          }}>
                            <SelectTrigger>
                              <SelectValue placeholder={currentLanguage === 'en-US' ? 'Select Category' : 'Selecionar Categoria'} />
                            </SelectTrigger>
                            <SelectContent>
                              {console.log('🎯 Renderizando dropdown com categorias:', categories)}
                              {categories.map((category) => (
                                <SelectItem key={category.id} value={category.nome}>
                                  {category.nome}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Select value={rule.tipo} onValueChange={v => {
                            const newRules = [...discountRules];
                            newRules[idx].tipo = v as 'desconto' | 'acrescimo';
                            setDiscountRules(newRules);
                          }}>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                            <SelectContent>
                              <SelectItem value="desconto">{currentLanguage === 'en-US' ? 'Discount' : 'Desconto'}</SelectItem>
                              <SelectItem value="acrescimo">{currentLanguage === 'en-US' ? 'Increase' : 'Acréscimo'}</SelectItem>
                            </SelectContent>
                          </Select>
                        </TableCell>
                        <TableCell>
                          <Input type="number" value={rule.percentual} onChange={e => {
                            const newRules = [...discountRules];
                            newRules[idx].percentual = Number(e.target.value);
                            setDiscountRules(newRules);
                          }} placeholder="0" min={-100} max={100} />
                        </TableCell>
                        <TableCell>
                          <Input value={rule.observacao} onChange={e => {
                            const newRules = [...discountRules];
                            newRules[idx].observacao = e.target.value;
                            setDiscountRules(newRules);
                          }} placeholder={currentLanguage === 'en-US' ? 'Notes' : 'Observação'} />
                        </TableCell>
                        <TableCell>
                          <Button variant="ghost" size="icon" onClick={() => setDiscountRules(discountRules.filter((_, i) => i !== idx))}><Trash2 className="h-4 w-4 text-red-500" /></Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                <Button variant="outline" size="sm" className="mt-2" onClick={() => setDiscountRules([...discountRules, { categoria: '', tipo: 'desconto', percentual: 0, observacao: '' }])}>
                  <Plus className="h-4 w-4 mr-1" /> {currentLanguage === 'en-US' ? 'Add Rule' : 'Adicionar Regra'}
                </Button>
              </div>
            </section>

            {message.text && (
              <div className={`mt-4 p-2 rounded-md text-sm ${message.type === 'error' ? 'bg-red-100 text-red-700' : 'bg-green-100 text-green-700'}`}>
                {message.text}
              </div>
            )}

            <DialogFooter className="pt-6">
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>{currentLanguage === 'en-US' ? 'Cancel' : 'Cancelar'}</Button>
              <Button onClick={handleSaveCustomer} disabled={isLoading}>
                {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {currentLanguage === 'en-US' ? 'Save Customer' : 'Salvar Cliente'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="mb-6">
        <CardHeader>
          <CardTitle>{currentLanguage === 'en-US' ? 'Filters' : 'Filtros'}</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap items-end gap-4">
          <div className="flex-grow">
            <Label htmlFor="search">{currentLanguage === 'en-US' ? 'Search by name, email, etc.' : 'Buscar por nome, email, etc.'}</Label>
            <Input
              id="search"
              placeholder={currentLanguage === 'en-US' ? 'Search...' : 'Buscar...'}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="mt-1"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder={currentLanguage === 'en-US' ? 'Status' : 'Status'} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{currentLanguage === 'en-US' ? 'All Status' : 'Todos os Status'}</SelectItem>
              <SelectItem value="ativo">{currentLanguage === 'en-US' ? 'Active' : 'Ativo'}</SelectItem>
              <SelectItem value="pendente">{currentLanguage === 'en-US' ? 'Pending' : 'Pendente'}</SelectItem>
              <SelectItem value="inativo">{currentLanguage === 'en-US' ? 'Inactive' : 'Inativo'}</SelectItem>
              <SelectItem value="bloqueado">{currentLanguage === 'en-US' ? 'Blocked' : 'Bloqueado'}</SelectItem>
            </SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder={currentLanguage === 'en-US' ? 'Type' : 'Tipo'} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{currentLanguage === 'en-US' ? 'All Types' : 'Todos os Tipos'}</SelectItem>
              <SelectItem value="empresa">{currentLanguage === 'en-US' ? 'Company' : 'Empresa'}</SelectItem>
              <SelectItem value="pessoa_fisica">{currentLanguage === 'en-US' ? 'Individual' : 'Pessoa Física'}</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{currentLanguage === 'en-US' ? 'Total Customers' : 'Total de Clientes'}</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-sm font-medium">{customers.length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{currentLanguage === 'en-US' ? 'Companies' : 'Empresas'}</CardTitle>
            <Building className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-sm font-medium">{customers.filter((c) => c.tipo === "empresa").length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{currentLanguage === 'en-US' ? 'Active' : 'Ativos'}</CardTitle>
            <Users className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-sm font-medium">{customers.filter((c) => c.status === "ativo").length}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{currentLanguage === 'en-US' ? 'Total Orders' : 'Total de Pedidos'}</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-sm font-medium">0</div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>{currentLanguage === 'en-US' ? 'Customers' : 'Clientes'} ({filteredCustomers.length})</CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{currentLanguage === 'en-US' ? 'Customer' : 'Cliente'}</TableHead>
                <TableHead>{currentLanguage === 'en-US' ? 'Type' : 'Tipo'}</TableHead>
                <TableHead>{currentLanguage === 'en-US' ? 'Country' : 'País'}</TableHead>
                <TableHead>{currentLanguage === 'en-US' ? 'Contact' : 'Contato'}</TableHead>
                <TableHead>{currentLanguage === 'en-US' ? 'Status' : 'Status'}</TableHead>
                <TableHead>{currentLanguage === 'en-US' ? 'Actions' : 'Ações'}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredCustomers.map((customer) => (
                <TableRow key={customer.id}>
                  <TableCell>
                    <div className="font-medium">{customer.nome}</div>
                    <div className="text-sm text-muted-foreground">{customer.email}</div>
                  </TableCell>
                  <TableCell>{getTypeBadge(customer.tipo)}</TableCell>
                  <TableCell>{customer.pais}</TableCell>
                  <TableCell>{customer.nome_contato}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={customer.ativo === 1}
                        onCheckedChange={(isChecked) => handleStatusToggle(customer, isChecked)}
                      />
                      <span className="w-14 text-left font-medium">
                        {customer.ativo === 1 ? t("active") : t("inactive")}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-2">
                      <Button
                        variant="ghost"
                        size="icon"
                        title={t("edit")}
                        onClick={async () => {
                          setEditingCustomer(customer);
                          setFormData({
                            nome: typeof customer.nome === 'string' ? customer.nome : '',
                            tipo: typeof customer.tipo === 'string' ? customer.tipo : 'empresa',
                            documento: typeof customer.documento === 'string' ? customer.documento : '',
                            pais: typeof customer.pais === 'string' ? customer.pais : '',
                            estado: typeof customer.estado === 'string' ? customer.estado : '',
                            cidade: typeof customer.cidade === 'string' ? customer.cidade : '',
                            endereco: typeof customer.endereco === 'string' ? customer.endereco : '',
                            cep: typeof (customer as any).cep === 'string' ? (customer as any).cep : '',
                            telefone: typeof customer.telefone === 'string' ? customer.telefone : '',
                            email: typeof customer.email === 'string' ? customer.email : '',
                            website: typeof (customer as any).website === 'string' ? (customer as any).website : '',
                            nome_contato: typeof customer.nome_contato === 'string' ? customer.nome_contato : '',
                            cargo_contato: typeof customer.cargo_contato === 'string' ? customer.cargo_contato : '',
                            telefone_contato: typeof (customer as any).telefone_contato === 'string' ? (customer as any).telefone_contato : '',
                            email_contato: typeof (customer as any).email_contato === 'string' ? (customer as any).email_contato : '',
                            limite_credito: typeof customer.limite_credito === 'number' ? customer.limite_credito : 0,
                            moeda_preferida: typeof customer.moeda_preferida === 'string' ? customer.moeda_preferida : 'USD',
                            observacoes: typeof (customer as any).observacoes === 'string' ? (customer as any).observacoes : '',
                            login: typeof customer.login === 'string' ? customer.login : '',
                            senha: '',
                            confirmar_senha: '',
                            status: typeof customer.status === 'string' ? customer.status : 'ativo',
                          });
                          
                          // Buscar regras de desconto do cliente
                          try {
                            console.log('🔍 Buscando regras de desconto para cliente ID:', customer.id);
                            const response = await fetch(`/api/customers/${customer.id}`);
                            const data = await response.json();
                            console.log('📦 Dados do cliente:', data);
                            
                            if (data.success && data.data.discountRules) {
                              console.log('✅ Regras de desconto encontradas:', data.data.discountRules);
                              // Mapear os dados para o formato esperado pelo formulário
                              const mappedRules = data.data.discountRules.map((rule: any) => ({
                                id: rule.id,
                                categoria: rule.categoria || '',
                                tipo: rule.tipo || 'desconto',
                                percentual: Number(rule.percentual) || 0,
                                observacao: rule.observacao || ''
                              }));
                              console.log('🔄 Regras mapeadas:', mappedRules);
                              setDiscountRules(mappedRules);
                            } else {
                              console.log('ℹ️ Nenhuma regra de desconto encontrada');
                              setDiscountRules([]);
                            }
                          } catch (error) {
                            console.error('❌ Erro ao buscar regras de desconto:', error);
                            setDiscountRules([]);
                          }
                          
                          setIsDialogOpen(true);
                        }}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                      <Button variant="outline" size="icon" disabled>
                        <Eye className="h-4 w-4" />
                      </Button>
                      <Button
                        variant="outline"
                        size="icon"
                        onClick={() => handleDeleteCustomer(customer.id)}
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Paginação */}
      <div className="flex justify-between items-center mt-4">
        <span>
          {t("showing")} {customers.length} {t("of")} {totalCustomers} {t("customers")}
        </span>
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.max(1, p - 1))}
            disabled={page === 1}
          >
            {t("previous")}
          </Button>
          <span>
            {t("page")} {page} {t("of")} {totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
            disabled={page === totalPages}
          >
            {t("next")}
          </Button>
        </div>
      </div>
    </div>
  )
}
