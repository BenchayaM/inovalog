"use client"

import { useState, useEffect, useCallback, useMemo } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Search, Plus, Edit, Trash2, Eye, ToggleLeft, ToggleRight, ArrowLeft, FolderTree } from "lucide-react"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useTranslation } from "@/lib/TranslationProvider"
import Link from "next/link"
import { useToast } from "@/components/ui/use-toast"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogClose } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { ImageUpload } from "@/components/image-upload"
import { ProductForm, ProductFormData as FormProductData } from "@/components/product-form"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Switch } from "@/components/ui/switch"

interface Subgrupo {
  id: number;
  nome: string;
  produtos: number;
  codigo?: string;
  descricao?: string;
}

interface Group {
  id: number;
  nome: string;
  produtos: number;
  subgrupos: Subgrupo[];
  codigo?: string;
  descricao?: string;
}

interface Category {
  id: number;
  nome: string;
  descricao: string | null;
  codigo: string | null;
  ativo: number;
  produtos: number;
  grupos: Group[];
}

interface FlatHierarchy {
  id: string;
  categoryId: number;
  categoryName: string;
  categoryDescription: string | null;
  groupName: string;
  subgrupoName: string;
  productCount: number;
  originalCategory: Category;
}

interface ProductFormData {
  nome: string;
  categoryId: string;
  groupId: string;
  subgroupId: string;
  supplierId: string;
  descricao: string;
  especificacoes: string;
  unidade: string;
  preco_base: number;
  preco_aquisicao: number;
  moeda: string;
  peso_unitario: number;
  dimensoes: string;
  cbm_unitario: number;
  estoque_minimo: number;
  estoque_atual: number;
  imagem_url: string;
  ncm: string;
  ativo: boolean;
  marca: string;
  modelo: string;
  comprimento: number;
  largura: number;
  altura: number;
  codigo_barras: string;
  origem: string;
  status: string;
  imagem_principal: string;
  tem_imagens: boolean;
  descricao_ncm: string;
  ex_tarifario: string;
  espessura_mm: number;
}

interface Product {
  id: number;
  nome: string;
  codigo: string;
  descricao: string | null;
  especificacoes: string | null;
  unidade: string;
  preco_base: number;
  moeda: string;
  category_name: string | null;
  group_name: string | null;
  subgroup_name: string | null;
  supplier_nome: string | null;
  ativo: number;
  imagem_url: string | null;
  ncm: string | null;
  peso_unitario: number | null;
  dimensoes: string | null;
}

const emptyCategory: Partial<Category> = {
  nome: "",
  descricao: "",
  codigo: "",
  ativo: 1,
}

export default function CategoriesPage() {
  const { t } = useTranslation()
  const { toast } = useToast()
  const [categories, setCategories] = useState<Category[]>([])
  const [flatData, setFlatData] = useState<FlatHierarchy[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")

  // Modal and form state
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [editingCategory, setEditingCategory] = useState<Partial<Category> | null>(null)
  const [formData, setFormData] = useState<Partial<Category>>(emptyCategory)
  
  // Estado dos modais
  const [isGroupModalOpen, setIsGroupModalOpen] = useState(false)
  const [isSubgroupModalOpen, setIsSubgroupModalOpen] = useState(false)
  const [isProductModalOpen, setIsProductModalOpen] = useState(false)
  const [productInitialData, setProductInitialData] = useState<Partial<FormProductData> | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Estados para exclusão de produto
  const [isDeleteProductModalOpen, setIsDeleteProductModalOpen] = useState(false);
  const [productToDelete, setProductToDelete] = useState<Product | null>(null);

  const [groupFormData, setGroupFormData] = useState({ name: '', categoryId: '', description: '', code: '' });
  const [subgroupFormData, setSubgroupFormData] = useState({ name: '', groupId: '', description: '', code: '' });
  const [selectedCategoryForSubgroup, setSelectedCategoryForSubgroup] = useState('');

  const [products, setProducts] = useState<Product[]>([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [errorProducts, setErrorProducts] = useState<string | null>(null)

  const [filters, setFilters] = useState({
    name: "",
    categoryId: "all",
    groupId: "all",
    subgroupId: "all",
  });

  const [counters, setCounters] = useState({
    categories: 0,
    groups: 0,
    subgroups: 0,
    products: 0,
  });

  const fetchCategories = useCallback(async () => {
    setLoading(true)
    try {
      const response = await fetch("/api/product-categories")
      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.message || t("failed_to_load_categories"))
      }
      const data = await response.json()
      setCategories(data.data || [])
      setFlatData(generateFlatData(data.data || []))

      // Update counters
      const categoryCount = data.data?.length || 0;
      const groupCount = data.data?.reduce((acc: number, cat: Category) => acc + (cat.grupos?.length || 0), 0) || 0;
      const subgroupCount = data.data?.reduce((acc: number, cat: Category) => acc + (cat.grupos?.reduce((sAcc: number, g: Group) => sAcc + (g.subgrupos?.length || 0), 0) || 0), 0) || 0;
      setCounters(prev => ({
        ...prev,
        categories: categoryCount,
        groups: groupCount,
        subgroups: subgroupCount,
      }));

    } catch (error: any) {
      setError(error.message)
      toast({
        title: t("error_loading_categories"),
        description: error.message,
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }, [t, toast])

  const fetchProducts = useCallback(async () => {
    setLoadingProducts(true);
    const params = new URLSearchParams({
      name: filters.name,
      categoryId: filters.categoryId,
      groupId: filters.groupId,
      subgroupId: filters.subgroupId,
    });

    try {
      const res = await fetch(`/api/products?${params.toString()}`);
      if (!res.ok) {
        const errorData = await res.json();
        throw new Error(errorData.message || t('error_fetching_products'));
      }
      const data = await res.json();
      setProducts(data.products || []);
      setCounters(prev => ({...prev, products: data.total || 0}));
      setErrorProducts(null);
    } catch (error: any) {
      setErrorProducts(error.message);
      toast({
        title: t("error_loading_products"),
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoadingProducts(false);
    }
  }, [filters, t, toast]);

  useEffect(() => {
    fetchCategories()
  }, [fetchCategories])

  useEffect(() => {
    fetchProducts()
  }, [fetchProducts])

  const handleFilterChange = (field: keyof typeof filters, value: string) => {
    setFilters(prev => ({ ...prev, [field]: value }))
  }

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target
    setFormData(prev => ({ ...prev, [name]: value }))
  }

  const handleAddNew = () => {
    setEditingCategory(null)
    setFormData(emptyCategory)
    setIsModalOpen(true)
  }

  const handleEdit = (category: Category) => {
    setEditingCategory(category)
    setFormData(category)
    setIsModalOpen(true)
  }

  const handleSave = async () => {
    try {
      const url = editingCategory ? `/api/product-categories/${editingCategory.id}` : '/api/product-categories'
      const method = editingCategory ? 'PUT' : 'POST'
      
      const response = await fetch(url, {
        method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: editingCategory ? t("category_updated") : t("category_created"),
          description: data.message,
        })
        setIsModalOpen(false)
        fetchCategories()
      } else {
        toast({
          title: t("error"),
          description: data.message,
          variant: "destructive",
        })
      }
    } catch (error: any) {
      toast({
        title: t("error"),
        description: error.message,
        variant: "destructive",
      })
    }
  }

  const handleSaveProduct = async (data: FormProductData, files: File[]) => {
    console.log("1. Iniciando handleSaveProduct...");
    setIsSaving(true);
    try {
      const formData = new FormData()
      
      Object.entries(data).forEach(([key, value]) => {
        if (value !== undefined && value !== null) {
          formData.append(key, String(value))
        }
      })
      
      files.forEach((file, index) => {
        formData.append('images', file)
      })

      console.log("2. FormData criado. Enviando para a API...");
      const response = await fetch('/api/products', {
        method: 'POST',
        body: formData
      })

      console.log("3. Resposta da API recebida.", { status: response.status, ok: response.ok });
      
      const result = await response.json();
      console.log("4. Resposta JSON processada:", result);

      if (result.success) {
        toast({
          title: t("product_created"),
          description: result.message,
        })
        setIsProductModalOpen(false)
        fetchProducts()
      } else {
        toast({
          title: t("error"),
          description: result.message || "Erro desconhecido da API.",
          variant: "destructive",
        })
      }
    } catch (error: any) {
      console.error("5. ERRO CAPTURADO no handleSaveProduct:", error);
      toast({
        title: t("error"),
        description: error.message,
        variant: "destructive",
      })
    } finally {
      console.log("6. Bloco FINALLY executado.");
      setIsSaving(false);
    }
  }

  const generateFlatData = (categories: Category[]): FlatHierarchy[] => {
    const flat: FlatHierarchy[] = []
    
    categories.forEach(category => {
      if (category.grupos && category.grupos.length > 0) {
        category.grupos.forEach(group => {
          if (group.subgrupos && group.subgrupos.length > 0) {
            group.subgrupos.forEach(subgrupo => {
              flat.push({
                id: `${category.id}-${group.id}-${subgrupo.id}`,
                categoryId: category.id,
                categoryName: category.nome,
                categoryDescription: category.descricao,
                groupName: group.nome,
                subgrupoName: subgrupo.nome,
                productCount: subgrupo.produtos,
                originalCategory: category
              })
            })
          } else {
            flat.push({
              id: `${category.id}-${group.id}`,
              categoryId: category.id,
              categoryName: category.nome,
              categoryDescription: category.descricao,
              groupName: group.nome,
              subgrupoName: '',
              productCount: group.produtos,
              originalCategory: category
            })
          }
        })
      } else {
        flat.push({
          id: `${category.id}`,
          categoryId: category.id,
          categoryName: category.nome,
          categoryDescription: category.descricao,
          groupName: '',
          subgrupoName: '',
          productCount: category.produtos,
          originalCategory: category
        })
      }
    })
    
    return flat
  }

  const handleOpenNewProductModal = async () => {
    setIsSaving(true);
    try {
      const response = await fetch('/api/products/next-code');
      const data = await response.json();
      if (data.success) {
        setProductInitialData({ codigo: data.nextCode });
        setIsProductModalOpen(true);
      } else {
        toast({
          title: t("error"),
          description: data.message || t("error_generating_code"),
          variant: "destructive",
        });
      }
    } catch (error) {
      toast({
        title: t("network_error"),
        description: t("error_connecting_api"),
        variant: "destructive",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleSaveGroup = async () => {
    try {
      const response = await fetch('/api/product-groups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: groupFormData.name,
          categoria_id: groupFormData.categoryId,
          descricao: groupFormData.description,
          codigo: groupFormData.code
        })
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: t("group_created"),
          description: data.message,
        })
        setIsGroupModalOpen(false)
        setGroupFormData({ name: '', categoryId: '', description: '', code: '' })
        fetchCategories()
      } else {
        toast({
          title: t("error"),
          description: data.message,
          variant: "destructive",
        })
      }
    } catch (error: any) {
      toast({
        title: t("error"),
        description: error.message,
        variant: "destructive",
      })
    }
  }

  const handleSaveSubgroup = async () => {
    try {
      const response = await fetch('/api/product-subgroups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          nome: subgroupFormData.name,
          grupo_id: subgroupFormData.groupId,
          descricao: subgroupFormData.description,
          codigo: subgroupFormData.code
        })
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: t("subgroup_created"),
          description: data.message,
        })
        setIsSubgroupModalOpen(false)
        setSubgroupFormData({ name: '', groupId: '', description: '', code: '' })
        fetchCategories()
      } else {
        toast({
          title: t("error"),
          description: data.message,
          variant: "destructive",
        })
      }
    } catch (error: any) {
      toast({
        title: t("error"),
        description: error.message,
        variant: "destructive",
      })
    }
  }

  const handleCloseGroupModal = () => {
    setIsGroupModalOpen(false)
    setGroupFormData({ name: '', categoryId: '', description: '', code: '' })
  }

  const handleCloseSubgroupModal = () => {
    setIsSubgroupModalOpen(false)
    setSubgroupFormData({ name: '', groupId: '', description: '', code: '' })
  }

  const handleCloseProductModal = () => {
    setIsProductModalOpen(false)
  }

  const handleToggleActive = async (product: Product) => {
    try {
      const response = await fetch(`/api/products/${product.id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...product,
          ativo: product.ativo === 1 ? 0 : 1
        })
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: t("product_updated"),
          description: data.message,
        })
        fetchProducts()
      } else {
        toast({
          title: t("error"),
          description: data.message,
          variant: "destructive",
        })
      }
    } catch (error: any) {
      toast({
        title: t("error"),
        description: error.message,
        variant: "destructive",
      })
    }
  }

  const openDeleteProductModal = (product: Product) => {
    setProductToDelete(product)
    setIsDeleteProductModalOpen(true)
  }

  const handleDeleteProduct = async () => {
    if (!productToDelete) return

    try {
      const response = await fetch(`/api/products/${productToDelete.id}`, {
        method: 'DELETE'
      })

      const data = await response.json()

      if (data.success) {
        toast({
          title: t("product_deleted"),
          description: data.message,
        })
        setIsDeleteProductModalOpen(false)
        setProductToDelete(null)
        fetchProducts()
      } else {
        toast({
          title: t("error"),
          description: data.message,
          variant: "destructive",
        })
      }
    } catch (error: any) {
      toast({
        title: t("error"),
        description: error.message,
        variant: "destructive",
      })
    }
  }

  const filteredProducts = useMemo(() => {
    return products.filter(product => {
      const matchesSearch = !searchQuery || 
        product.nome.toLowerCase().includes(searchQuery.toLowerCase()) ||
        product.codigo.toLowerCase().includes(searchQuery.toLowerCase())
      
      const matchesCategory = filters.categoryId === "all" || 
        product.category_name === categories.find(c => c.id.toString() === filters.categoryId)?.nome
      
      const matchesGroup = filters.groupId === "all" || 
        product.group_name === categories
          .flatMap(c => c.grupos || [])
          .find(g => g.id.toString() === filters.groupId)?.nome
      
      const matchesSubgroup = filters.subgroupId === "all" || 
        product.subgroup_name === categories
          .flatMap(c => c.grupos || [])
          .flatMap(g => g.subgrupos || [])
          .find(sg => sg.id.toString() === filters.subgroupId)?.nome
      
      return matchesSearch && matchesCategory && matchesGroup && matchesSubgroup
    })
  }, [products, searchQuery, filters, categories])

  if (loading) {
    return (
      <div className="container mx-auto py-6 px-4">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-gray-900 mx-auto mb-4"></div>
            <p>{t("loadingCategories")}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 px-4">
      {/* Header com botão voltar */}
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/register">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{t("categories")}</h1>
          <p className="text-muted-foreground">{t("organizeProductHierarchy")}</p>
        </div>
      </div>

      {/* 4 Cards Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {/* Card Categorias */}
        <Card>
          <CardContent className="p-4 flex flex-col h-full">
            <div className="flex-grow">
              <h3 className="font-semibold text-lg">{t("categories")}</h3>
              <p className="text-2xl font-bold">{counters.categories}</p>
            </div>
            <Button onClick={handleAddNew} className="w-full mt-4">
              <Plus className="h-4 w-4 mr-2" />
              {t("newCategory")}
            </Button>
          </CardContent>
        </Card>
        {/* Card Grupos */}
        <Card>
          <CardContent className="p-4 flex flex-col h-full">
            <div className="flex-grow">
              <h3 className="font-semibold text-lg">{t("groups")}</h3>
              <p className="text-2xl font-bold">{counters.groups}</p>
            </div>
            <Button onClick={() => setIsGroupModalOpen(true)} className="w-full mt-4">
              <Plus className="h-4 w-4 mr-2" />
              {t("newGroup")}
            </Button>
          </CardContent>
        </Card>
        {/* Card Subgrupos */}
        <Card>
          <CardContent className="p-4 flex flex-col h-full">
            <div className="flex-grow">
              <h3 className="font-semibold text-lg">{t("subgroups")}</h3>
              <p className="text-2xl font-bold">{counters.subgroups}</p>
            </div>
            <Button onClick={() => setIsSubgroupModalOpen(true)} className="w-full mt-4">
              <Plus className="h-4 w-4 mr-2" />
              {t("newSubgroup")}
            </Button>
          </CardContent>
        </Card>
        {/* Card Produtos */}
        <Card>
          <CardContent className="p-4 flex flex-col h-full">
            <div className="flex-grow">
              <h3 className="font-semibold text-lg">{t("products")}</h3>
              <p className="text-2xl font-bold">{counters.products}</p>
            </div>
            <Button onClick={handleOpenNewProductModal} className="w-full mt-4">
              <Plus className="h-4 w-4 mr-2" />
              {t("newProduct")}
            </Button>
          </CardContent>
        </Card>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 font-medium">Erro:</p>
          <p className="text-red-600">{error}</p>
        </div>
      )}

      {/* Products Section */}
      <Card className="mb-8">
        <CardHeader>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <CardTitle>{t("products")}</CardTitle>
              <p className="text-muted-foreground">{t("organizeProductHierarchy")}</p>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          {/* Search and Filters */}
          <div className="flex flex-col md:flex-row gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t("searchProducts")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={filters.categoryId} onValueChange={(value) => handleFilterChange('categoryId', value)}>
              <SelectTrigger className="w-[200px]">
                <SelectValue placeholder={t("allCategories")} />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("allCategories")}</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id.toString()}>
                    {category.nome}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Products Table */}
          {loadingProducts ? (
            <div className="flex items-center justify-center h-32">
              <div className="text-center">
                <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-gray-900 mx-auto mb-2"></div>
                <p className="text-sm text-muted-foreground">{t("loadingProducts")}</p>
              </div>
            </div>
          ) : errorProducts ? (
            <div className="text-center py-8">
              <p className="text-red-600">{errorProducts}</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("code")}</TableHead>
                    <TableHead>{t("name")}</TableHead>
                    <TableHead>{t("category")}</TableHead>
                    <TableHead>{t("group")}</TableHead>
                    <TableHead>{t("subgroup")}</TableHead>
                    <TableHead>{t("price")}</TableHead>
                    <TableHead>{t("status")}</TableHead>
                    <TableHead>{t("actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredProducts.map((product) => (
                    <TableRow key={product.id}>
                      <TableCell>{product.codigo}</TableCell>
                      <TableCell>
                          <div className="flex items-center gap-3">
                              <img 
                                  src={product.imagem_url || '/placeholder.jpg'} 
                                  alt={product.nome} 
                                  className="w-10 h-10 object-cover rounded-md"
                                  onError={(e) => { e.currentTarget.src = '/placeholder.jpg'; }}
                              />
                              <span className="font-medium">{product.nome}</span>
                          </div>
                      </TableCell>
                      <TableCell>{product.category_name}</TableCell>
                      <TableCell>{product.group_name}</TableCell>
                      <TableCell>{product.subgroup_name}</TableCell>
                      <TableCell>{product.preco_base ? `${product.moeda} ${Number(product.preco_base).toFixed(2)}` : 'N/A'}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={!!product.ativo}
                            onCheckedChange={() => handleToggleActive(product)}
                          />
                          <Badge variant={product.ativo === 1 ? "default" : "secondary"}>
                            {product.ativo === 1 ? t("active") : t("inactive")}
                          </Badge>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Link href={`/admin/products/${product.id}/edit`}>
                            <Button variant="outline" size="sm">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Link href={`/admin/products/${product.id}`}>
                            <Button variant="outline" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => openDeleteProductModal(product)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
              
              {filteredProducts.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">{t("noProductsFound")}</p>
                </div>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Category Modal */}
      <Dialog open={isModalOpen} onOpenChange={setIsModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {editingCategory ? t("editCategory") : t("addCategory")}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="nome">{t("name")}</Label>
              <Input
                id="nome"
                name="nome"
                value={formData.nome || ""}
                onChange={handleInputChange}
                placeholder={t("categoryName")}
              />
            </div>
            <div>
              <Label htmlFor="codigo">{t("code")}</Label>
              <Input
                id="codigo"
                name="codigo"
                value={formData.codigo || ""}
                onChange={handleInputChange}
                placeholder={t("categoryCode")}
              />
            </div>
            <div>
              <Label htmlFor="descricao">{t("description")}</Label>
              <Textarea
                id="descricao"
                name="descricao"
                value={formData.descricao || ""}
                onChange={handleInputChange}
                placeholder={t("categoryDescription")}
              />
            </div>
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline">{t("cancel")}</Button>
            </DialogClose>
            <Button onClick={handleSave}>
              {editingCategory ? t("update") : t("create")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Group Modal */}
      <Dialog open={isGroupModalOpen} onOpenChange={setIsGroupModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("addGroup")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="groupName">{t("name")}</Label>
              <Input
                id="groupName"
                value={groupFormData.name}
                onChange={(e) => setGroupFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder={t("groupName")}
              />
            </div>
            <div>
              <Label htmlFor="groupCategory">{t("category")}</Label>
              <Select value={groupFormData.categoryId} onValueChange={(value) => setGroupFormData(prev => ({ ...prev, categoryId: value }))}>
                <SelectTrigger>
                  <SelectValue placeholder={t("selectCategory")} />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id.toString()}>
                      {category.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="groupCode">{t("code")}</Label>
              <Input
                id="groupCode"
                value={groupFormData.code}
                onChange={(e) => setGroupFormData(prev => ({ ...prev, code: e.target.value }))}
                placeholder={t("groupCode")}
              />
            </div>
            <div>
              <Label htmlFor="groupDescription">{t("description")}</Label>
              <Textarea
                id="groupDescription"
                value={groupFormData.description}
                onChange={(e) => setGroupFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder={t("groupDescription")}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleCloseGroupModal}>
              {t("cancel")}
            </Button>
            <Button onClick={handleSaveGroup}>
              {t("create")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Subgroup Modal */}
      <Dialog open={isSubgroupModalOpen} onOpenChange={setIsSubgroupModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("addSubgroup")}</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <Label htmlFor="subgroupName">{t("name")}</Label>
              <Input
                id="subgroupName"
                value={subgroupFormData.name}
                onChange={(e) => setSubgroupFormData(prev => ({ ...prev, name: e.target.value }))}
                placeholder={t("subgroupName")}
              />
            </div>
            <div>
              <Label htmlFor="subgroupCategory">{t("category")}</Label>
              <Select value={selectedCategoryForSubgroup} onValueChange={setSelectedCategoryForSubgroup}>
                <SelectTrigger>
                  <SelectValue placeholder={t("selectCategory")} />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category.id} value={category.id.toString()}>
                      {category.nome}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="subgroupGroup">{t("group")}</Label>
              <Select 
                value={subgroupFormData.groupId} 
                onValueChange={(value) => setSubgroupFormData(prev => ({ ...prev, groupId: value }))}
                disabled={!selectedCategoryForSubgroup}
              >
                <SelectTrigger>
                  <SelectValue placeholder={t("selectGroup")} />
                </SelectTrigger>
                <SelectContent>
                  {categories
                    .find(c => c.id.toString() === selectedCategoryForSubgroup)
                    ?.grupos?.map((group) => (
                      <SelectItem key={group.id} value={group.id.toString()}>
                        {group.nome}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label htmlFor="subgroupCode">{t("code")}</Label>
              <Input
                id="subgroupCode"
                value={subgroupFormData.code}
                onChange={(e) => setSubgroupFormData(prev => ({ ...prev, code: e.target.value }))}
                placeholder={t("subgroupCode")}
              />
            </div>
            <div>
              <Label htmlFor="subgroupDescription">{t("description")}</Label>
              <Textarea
                id="subgroupDescription"
                value={subgroupFormData.description}
                onChange={(e) => setSubgroupFormData(prev => ({ ...prev, description: e.target.value }))}
                placeholder={t("subgroupDescription")}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={handleCloseSubgroupModal}>
              {t("cancel")}
            </Button>
            <Button onClick={handleSaveSubgroup}>
              {t("create")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Product Modal */}
      <Dialog open={isProductModalOpen} onOpenChange={setIsProductModalOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{t("newProduct")}</DialogTitle>
          </DialogHeader>
          <ProductForm 
            initialData={productInitialData || {}}
            onSubmit={handleSaveProduct} 
            onCancel={() => setIsProductModalOpen(false)}
            saving={isSaving}
            isEdit={false}
          />
        </DialogContent>
      </Dialog>

      {/* Delete Product Modal */}
      <Dialog open={isDeleteProductModalOpen} onOpenChange={setIsDeleteProductModalOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("deleteProduct")}</DialogTitle>
          </DialogHeader>
          <p>
            {t("confirmDeleteProduct")} <strong>{productToDelete?.nome}</strong>?
          </p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteProductModalOpen(false)}>
              {t("cancel")}
            </Button>
            <Button variant="destructive" onClick={handleDeleteProduct}>
              {t("delete")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
} 