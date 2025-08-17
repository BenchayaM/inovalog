"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Search, MoreHorizontal, Trash2, Eye, EyeOff, FolderTree, ArrowLeft, RefreshCw } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"
import { Switch } from "@/components/ui/switch"
import Link from "next/link"

interface Category {
  id: number
  nome: string
  descricao: string
  codigo: string
  categoria_pai_id: number | null
  nivel: number
  status: boolean
  created_at: string
  updated_at: string
  subcategorias_count?: number
  produtos_count?: number
  categoria_pai_nome?: string
}

export default function AdminCategoriesPageClean() {
  const { t, currentLanguage } = useTranslation()
  const [categories, setCategories] = useState<Category[]>([])
  const [filteredCategories, setFilteredCategories] = useState<Category[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [levelFilter, setLevelFilter] = useState("all")
  const [statusFilter, setStatusFilter] = useState("all")
  const [loading, setLoading] = useState(true)
  const [counters, setCounters] = useState({
    categories: 0,
    groups: 0,
    subgroups: 0,
    totalItems: 0,
  })

  // Carregar dados reais da API
  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)

      // Carregar categorias
      const categoriesResponse = await fetch("/api/product-categories")
      const categoriesResult = await categoriesResponse.json()

      // Carregar contadores
      const countersResponse = await fetch("/api/dashboard-counters")
      const countersResult = await countersResponse.json()

      if (categoriesResult.success) {
        setCategories(categoriesResult.data || [])
        setFilteredCategories(categoriesResult.data || [])
      }

      if (countersResult.success) {
        setCounters(countersResult.data)
      }
    } catch (error) {
      console.error("Erro ao carregar dados:", error)
      setCategories([])
      setFilteredCategories([])
    } finally {
      setLoading(false)
    }
  }

  // Filtrar categorias
  useEffect(() => {
    let result = [...categories]

    if (searchQuery) {
      result = result.filter(
        (category) =>
          category.nome.toLowerCase().includes(searchQuery.toLowerCase()) ||
          category.codigo.toLowerCase().includes(searchQuery.toLowerCase()) ||
          category.descricao.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    }

    if (levelFilter !== "all") {
      result = result.filter((category) => category.nivel === Number(levelFilter))
    }

    if (statusFilter !== "all") {
      result = result.filter((category) => (statusFilter === "active" ? category.status : !category.status))
    }

    setFilteredCategories(result)
  }, [searchQuery, levelFilter, statusFilter, categories])

  // Renderizar nome com indentação baseada no nível
  const renderCategoryName = (category: Category) => {
    const indent = "  ".repeat(category.nivel - 1)
    const icon = category.nivel === 1 ? "📁" : category.nivel === 2 ? "📂" : "📄"
    return (
      <span className="font-mono">
        {indent}
        {icon} {category.nome}
      </span>
    )
  }

  // Obter label do nível
  const getLevelLabel = (nivel: number) => {
    switch (nivel) {
      case 1:
        return currentLanguage === "en-US" ? "Category" : "Categoria"
      case 2:
        return currentLanguage === "en-US" ? "Group" : "Grupo"
      case 3:
        return currentLanguage === "en-US" ? "Subgroup" : "Subgrupo"
      default:
        return `${currentLanguage === "en-US" ? "Level" : "Nível"} ${nivel}`
    }
  }

  // Deletar categoria
  const handleDeleteCategory = async (id: number) => {
    if (
      confirm(
        currentLanguage === "en-US"
          ? "Are you sure you want to delete this category?"
          : "Tem certeza que deseja excluir esta categoria?",
      )
    ) {
      try {
        const response = await fetch(`/api/product-categories/${id}`, {
          method: "DELETE",
        })

        const result = await response.json()

        if (result.success) {
          loadData() // Recarregar dados
        } else {
          alert(result.error || "Erro ao excluir categoria")
        }
      } catch (error) {
        console.error("Erro ao excluir categoria:", error)
        alert("Erro ao excluir categoria")
      }
    }
  }

  // Alternar status ativo/inativo
  const handleToggleActive = async (id: number) => {
    try {
      const category = categories.find((c) => c.id === id)
      if (!category) return

      const response = await fetch(`/api/product-categories/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...category,
          status: !category.status,
        }),
      })

      const result = await response.json()

      if (result.success) {
        loadData() // Recarregar dados
      } else {
        alert(result.error || "Erro ao alterar status")
      }
    } catch (error) {
      console.error("Erro ao alterar status:", error)
      alert("Erro ao alterar status")
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto py-6 px-4">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p>Carregando dados...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 px-4">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/register">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">
            {currentLanguage === "en-US" ? "Product Categories" : "Categorias de Produtos"}
          </h1>
          <p className="text-muted-foreground">
            {currentLanguage === "en-US"
              ? "Manage product categories, groups and subgroups"
              : "Gerencie categorias, grupos e subgrupos de produtos"}
          </p>
        </div>

        <Button onClick={loadData} variant="outline" className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Atualizar
        </Button>

        <Link href="/admin/register/categories/hierarchy">
          <Button className="gap-2">
            <FolderTree className="h-4 w-4" />
            {currentLanguage === "en-US" ? "Hierarchy Builder" : "Construtor de Hierarquia"}
          </Button>
        </Link>
      </div>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-blue-500 text-white">
              <FolderTree className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">
                {currentLanguage === "en-US" ? "Total Items" : "Total de Itens"}
              </p>
              <p className="text-2xl font-bold">{counters.totalItems}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-green-500 text-white">
              <FolderTree className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">
                {currentLanguage === "en-US" ? "Categories" : "Categorias"}
              </p>
              <p className="text-2xl font-bold">{counters.categories}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-purple-500 text-white">
              <FolderTree className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{currentLanguage === "en-US" ? "Groups" : "Grupos"}</p>
              <p className="text-2xl font-bold">{counters.groups}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4 flex items-center gap-4">
            <div className="p-3 rounded-lg bg-orange-500 text-white">
              <FolderTree className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm text-muted-foreground">{currentLanguage === "en-US" ? "Subgroups" : "Subgrupos"}</p>
              <p className="text-2xl font-bold">{counters.subgroups}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={
              currentLanguage === "en-US"
                ? "Search by name, code or description..."
                : "Buscar por nome, código ou descrição..."
            }
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <Select value={levelFilter} onValueChange={setLevelFilter}>
          <SelectTrigger className="w-[180px]">
            <SelectValue placeholder={currentLanguage === "en-US" ? "All levels" : "Todos os níveis"} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{currentLanguage === "en-US" ? "All levels" : "Todos os níveis"}</SelectItem>
            <SelectItem value="1">{currentLanguage === "en-US" ? "Categories only" : "Apenas categorias"}</SelectItem>
            <SelectItem value="2">{currentLanguage === "en-US" ? "Groups only" : "Apenas grupos"}</SelectItem>
            <SelectItem value="3">{currentLanguage === "en-US" ? "Subgroups only" : "Apenas subgrupos"}</SelectItem>
          </SelectContent>
        </Select>

        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-[150px]">
            <SelectValue placeholder={currentLanguage === "en-US" ? "Status" : "Status"} />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">{currentLanguage === "en-US" ? "All" : "Todos"}</SelectItem>
            <SelectItem value="active">{currentLanguage === "en-US" ? "Active" : "Ativo"}</SelectItem>
            <SelectItem value="inactive">{currentLanguage === "en-US" ? "Inactive" : "Inativo"}</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Tabela de categorias */}
      <Card>
        <CardHeader>
          <CardTitle>
            <FolderTree className="h-5 w-5 inline mr-2" />
            {currentLanguage === "en-US" ? "Categories" : "Categorias"} ({filteredCategories.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {filteredCategories.length === 0 ? (
            <div className="text-center py-8">
              <FolderTree className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground text-lg mb-2">
                {currentLanguage === "en-US" ? "No categories found" : "Nenhuma categoria encontrada"}
              </p>
              <p className="text-sm text-muted-foreground mb-4">
                {currentLanguage === "en-US"
                  ? "Use the Hierarchy Builder to create your first category structure"
                  : "Use o Construtor de Hierarquia para criar sua primeira estrutura de categorias"}
              </p>
              <Link href="/admin/register/categories/hierarchy">
                <Button className="gap-2">
                  <FolderTree className="h-4 w-4" />
                  {currentLanguage === "en-US" ? "Create First Category" : "Criar Primeira Categoria"}
                </Button>
              </Link>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{currentLanguage === "en-US" ? "Code" : "Código"}</TableHead>
                  <TableHead>{currentLanguage === "en-US" ? "Name" : "Nome"}</TableHead>
                  <TableHead>{currentLanguage === "en-US" ? "Level" : "Nível"}</TableHead>
                  <TableHead>{currentLanguage === "en-US" ? "Parent Category" : "Categoria Pai"}</TableHead>
                  <TableHead>{currentLanguage === "en-US" ? "Subcategories" : "Subcategorias"}</TableHead>
                  <TableHead>{currentLanguage === "en-US" ? "Products" : "Produtos"}</TableHead>
                  <TableHead>{currentLanguage === "en-US" ? "Status" : "Status"}</TableHead>
                  <TableHead>{currentLanguage === "en-US" ? "Actions" : "Ações"}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredCategories.map((category) => (
                  <TableRow key={category.id}>
                    <TableCell className="font-mono">{category.codigo}</TableCell>
                    <TableCell>{renderCategoryName(category)}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{getLevelLabel(category.nivel)}</Badge>
                    </TableCell>
                    <TableCell>{category.categoria_pai_nome || "-"}</TableCell>
                    <TableCell>{category.subcategorias_count || 0}</TableCell>
                    <TableCell>{category.produtos_count || 0}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch checked={category.status} onCheckedChange={() => handleToggleActive(category.id)} />
                        <Badge variant={category.status ? "default" : "secondary"}>
                          {category.status
                            ? currentLanguage === "en-US"
                              ? "Active"
                              : "Ativo"
                            : currentLanguage === "en-US"
                              ? "Inactive"
                              : "Inativo"}
                        </Badge>
                      </div>
                    </TableCell>
                    <TableCell>
                      <DropdownMenu>
                        <DropdownMenuTrigger asChild>
                          <Button variant="ghost" className="h-8 w-8 p-0">
                            <MoreHorizontal className="h-4 w-4" />
                          </Button>
                        </DropdownMenuTrigger>
                        <DropdownMenuContent align="end">
                          <DropdownMenuLabel>{currentLanguage === "en-US" ? "Actions" : "Ações"}</DropdownMenuLabel>
                          <DropdownMenuItem onClick={() => handleToggleActive(category.id)}>
                            {category.status ? (
                              <>
                                <EyeOff className="mr-2 h-4 w-4" />
                                {currentLanguage === "en-US" ? "Deactivate" : "Desativar"}
                              </>
                            ) : (
                              <>
                                <Eye className="mr-2 h-4 w-4" />
                                {currentLanguage === "en-US" ? "Activate" : "Ativar"}
                              </>
                            )}
                          </DropdownMenuItem>
                          <DropdownMenuSeparator />
                          <DropdownMenuItem onClick={() => handleDeleteCategory(category.id)} className="text-red-600">
                            <Trash2 className="mr-2 h-4 w-4" />
                            {currentLanguage === "en-US" ? "Delete" : "Excluir"}
                          </DropdownMenuItem>
                        </DropdownMenuContent>
                      </DropdownMenu>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
