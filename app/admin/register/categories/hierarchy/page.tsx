"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  ArrowLeft,
  Edit,
  Trash2,
  Loader2,
  AlertCircle,
  RefreshCw,
  Search,
  X,
  Check,
  XCircle,
  Package,
  Plus,
  Upload,
} from "lucide-react"
import Link from "next/link"
import { useToast } from "@/hooks/use-toast"
import { useTranslation } from "@/lib/TranslationProvider"
import { ImageUpload } from "@/components/image-upload"

// Interfaces
interface Category {
  id: number
  nome: string
  codigo: string
  descricao: string
  ativo: boolean
}

interface Group {
  id: number
  nome: string
  codigo: string
  descricao: string
  categoria_id: number
  categoria_nome?: string
  ativo: boolean
}

interface Subgroup {
  id: number
  nome: string
  codigo: string
  descricao: string
  grupo_id: number
  grupo_nome?: string
  categoria_nome?: string
  ativo: boolean
}

interface Product {
  id: number
  nome: string
  codigo: string
  descricao: string
  categoria_id?: number | null
  grupo_id?: number | null
  subgrupo_id?: number | null
  supplier_id?: number | null
  unidade: string
  preco_base: number
  moeda: string
  peso_unitario?: number
  dimensoes?: string
  cbm_unitario?: number
  estoque_minimo?: number
  estoque_atual?: number
  ncm?: string
  ativo: boolean
  preco_aquisicao?: number
  codigo_barras?: string
  marca?: string
  modelo?: string
  origem?: string
  comprimento?: number
  largura?: number
  altura?: number
  images?: string[]
  descricao_ncm?: string
  ex_tarfario?: string
  espessura?: number | string
}

interface Supplier {
  id: number
  nome_empresa: string
}

export default function IntegratedHierarchyPage() {
  const { t, currentLanguage } = useTranslation()
  const { toast } = useToast()

  // Estados para dados
  const [categories, setCategories] = useState<Category[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [subgroups, setSubgroups] = useState<Subgroup[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  // Estados para formulários
  const [categoryForm, setCategoryForm] = useState({
    nome: "",
    codigo: "",
    descricao: "",
    ativo: true,
  })

  const [groupForm, setGroupForm] = useState({
    nome: "",
    codigo: "",
    descricao: "",
    categoria_id: null as number | null,
    ativo: true,
  })

  const [subgroupForm, setSubgroupForm] = useState({
    nome: "",
    codigo: "",
    descricao: "",
    grupo_id: null as number | null,
    ativo: true,
  })

  const [productForm, setProductForm] = useState({
    nome: "",
    codigo: "",
    descricao: "",
    categoria_id: null as number | null,
    grupo_id: null as number | null,
    subgrupo_id: null as number | null,
    supplier_id: null as number | null,
    unidade: "UN",
    preco_base: 0,
    preco_aquisicao: 0,
    moeda: "USD",
    peso_unitario: 0,
    dimensoes: "",
    cbm_unitario: 0,
    estoque_minimo: 0,
    estoque_atual: 0,
    ncm: "",
    codigo_barras: "",
    marca: "",
    modelo: "",
    origem: "Nacional",
    comprimento: 0,
    largura: 0,
    altura: 0,
    ativo: true,
    images: [] as string[],
    descricao_ncm: "",
    ex_tarfario: "",
    espessura: "",
  })

  // Estados para busca e filtros
  const [searchQuery, setSearchQuery] = useState("")
  const [searchResults, setSearchResults] = useState<Array<{ type: string; item: any }>>([])
  const [searchTab, setSearchTab] = useState<"categories" | "groups" | "subgroups" | "products">("categories")

  // Estados para diálogos
  const [deleteDialog, setDeleteDialog] = useState(false)
  const [deleteType, setDeleteType] = useState<"category" | "group" | "subgroup" | "product" | null>(null)
  const [deleteId, setDeleteId] = useState<number | null>(null)
  const [productDialog, setProductDialog] = useState(false)

  // Estados para edição
  const [editingCategory, setEditingCategory] = useState<Category | null>(null)
  const [editingGroup, setEditingGroup] = useState<Group | null>(null)
  const [editingSubgroup, setEditingSubgroup] = useState<Subgroup | null>(null)
  const [editingProduct, setEditingProduct] = useState<Product | null>(null)

  // Adicione o estado para armazenar o produto criado
  const [createdProduct, setCreatedProduct] = useState<Product | null>(null)

  // Adicione o estado para controlar o Dialog de imagens
  const [showImageDialog, setShowImageDialog] = useState(false)

  // Adicione estado para imagens do produto
  const [productImages, setProductImages] = useState<string[]>([])

  // Carregar dados iniciais
  useEffect(() => {
    loadData()
  }, [])

  // Efeito para busca
  useEffect(() => {
    if (searchQuery.length >= 2) {
      performSearch()
    } else {
      setSearchResults([])
    }
  }, [searchQuery, categories, groups, subgroups, products, searchTab])

  const loadData = async () => {
    try {
      setLoading(true)

      const [categoriesRes, groupsRes, subgroupsRes, productsRes, suppliersRes] = await Promise.all([
        fetch("/api/product-categories"),
        fetch("/api/product-groups"),
        fetch("/api/product-subgroups"),
        fetch("/api/products"),
        fetch("/api/suppliers"),
      ])

      const [categoriesData, groupsData, subgroupsData, productsData, suppliersData] = await Promise.all([
        categoriesRes.json(),
        groupsRes.json(),
        subgroupsRes.json(),
        productsRes.json(),
        suppliersRes.json(),
      ])

      if (categoriesData.success) setCategories(categoriesData.data || [])
      if (groupsData.success) setGroups(groupsData.data || [])
      if (subgroupsData.success) setSubgroups(subgroupsData.data || [])
      if (productsData.success) setProducts(productsData.data || [])
      if (suppliersData.success) setSuppliers(suppliersData.data || [])
    } catch (error) {
      console.error("Erro ao carregar dados:", error)
      toast({
        title: "Erro",
        description: "Erro ao carregar dados da hierarquia",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  // Resetar formulários
  const resetCategoryForm = () => {
    setCategoryForm({ nome: "", codigo: "", descricao: "", ativo: true })
    setEditingCategory(null)
  }

  const resetGroupForm = () => {
    setGroupForm({ nome: "", codigo: "", descricao: "", categoria_id: null, ativo: true })
    setEditingGroup(null)
  }

  const resetSubgroupForm = () => {
    setSubgroupForm({ nome: "", codigo: "", descricao: "", grupo_id: null, ativo: true })
    setEditingSubgroup(null)
  }

  const resetProductForm = () => {
    setProductForm({
      nome: "",
      codigo: "",
      descricao: "",
      categoria_id: null,
      grupo_id: null,
      subgrupo_id: null,
      supplier_id: null,
      unidade: "UN",
      preco_base: 0,
      preco_aquisicao: 0,
      moeda: "USD",
      peso_unitario: 0,
      dimensoes: "",
      cbm_unitario: 0,
      estoque_minimo: 0,
      estoque_atual: 0,
      ncm: "",
      codigo_barras: "",
      marca: "",
      modelo: "",
      origem: "Nacional",
      comprimento: 0,
      largura: 0,
      altura: 0,
      ativo: true,
      images: [],
      descricao_ncm: "",
      ex_tarfario: "",
      espessura: "",
    })
    setEditingProduct(null)
  }

  // Editar itens
  const editCategory = (category: Category) => {
    setEditingCategory(category)
    setCategoryForm({
      nome: category.nome,
      codigo: category.codigo,
      descricao: category.descricao || "",
      ativo: category.ativo,
    })
  }

  const editGroup = (group: Group) => {
    setEditingGroup(group)
    setGroupForm({
      nome: group.nome,
      codigo: group.codigo,
      descricao: group.descricao || "",
      categoria_id: group.categoria_id,
      ativo: group.ativo,
    })
  }

  const editSubgroup = (subgroup: Subgroup) => {
    setEditingSubgroup(subgroup)
    setSubgroupForm({
      nome: subgroup.nome,
      codigo: subgroup.codigo,
      descricao: subgroup.descricao || "",
      grupo_id: subgroup.grupo_id,
      ativo: subgroup.ativo,
    })
  }

  const editProduct = (product: Product) => {
    setEditingProduct(product)
    setProductForm({
      nome: product.nome,
      codigo: product.codigo,
      descricao: product.descricao || "",
      categoria_id: product.categoria_id ?? null,
      grupo_id: product.grupo_id ?? null,
      subgrupo_id: product.subgrupo_id ?? null,
      supplier_id: product.supplier_id ?? null,
      unidade: product.unidade,
      preco_base: product.preco_base,
      moeda: product.moeda,
      peso_unitario: product.peso_unitario || 0,
      dimensoes: product.dimensoes || "",
      cbm_unitario: product.cbm_unitario || 0,
      estoque_minimo: product.estoque_minimo || 0,
      estoque_atual: product.estoque_atual || 0,
      ncm: product.ncm || "",
      ativo: product.ativo,
      images: product.images || [],
      descricao_ncm: product.descricao_ncm || "",
      ex_tarfario: product.ex_tarfario || "",
      espessura: product.espessura || "",
    })
  }

  // Abrir diálogo de confirmação para exclusão
  const openDeleteDialog = (type: "category" | "group" | "subgroup" | "product", id: number) => {
    setDeleteType(type)
    setDeleteId(id)
    setDeleteDialog(true)
  }

  // Salvar categoria
  const saveCategory = async () => {
    if (!categoryForm.nome || !categoryForm.codigo) {
      toast({
        title: "Erro de validação",
        description: "Nome e código são obrigatórios",
        variant: "destructive",
      })
      return
    }

    try {
      setSaving(true)
      const url = editingCategory ? `/api/product-categories/${editingCategory.id}` : "/api/product-categories"
      const method = editingCategory ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(categoryForm),
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Sucesso",
          description: editingCategory ? "Categoria atualizada!" : "Categoria criada!",
        })
        resetCategoryForm()
        loadData()
      } else {
        throw new Error(result.error || result.message)
      }
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Erro ao salvar categoria",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  // Salvar grupo
  const saveGroup = async () => {
    if (!groupForm.nome || !groupForm.codigo || !groupForm.categoria_id) {
      toast({
        title: "Erro de validação",
        description: "Nome, código e categoria são obrigatórios",
        variant: "destructive",
      })
      return
    }

    try {
      setSaving(true)
      const url = editingGroup ? `/api/product-groups/${editingGroup.id}` : "/api/product-groups"
      const method = editingGroup ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(groupForm),
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Sucesso",
          description: editingGroup ? "Grupo atualizado!" : "Grupo criado!",
        })
        resetGroupForm()
        loadData()
      } else {
        throw new Error(result.error || result.message)
      }
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Erro ao salvar grupo",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  // Salvar subgrupo
  const saveSubgroup = async () => {
    if (!subgroupForm.nome || !subgroupForm.codigo || !subgroupForm.grupo_id) {
      toast({
        title: "Erro de validação",
        description: "Nome, código e grupo são obrigatórios",
        variant: "destructive",
      })
      return
    }

    try {
      setSaving(true)
      const url = editingSubgroup ? `/api/product-subgroups/${editingSubgroup.id}` : "/api/product-subgroups"
      const method = editingSubgroup ? "PUT" : "POST"

      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(subgroupForm),
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Sucesso",
          description: editingSubgroup ? "Subgrupo atualizado!" : "Subgrupo criado!",
        })
        resetSubgroupForm()
        loadData()
      } else {
        throw new Error(result.error || result.message)
      }
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Erro ao salvar subgrupo",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  // Salvar produto
  const saveProduct = async () => {
    if (!productForm.nome || !productForm.codigo) {
      toast({
        title: "Erro de validação",
        description: "Nome e código são obrigatórios",
        variant: "destructive",
      })
      return
    }

    try {
      setSaving(true)
      const url = editingProduct ? `/api/products/${editingProduct.id}` : "/api/products"
      const method = editingProduct ? "PUT" : "POST"
      const response = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(productForm),
      })
      const result = await response.json()
      if (result.success) {
        toast({
          title: "Sucesso",
          description: editingProduct ? "Produto atualizado!" : "Produto criado!",
        })
        setCreatedProduct({
          id: result.data.id,
          nome: productForm.nome,
          codigo: productForm.codigo,
          descricao: productForm.descricao || "",
          categoria_id: productForm.categoria_id ?? null,
          grupo_id: productForm.grupo_id ?? null,
          subgrupo_id: productForm.subgrupo_id ?? null,
          supplier_id: productForm.supplier_id ?? null,
          unidade: productForm.unidade || "UN",
          preco_base: productForm.preco_base || 0,
          moeda: productForm.moeda || "USD",
          peso_unitario: productForm.peso_unitario || 0,
          dimensoes: productForm.dimensoes || "",
          cbm_unitario: productForm.cbm_unitario || 0,
          estoque_minimo: productForm.estoque_minimo || 0,
          estoque_atual: productForm.estoque_atual || 0,
          ncm: productForm.ncm || "",
          ativo: true,
          preco_aquisicao: productForm.preco_aquisicao || 0,
          codigo_barras: productForm.codigo_barras || "",
          marca: productForm.marca || "",
          modelo: productForm.modelo || "",
          origem: productForm.origem || "Nacional",
          comprimento: productForm.comprimento || 0,
          largura: productForm.largura || 0,
          altura: productForm.altura || 0,
          images: [],
          descricao_ncm: productForm.descricao_ncm || "",
          ex_tarfario: productForm.ex_tarfario || "",
          espessura: productForm.espessura || "",
        })
        setShowImageDialog(true)
        resetProductForm()
        loadData()
      } else {
        throw new Error(result.error || result.message)
      }
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Erro ao salvar produto",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  // Excluir item
  const confirmDelete = async () => {
    if (!deleteType || !deleteId) return

    try {
      setSaving(true)

      let url = ""
      switch (deleteType) {
        case "category":
          url = `/api/product-categories/${deleteId}`
          break
        case "group":
          url = `/api/product-groups/${deleteId}`
          break
        case "subgroup":
          url = `/api/product-subgroups/${deleteId}`
          break
        case "product":
          url = `/api/products/${deleteId}`
          break
      }

      const response = await fetch(url, { method: "DELETE" })
      const result = await response.json()

      if (result.success) {
        toast({
          title: "Sucesso",
          description: `${deleteType === "category" ? "Categoria" : deleteType === "group" ? "Grupo" : deleteType === "subgroup" ? "Subgrupo" : "Produto"} excluído!`,
        })
        setDeleteDialog(false)
        loadData()
      } else {
        throw new Error(result.error || result.message)
      }
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Erro ao excluir item",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
      setDeleteDialog(false)
    }
  }

  // Alternar status (ativo/inativo)
  const toggleStatus = async (type: string, id: number, currentStatus: boolean) => {
    try {
      setSaving(true)

      let url = ""
      let payload = {}

      switch (type) {
        case "category":
          url = `/api/product-categories/${id}`
          const category = categories.find((c) => c.id === id)
          if (!category) return
          payload = { ...category, ativo: !currentStatus }
          break
        case "group":
          url = `/api/product-groups/${id}`
          const group = groups.find((g) => g.id === id)
          if (!group) return
          payload = { ...group, ativo: !currentStatus }
          break
        case "subgroup":
          url = `/api/product-subgroups/${id}`
          const subgroup = subgroups.find((s) => s.id === id)
          if (!subgroup) return
          payload = { ...subgroup, ativo: !currentStatus }
          break
        case "product":
          url = `/api/products/${id}`
          const product = products.find((p) => p.id === id)
          if (!product) return
          payload = { ...product, ativo: !currentStatus }
          break
      }

      const response = await fetch(url, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Sucesso",
          description: `Status alterado com sucesso!`,
        })
        loadData()
      } else {
        throw new Error(result.error || result.message)
      }
    } catch (error: any) {
      toast({
        title: "Erro",
        description: error.message || "Erro ao alterar status",
        variant: "destructive",
      })
    } finally {
      setSaving(false)
    }
  }

  // Realizar busca
  const performSearch = () => {
    const query = searchQuery.toLowerCase()
    let results: Array<{ type: string; item: any }> = []

    if (searchTab === "categories" || searchTab === "all") {
      const matchedCategories = categories.filter(
        (category) => category.nome.toLowerCase().includes(query) || category.codigo.toLowerCase().includes(query),
      )
      results = [...results, ...matchedCategories.map((item) => ({ type: "category", item }))]
    }

    if (searchTab === "groups" || searchTab === "all") {
      const matchedGroups = groups.filter(
        (group) => group.nome.toLowerCase().includes(query) || group.codigo.toLowerCase().includes(query),
      )
      results = [...results, ...matchedGroups.map((item) => ({ type: "group", item }))]
    }

    if (searchTab === "subgroups" || searchTab === "all") {
      const matchedSubgroups = subgroups.filter(
        (subgroup) => subgroup.nome.toLowerCase().includes(query) || subgroup.codigo.toLowerCase().includes(query),
      )
      results = [...results, ...matchedSubgroups.map((item) => ({ type: "subgroup", item }))]
    }

    if (searchTab === "products" || searchTab === "all") {
      const matchedProducts = products.filter(
        (product) => product.nome.toLowerCase().includes(query) || product.codigo.toLowerCase().includes(query),
      )
      results = [...results, ...matchedProducts.map((item) => ({ type: "product", item }))]
    }

    setSearchResults(results)
  }

  // Obter nome da categoria
  const getCategoryName = (id: number | null | undefined) => {
    if (!id) return "-"
    const category = categories.find((c) => c.id === id)
    return category ? category.nome : "-"
  }

  // Obter nome do grupo
  const getGroupName = (id: number | null | undefined) => {
    if (!id) return "-"
    const group = groups.find((g) => g.id === id)
    return group ? group.nome : "-"
  }

  // Obter nome do subgrupo
  const getSubgroupName = (id: number | null | undefined) => {
    if (!id) return "-"
    const subgroup = subgroups.find((s) => s.id === id)
    return subgroup ? subgroup.nome : "-"
  }

  // Renderizar resultados da busca
  const renderSearchResults = () => {
    if (searchResults.length === 0) {
      return (
        <div className="text-center py-8 text-muted-foreground">
          {searchQuery.length < 2 ? "Digite pelo menos 2 caracteres para buscar" : "Nenhum resultado encontrado"}
        </div>
      )
    }

    return (
      <Table>
        <TableHeader>
          <TableRow>
            <TableHead>Tipo</TableHead>
            <TableHead>Código</TableHead>
            <TableHead>Nome</TableHead>
            <TableHead>Hierarquia</TableHead>
            <TableHead>Status</TableHead>
            <TableHead>Ações</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {searchResults.map((result) => {
            const { type, item } = result

            let hierarchyInfo = ""
            if (type === "group") {
              hierarchyInfo = `Categoria: ${getCategoryName(item.categoria_id)}`
            } else if (type === "subgroup") {
              hierarchyInfo = `Grupo: ${getGroupName(item.grupo_id)} | Categoria: ${getCategoryName(
                groups.find((g) => g.id === item.grupo_id)?.categoria_id,
              )}`
            } else if (type === "product") {
              hierarchyInfo = `Subgrupo: ${getSubgroupName(item.subgrupo_id)} | Grupo: ${getGroupName(
                item.grupo_id,
              )} | Categoria: ${getCategoryName(item.categoria_id)}`
            }

            return (
              <TableRow key={`${type}-${item.id}`}>
                <TableCell>
                  <Badge variant="outline">
                    {type === "category"
                      ? "Categoria"
                      : type === "group"
                        ? "Grupo"
                        : type === "subgroup"
                          ? "Subgrupo"
                          : "Produto"}
                  </Badge>
                </TableCell>
                <TableCell className="font-mono">{item.codigo}</TableCell>
                <TableCell className="font-medium">{item.nome}</TableCell>
                <TableCell className="text-sm">{hierarchyInfo}</TableCell>
                <TableCell>
                  <Badge variant={item.ativo ? "default" : "secondary"}>{item.ativo ? "Ativo" : "Inativo"}</Badge>
                </TableCell>
                <TableCell>
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        if (type === "category") editCategory(item)
                        else if (type === "group") editGroup(item)
                        else if (type === "subgroup") editSubgroup(item)
                        else if (type === "product") editProduct(item)
                      }}
                    >
                      <Edit className="h-4 w-4" />
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => toggleStatus(type, item.id, item.ativo)}>
                      {item.ativo ? <XCircle className="h-4 w-4" /> : <Check className="h-4 w-4" />}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="text-red-500 hover:text-red-700"
                      onClick={() => openDeleteDialog(type as any, item.id)}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    )
  }

  // Função para buscar imagens do produto
  const fetchProductImages = async (productId: number) => {
    const res = await fetch(`/api/products/${productId}/images`)
    const data = await res.json()
    if (data.success && Array.isArray(data.data)) {
      setProductImages(data.data.map((img: any) => img.file_path || img.url || img.image_url))
    }
  }

  return (
    <div className="container mx-auto py-6 px-4">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/register/categories">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">Hierarquia Integrada de Produtos</h1>
          <p className="text-muted-foreground">
            Gerencie categorias, grupos, subgrupos e produtos em uma única interface
          </p>
        </div>
        <Button onClick={loadData} variant="outline" className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Atualizar
        </Button>
      </div>

      {/* Formulários lado a lado */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Formulário de Categoria */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between">
              <span>Nova Categoria</span>
              {editingCategory && (
                <Button variant="ghost" size="sm" onClick={resetCategoryForm} className="h-8 w-8 p-0">
                  <X className="h-4 w-4" />
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="category-name">Nome *</Label>
                <Input
                  id="category-name"
                  value={categoryForm.nome}
                  onChange={(e) => setCategoryForm({ ...categoryForm, nome: e.target.value })}
                  placeholder="Nome da categoria"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category-code">Código *</Label>
                <Input
                  id="category-code"
                  value={categoryForm.codigo}
                  onChange={(e) => setCategoryForm({ ...categoryForm, codigo: e.target.value })}
                  placeholder="Código único"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="category-description">Descrição</Label>
                <Textarea
                  id="category-description"
                  value={categoryForm.descricao}
                  onChange={(e) => setCategoryForm({ ...categoryForm, descricao: e.target.value })}
                  placeholder="Descrição da categoria"
                  rows={3}
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="category-active"
                  checked={categoryForm.ativo}
                  onCheckedChange={(checked) => setCategoryForm({ ...categoryForm, ativo: checked })}
                />
                <Label htmlFor="category-active">Ativo</Label>
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <Button variant="outline" onClick={resetCategoryForm}>
                  Cancelar
                </Button>
                <Button onClick={saveCategory} disabled={saving}>
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  {editingCategory ? "Atualizar" : "Salvar"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Formulário de Grupo */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between">
              <span>Novo Grupo</span>
              {editingGroup && (
                <Button variant="ghost" size="sm" onClick={resetGroupForm} className="h-8 w-8 p-0">
                  <X className="h-4 w-4" />
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="group-category">Selecione Categoria</Label>
                <Select
                  value={groupForm.categoria_id ? String(groupForm.categoria_id) : ""}
                  onValueChange={(value) => setGroupForm({ ...groupForm, categoria_id: Number(value) })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={String(category.id)}>
                        {category.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="group-name">Nome *</Label>
                <Input
                  id="group-name"
                  value={groupForm.nome}
                  onChange={(e) => setGroupForm({ ...groupForm, nome: e.target.value })}
                  placeholder="Nome do grupo"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="group-code">Código *</Label>
                <Input
                  id="group-code"
                  value={groupForm.codigo}
                  onChange={(e) => setGroupForm({ ...groupForm, codigo: e.target.value })}
                  placeholder="Código único"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="group-description">Descrição</Label>
                <Textarea
                  id="group-description"
                  value={groupForm.descricao}
                  onChange={(e) => setGroupForm({ ...groupForm, descricao: e.target.value })}
                  placeholder="Descrição do grupo"
                  rows={3}
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="group-active"
                  checked={groupForm.ativo}
                  onCheckedChange={(checked) => setGroupForm({ ...groupForm, ativo: checked })}
                />
                <Label htmlFor="group-active">Ativo</Label>
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <Button variant="outline" onClick={resetGroupForm}>
                  Cancelar
                </Button>
                <Button onClick={saveGroup} disabled={saving}>
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  {editingGroup ? "Atualizar" : "Salvar"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Formulário de Subgrupo */}
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center justify-between">
              <span>Novo Subgrupo</span>
              {editingSubgroup && (
                <Button variant="ghost" size="sm" onClick={resetSubgroupForm} className="h-8 w-8 p-0">
                  <X className="h-4 w-4" />
                </Button>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="subgroup-category">Selecione Categoria</Label>
                <Select
                  value={
                    subgroupForm.grupo_id
                      ? String(groups.find((g) => g.id === subgroupForm.grupo_id)?.categoria_id || "")
                      : ""
                  }
                  onValueChange={(value) => {
                    // Resetar grupo quando mudar categoria
                    setSubgroupForm({ ...subgroupForm, grupo_id: null })
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={String(category.id)}>
                        {category.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="subgroup-group">Selecione Grupo</Label>
                <Select
                  value={subgroupForm.grupo_id ? String(subgroupForm.grupo_id) : ""}
                  onValueChange={(value) => setSubgroupForm({ ...subgroupForm, grupo_id: Number(value) })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecione..." />
                  </SelectTrigger>
                  <SelectContent>
                    {groups
                      .filter((group) => {
                        const selectedCategoryId = groups.find((g) => g.id === subgroupForm.grupo_id)?.categoria_id
                        return !selectedCategoryId || group.categoria_id === Number(selectedCategoryId)
                      })
                      .map((group) => (
                        <SelectItem key={group.id} value={String(group.id)}>
                          {group.nome}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="subgroup-name">Nome *</Label>
                <Input
                  id="subgroup-name"
                  value={subgroupForm.nome}
                  onChange={(e) => setSubgroupForm({ ...subgroupForm, nome: e.target.value })}
                  placeholder="Nome do subgrupo"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="subgroup-code">Código *</Label>
                <Input
                  id="subgroup-code"
                  value={subgroupForm.codigo}
                  onChange={(e) => setSubgroupForm({ ...subgroupForm, codigo: e.target.value })}
                  placeholder="Código único"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="subgroup-description">Descrição</Label>
                <Textarea
                  id="subgroup-description"
                  value={subgroupForm.descricao}
                  onChange={(e) => setSubgroupForm({ ...subgroupForm, descricao: e.target.value })}
                  placeholder="Descrição do subgrupo"
                  rows={3}
                />
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="subgroup-active"
                  checked={subgroupForm.ativo}
                  onCheckedChange={(checked) => setSubgroupForm({ ...subgroupForm, ativo: checked })}
                />
                <Label htmlFor="subgroup-active">Ativo</Label>
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <Button variant="outline" onClick={resetSubgroupForm}>
                  Cancelar
                </Button>
                <Button onClick={saveSubgroup} disabled={saving}>
                  {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
                  {editingSubgroup ? "Atualizar" : "Salvar"}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Card para abrir popup de produto */}
        <Card className="flex items-center justify-center min-h-[400px]">
          <CardContent className="text-center">
            <div className="space-y-4">
              <div className="w-16 h-16 mx-auto bg-primary/10 rounded-full flex items-center justify-center">
                <Package className="h-8 w-8 text-primary" />
              </div>
              <div>
                <h3 className="text-lg font-semibold">Novo Produto</h3>
                <p className="text-sm text-muted-foreground">Adicione um novo produto ao catálogo</p>
              </div>
              <Button onClick={() => setProductDialog(true)} className="w-full">
                <Plus className="mr-2 h-4 w-4" />
                Criar Produto
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Busca e resultados */}
      <Card className="mt-8">
        <CardHeader>
          <CardTitle>Buscar e Gerenciar Itens</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar categorias, grupos, subgrupos ou produtos..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Tabs value={searchTab} onValueChange={(value: any) => setSearchTab(value)} className="w-full md:w-auto">
              <TabsList>
                <TabsTrigger value="categories">Categorias</TabsTrigger>
                <TabsTrigger value="groups">Grupos</TabsTrigger>
                <TabsTrigger value="subgroups">Subgrupos</TabsTrigger>
                <TabsTrigger value="products">Produtos</TabsTrigger>
              </TabsList>
            </Tabs>
          </div>

          {/* Resultados da busca */}
          <div className="mt-4">{renderSearchResults()}</div>
        </CardContent>
      </Card>

      {/* Diálogo de confirmação de exclusão */}
      <Dialog open={deleteDialog} onOpenChange={setDeleteDialog}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-600">
              <AlertCircle className="h-5 w-5" />
              Confirmar Exclusão
            </DialogTitle>
          </DialogHeader>
          <div className="py-4">
            <p>
              Tem certeza que deseja excluir este{" "}
              {deleteType === "category"
                ? "categoria"
                : deleteType === "group"
                  ? "grupo"
                  : deleteType === "subgroup"
                    ? "subgrupo"
                    : "produto"}
              ?
            </p>
            <p className="mt-2 text-sm text-muted-foreground">Esta ação não pode ser desfeita.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteDialog(false)}>
              Cancelar
            </Button>
            <Button variant="destructive" onClick={confirmDelete} disabled={saving}>
              {saving ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Excluindo
                </>
              ) : (
                "Excluir"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Diálogo completo de produto */}
      <Dialog open={productDialog} onOpenChange={setProductDialog}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingProduct ? "Editar Produto" : "Novo Produto"}</DialogTitle>
            <p className="text-sm text-muted-foreground">
              {editingProduct ? "Edite as informações do produto" : "Adicione um novo produto ao catálogo"}
            </p>
          </DialogHeader>

          <div className="grid gap-6 py-4">
            {/* Informações básicas */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="product-codigo">Código *</Label>
                <Input
                  id="product-codigo"
                  value={productForm.codigo}
                  onChange={(e) => setProductForm({ ...productForm, codigo: e.target.value })}
                  placeholder="PRD001"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-nome">Nome *</Label>
                <Input
                  id="product-nome"
                  value={productForm.nome}
                  onChange={(e) => setProductForm({ ...productForm, nome: e.target.value })}
                  placeholder="Nome do produto"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="product-descricao">Descrição</Label>
              <Textarea
                id="product-descricao"
                value={productForm.descricao}
                onChange={(e) => setProductForm({ ...productForm, descricao: e.target.value })}
                placeholder="Descrição do produto"
                rows={3}
              />
            </div>

            {/* Hierarquia: Categoria → Grupo → Subgrupo */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="product-categoria">Categoria *</Label>
                <Select
                  value={productForm.categoria_id ? String(productForm.categoria_id) : ""}
                  onValueChange={(value) => {
                    setProductForm({
                      ...productForm,
                      categoria_id: Number(value),
                      grupo_id: null,
                      subgrupo_id: null,
                    })
                  }}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar categoria" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category.id} value={String(category.id)}>
                        {category.nome}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="product-grupo">Grupo *</Label>
                <Select
                  value={productForm.grupo_id ? String(productForm.grupo_id) : ""}
                  onValueChange={(value) => {
                    setProductForm({
                      ...productForm,
                      grupo_id: Number(value),
                      subgrupo_id: null,
                    })
                  }}
                  disabled={!productForm.categoria_id}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar grupo" />
                  </SelectTrigger>
                  <SelectContent>
                    {groups
                      .filter((group) => group.categoria_id === productForm.categoria_id)
                      .map((group) => (
                        <SelectItem key={group.id} value={String(group.id)}>
                          {group.nome}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="product-subgrupo">Subgrupo</Label>
                <Select
                  value={productForm.subgrupo_id ? String(productForm.subgrupo_id) : ""}
                  onValueChange={(value) => setProductForm({ ...productForm, subgrupo_id: Number(value) })}
                  disabled={!productForm.grupo_id}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Selecionar subgrupo" />
                  </SelectTrigger>
                  <SelectContent>
                    {subgroups
                      .filter((subgroup) => subgroup.grupo_id === productForm.grupo_id)
                      .map((subgroup) => (
                        <SelectItem key={subgroup.id} value={String(subgroup.id)}>
                          {subgroup.nome}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>



            {/* Preços e Lucro */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-2">
                <Label htmlFor="product-preco-aquisicao">Preço de Aquisição</Label>
                <Input
                  id="product-preco-aquisicao"
                  type="number"
                  step="0.01"
                  value={productForm.preco_aquisicao || ""}
                  onChange={(e) => setProductForm({ ...productForm, preco_aquisicao: Number(e.target.value) })}
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-preco-venda">Preço de Venda</Label>
                <Input
                  id="product-preco-venda"
                  type="number"
                  step="0.01"
                  value={productForm.preco_base || ""}
                  onChange={(e) => setProductForm({ ...productForm, preco_base: Number(e.target.value) })}
                  placeholder="0.00"
                />
              </div>
              <div className="space-y-2">
                <Label>Valor do Lucro</Label>
                <Input
                  type="text"
                  value={
                    productForm.preco_base && productForm.preco_aquisicao
                      ? `$ ${(productForm.preco_base - productForm.preco_aquisicao).toFixed(2)}`
                      : "$ 0.00"
                  }
                  disabled
                  className="bg-muted"
                />
              </div>
              <div className="space-y-2">
                <Label>Percentual de Lucro</Label>
                <Input
                  type="text"
                  value={
                    productForm.preco_base && productForm.preco_aquisicao && productForm.preco_aquisicao > 0
                      ? `${(((productForm.preco_base - productForm.preco_aquisicao) / productForm.preco_aquisicao) * 100).toFixed(1)}%`
                      : "0.0%"
                  }
                  disabled
                  className="bg-muted"
                />
              </div>
            </div>

            {/* Estoque */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="product-estoque-atual">Estoque Atual</Label>
                <Input
                  id="product-estoque-atual"
                  type="number"
                  value={productForm.estoque_atual || 0}
                  onChange={(e) => setProductForm({ ...productForm, estoque_atual: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-estoque-minimo">Estoque Mínimo</Label>
                <Input
                  id="product-estoque-minimo"
                  type="number"
                  value={productForm.estoque_minimo || 0}
                  onChange={(e) => setProductForm({ ...productForm, estoque_minimo: Number(e.target.value) })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-unidade">Unidade</Label>
                <Select
                  value={productForm.unidade || "UN"}
                  onValueChange={(value) => setProductForm({ ...productForm, unidade: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UN">UN - Unidade</SelectItem>
                    <SelectItem value="KG">KG - Quilograma</SelectItem>
                    <SelectItem value="G">G - Grama</SelectItem>
                    <SelectItem value="T">T - Tonelada</SelectItem>
                    <SelectItem value="M">M - Metro</SelectItem>
                    <SelectItem value="M2">M² - Metro Quadrado</SelectItem>
                    <SelectItem value="M3">M³ - Metro Cúbico</SelectItem>
                    <SelectItem value="CM">CM - Centímetro</SelectItem>
                    <SelectItem value="MM">MM - Milímetro</SelectItem>
                    <SelectItem value="L">L - Litro</SelectItem>
                    <SelectItem value="ML">ML - Mililitro</SelectItem>
                    <SelectItem value="CX">CX - Caixa</SelectItem>
                    <SelectItem value="PC">PC - Peça</SelectItem>
                    <SelectItem value="PAR">PAR - Par</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Dimensões e peso */}
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="space-y-2">
                <Label htmlFor="product-peso">Peso (kg)</Label>
                <Input
                  id="product-peso"
                  type="number"
                  step="0.001"
                  value={productForm.peso_unitario || ""}
                  onChange={(e) => setProductForm({ ...productForm, peso_unitario: Number(e.target.value) })}
                  placeholder="0.000"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-comprimento">Comprimento (mm)</Label>
                <Input
                  id="product-comprimento"
                  type="number"
                  value={productForm.comprimento || ""}
                  onChange={(e) => setProductForm({ ...productForm, comprimento: Number(e.target.value) })}
                  placeholder="0.0"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-largura">Largura (mm)</Label>
                <Input
                  id="product-largura"
                  type="number"
                  value={productForm.largura || ""}
                  onChange={(e) => setProductForm({ ...productForm, largura: Number(e.target.value) })}
                  placeholder="0.0"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-altura">Altura (mm)</Label>
                <Input
                  id="product-altura"
                  type="number"
                  value={productForm.altura || ""}
                  onChange={(e) => setProductForm({ ...productForm, altura: Number(e.target.value) })}
                  placeholder="0.0"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-espessura">Espessura (mm)</Label>
                <Input
                  id="product-espessura"
                  type="number"
                  value={productForm.espessura?.toString() || ""}
                  onChange={(e) => setProductForm({ ...productForm, espessura: Number(e.target.value) })}
                  placeholder="0.0"
                />
              </div>
            </div>

            {/* Códigos e origem */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="product-codigo-barras">Código de Barras</Label>
                <Input
                  id="product-codigo-barras"
                  value={productForm.codigo_barras || ""}
                  onChange={(e) => setProductForm({ ...productForm, codigo_barras: e.target.value })}
                  placeholder="7891234567890"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-ncm">NCM</Label>
                <Input
                  id="product-ncm"
                  value={productForm.ncm || ""}
                  onChange={(e) => setProductForm({ ...productForm, ncm: e.target.value })}
                  placeholder="85171200"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-descricao-ncm">Descrição NCM</Label>
                <Textarea
                  id="product-descricao-ncm"
                  value={productForm.descricao_ncm || ""}
                  onChange={(e) => setProductForm({ ...productForm, descricao_ncm: e.target.value })}
                  placeholder="Descrição do NCM"
                  rows={3}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-ex-tarfario">Ex-tarifário</Label>
                <Input
                  id="product-ex-tarfario"
                  value={productForm.ex_tarfario || ""}
                  onChange={(e) => setProductForm({ ...productForm, ex_tarfario: e.target.value })}
                  placeholder="Ex: 001"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="product-origem">Origem</Label>
                <Select
                  value={productForm.origem || "Nacional"}
                  onValueChange={(value) => setProductForm({ ...productForm, origem: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Nacional">Nacional</SelectItem>
                    <SelectItem value="Importado">Importado</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Imagens do Produto */}
            <div className="space-y-2">
              <Label>Imagens do Produto</Label>
            </div>

            {/* Status ativo */}
            <div className="flex items-center space-x-2">
              <Switch
                id="product-ativo"
                checked={productForm.ativo}
                onCheckedChange={(checked) => setProductForm({ ...productForm, ativo: checked })}
              />
              <Label htmlFor="product-ativo">Produto Ativo</Label>
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setProductDialog(false);
                setShowImageDialog(false);
                resetProductForm();
              }}
            >
              Fechar
            </Button>
            <Button onClick={saveProduct} disabled={saving}>
              {saving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : null}
              {editingProduct ? "Salvar Alterações" : "Criar Produto"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Renderizar o Dialog de imagens após o cadastro do produto */}
      <Dialog open={showImageDialog} onOpenChange={setShowImageDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Cadastro de Imagens do Produto</DialogTitle>
            <p className="text-sm text-muted-foreground mb-2">
              Produto: <b>{createdProduct?.nome}</b> | Código: <b>{createdProduct?.codigo}</b> | ID: <b>{createdProduct?.id}</b>
            </p>
          </DialogHeader>
          <ImageUpload
            key={createdProduct?.id}
            productId={createdProduct?.id}
            existingImages={productImages}
            onFilesUploaded={async () => {
              if (createdProduct?.id) await fetchProductImages(createdProduct.id)
              toast({ title: 'Imagens enviadas!', description: 'As imagens foram associadas ao produto.' })
            }}
            onImageRemove={async () => {
              if (createdProduct?.id) await fetchProductImages(createdProduct.id)
              toast({ title: 'Imagem removida!', description: 'A imagem foi removida do produto.' })
            }}
          />
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setShowImageDialog(false);
                setProductDialog(false);
                resetProductForm();
              }}
            >
              Fechar
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
