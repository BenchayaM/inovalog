"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  Search,
  ShoppingCart,
  Plus,
  Filter,
  Package,
  ImageIcon,
  Star,
  Heart,
  Eye,
  DollarSign,
  ArrowLeft,
  ChevronRight,
} from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { LoadingState, useLoadingState } from "@/components/ui/loading-states"

interface Product {
  id: number
  nome: string
  descricao: string
  preco: number
  categoria_id: number
  grupo_id: number
  subgrupo_id: number
  imagem?: string
  main_image?: string
  disponivel: boolean
  rating?: number
  reviews?: number
}

interface Category {
  id: number
  codigo: string
  nome: string
  color: string
}

interface Group {
  id: number
  codigo: string
  nome: string
  categoria_id: number
  color: string
}

interface Subgroup {
  id: number
  codigo: string
  nome: string
  grupo_id: number
  color: string
}

// Array de cores para cards
const cardColors = [
  "bg-blue-500",
  "bg-green-500",
  "bg-yellow-500",
  "bg-purple-500",
  "bg-pink-500",
  "bg-indigo-500",
  "bg-red-500",
  "bg-orange-500",
  "bg-teal-500",
  "bg-cyan-500",
  "bg-lime-500",
  "bg-emerald-500",
]

type NavigationLevel = "categories" | "groups" | "subgroups" | "products"

interface NavigationState {
  level: NavigationLevel
  selectedCategory?: Category
  selectedGroup?: Group
  selectedSubgroup?: Subgroup
}

export default function ProductsPage() {
  const { t } = useTranslation()
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [groups, setGroups] = useState<Group[]>([])
  const [subgroups, setSubgroups] = useState<Subgroup[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [quantities, setQuantities] = useState<{ [key: number]: number }>({})
  const router = useRouter()
  
  // Usar o hook de loading states
  const { loadingStates, setLoading, isLoading } = useLoadingState()

  // Estado de navegação
  const [navigation, setNavigation] = useState<NavigationState>({
    level: "categories",
  })

  // Formatar preço em dólar (sem conversão)
  const formatUsdPrice = (price: number) => {
    return `$${price.toFixed(2)}`
  }

  // Buscar categorias
  useEffect(() => {
    const fetchInitialData = async () => {
      try {
        setLoading("initial", true)
        
        // Buscar categorias
        const categoriesResponse = await fetch("/api/product-categories")
        const categoriesData = await categoriesResponse.json()

        if (categoriesData.success && categoriesData.data) {
          const categoriesWithColors = categoriesData.data.map((cat: any, index: number) => ({
            id: cat.id,
            codigo: cat.codigo,
            nome: cat.nome,
            color: cardColors[index % cardColors.length],
          }))
          setCategories(categoriesWithColors)
        }

        // Buscar produtos em destaque para a página inicial
        // Verificar se o cliente está logado
        let customerId = null
        try {
                  const authResponse = await fetch("/api/check-current-auth", { credentials: "include" })
        const authData = await authResponse.json()
        if (authData.success && authData.authenticated && authData.user?.type === "cliente") {
          customerId = authData.user.id
          console.log("🔍 Cliente logado ID (inicial):", customerId)
        }
        } catch (error) {
          console.log("ℹ️ Cliente não logado ou erro na verificação (inicial)")
        }

        let apiUrl
        if (customerId) {
          // Se cliente logado, usar products-catalog com customer_id
          apiUrl = `/api/products-catalog?page=1&limit=20&customer_id=${customerId}`
        } else {
          // Se não logado, usar products-catalog sem customer_id
          apiUrl = "/api/products-catalog?page=1&limit=20"
        }
        
        console.log("📡 Usando API (inicial):", apiUrl)
        
        const productsResponse = await fetch(apiUrl)
        const productsData = await productsResponse.json()

        if (productsData.success && productsData.products) {
          setProducts(productsData.products)
          console.log("✅ Produtos iniciais carregados:", productsData.products.length)
        }

        setLoading("initial", false)
      } catch (error) {
        console.error("❌ Erro ao buscar dados iniciais:", error)
        setLoading("initial", false)
      }
    }

    fetchInitialData()
  }, [])

  // Buscar grupos quando categoria é selecionada
  const fetchGroups = async (categoryId: number) => {
    try {
      const response = await fetch(`/api/product-groups?categoria_id=${categoryId}`)
      const data = await response.json()

      if (data.success && data.data) {
        const groupsWithColors = data.data.map((group: any, index: number) => ({
          id: group.id,
          codigo: group.codigo,
          nome: group.nome,
          categoria_id: group.categoria_id,
          color: cardColors[index % cardColors.length],
        }))
        setGroups(groupsWithColors)
      }
    } catch (error) {
      console.error("❌ Erro ao buscar grupos:", error)
    }
  }

  // Buscar subgrupos quando grupo é selecionado
  const fetchSubgroups = async (groupId: number) => {
    try {
      const response = await fetch(`/api/product-subgroups?grupo_id=${groupId}`)
      const data = await response.json()

      if (data.success && data.data) {
        const subgroupsWithColors = data.data.map((subgroup: any, index: number) => ({
          id: subgroup.id,
          codigo: subgroup.codigo,
          nome: subgroup.nome,
          grupo_id: subgroup.grupo_id,
          color: cardColors[index % cardColors.length],
        }))
        setSubgroups(subgroupsWithColors)
      }
    } catch (error) {
      console.error("❌ Erro ao buscar subgrupos:", error)
    }
  }

  // Buscar produtos
  const fetchProducts = async (
    filters: {
      categoria_id?: number
      grupo_id?: number
      subgrupo_id?: number
      search?: string
    } = {},
  ) => {
    try {
      setLoading("products", true)
      
      // Verificar se o cliente está logado
      let customerId = null
      try {
        const authResponse = await fetch("/api/check-current-auth", { credentials: "include" })
        const authData = await authResponse.json()
        if (authData.success && authData.authenticated && authData.user?.type === "cliente") {
          customerId = authData.user.id
          console.log("🔍 Cliente logado ID:", customerId)
        }
      } catch (error) {
        console.log("ℹ️ Cliente não logado ou erro na verificação")
      }

      const params = new URLSearchParams({
        page: "1",
        limit: "50",
        search: filters.search || searchQuery,
      })

      if (filters.categoria_id) params.append("categoria_id", filters.categoria_id.toString())
      if (filters.grupo_id) params.append("grupo_id", filters.grupo_id.toString())
      if (filters.subgrupo_id) params.append("subgrupo_id", filters.subgrupo_id.toString())

      // Usar API apropriada baseada no status de login
      let apiUrl
      if (customerId) {
        // Se cliente logado, usar products-catalog com customer_id
        params.append("customer_id", customerId.toString())
        apiUrl = `/api/products-catalog?${params}`
      } else {
        // Se não logado, usar products-catalog sem customer_id
        apiUrl = `/api/products-catalog?${params}`
      }
      
      console.log("📡 Usando API:", apiUrl)

      const response = await fetch(apiUrl)
      const data = await response.json()

      if (data.success && data.products) {
        setProducts(data.products)
        console.log("✅ Produtos carregados:", data.products.length)
      } else {
        setProducts([])
      }
    } catch (error) {
      console.error("❌ Erro ao buscar produtos:", error)
      setProducts([])
    } finally {
      setLoading("products", false)
    }
  }

  // Navegar para categoria
  const navigateToCategory = async (category: Category) => {
    setNavigation({
      level: "groups",
      selectedCategory: category,
    })
    await fetchGroups(category.id)
    await fetchProducts({ categoria_id: category.id })
  }

  // Navegar para grupo
  const navigateToGroup = async (group: Group) => {
    setNavigation({
      ...navigation,
      level: "subgroups",
      selectedGroup: group,
    })
    await fetchSubgroups(group.id)
    await fetchProducts({ grupo_id: group.id })
  }

  // Navegar para subgrupo
  const navigateToSubgroup = async (subgroup: Subgroup) => {
    setNavigation({
      ...navigation,
      level: "products",
      selectedSubgroup: subgroup,
    })
    await fetchProducts({ subgrupo_id: subgroup.id })
  }

  // Voltar ao nível anterior
  const navigateBack = async () => {
    switch (navigation.level) {
      case "groups":
        setNavigation({ level: "categories" })
        setProducts([])
        break
      case "subgroups":
        setNavigation({
          level: "groups",
          selectedCategory: navigation.selectedCategory,
        })
        if (navigation.selectedCategory) {
          await fetchGroups(navigation.selectedCategory.id)
          await fetchProducts({ categoria_id: navigation.selectedCategory.id })
        }
        break
      case "products":
        setNavigation({
          level: "subgroups",
          selectedCategory: navigation.selectedCategory,
          selectedGroup: navigation.selectedGroup,
        })
        if (navigation.selectedGroup) {
          await fetchSubgroups(navigation.selectedGroup.id)
          await fetchProducts({ grupo_id: navigation.selectedGroup.id })
        }
        break
    }
  }

  // Funções do carrinho
  const addToCart = (productId: number, qty?: number) => {
    const quantity = qty !== undefined ? qty : (quantities[productId] || 1)
    
    // Obter carrinho atual do localStorage
    const savedCart = localStorage.getItem("cart")
    const currentCart = savedCart ? JSON.parse(savedCart) : {}
    
    // Adicionar ou atualizar quantidade
    if (currentCart[productId]) {
      currentCart[productId] += quantity
    } else {
      currentCart[productId] = quantity
    }
    
    // Salvar no localStorage
    localStorage.setItem("cart", JSON.stringify(currentCart))
    
    // Disparar evento de atualização
    window.dispatchEvent(new Event("cartUpdated"))
    
    // Mostrar feedback visual (opcional)
    const product = products.find(p => p.id === productId)
    if (product) {
      // Você pode adicionar um toast ou notificação aqui
      console.log(`Produto ${product.nome} adicionado ao carrinho`)
    }
  }

  const removeFromCart = (productId: number) => {
    const savedCart = localStorage.getItem("cart")
    if (savedCart) {
      const currentCart = JSON.parse(savedCart)
      if (currentCart[productId] > 1) {
        currentCart[productId]--
      } else {
        delete currentCart[productId]
      }
      localStorage.setItem("cart", JSON.stringify(currentCart))
      window.dispatchEvent(new Event("cartUpdated"))
    }
  }

  const getTotalItems = () => {
    const savedCart = localStorage.getItem("cart")
    if (!savedCart) return 0
    const currentCart = JSON.parse(savedCart) as { [key: number]: number }
    return Object.values(currentCart).reduce((sum: number, qty: number) => sum + qty, 0)
  }

  const getTotalPrice = () => {
    const savedCart = localStorage.getItem("cart")
    if (!savedCart) return 0
    const currentCart = JSON.parse(savedCart) as { [key: number]: number }
    return Object.entries(currentCart).reduce((sum: number, [productId, qty]: [string, number]) => {
      const product = products.find((p) => p.id === Number.parseInt(productId))
      if (!product) return sum
      return sum + product.preco * qty
    }, 0)
  }

  // Filtrar itens por busca
  const filterBySearch = (items: any[], searchTerm: string) => {
    if (!searchTerm) return items
    return items.filter((item) => item.nome.toLowerCase().includes(searchTerm.toLowerCase()))
  }

  const navigateToProduct = (productId: number) => {
    router.push(`/products/${productId}`)
  }

  if (isLoading("initial") && navigation.level !== "categories") {
    return (
      <div className="container mx-auto p-4 md:p-6">
        <LoadingState type="product" message="Carregando produtos..." />
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      {/* Carrinho Flutuante */}
      {/* (REMOVIDO O POPUP FLUTUANTE DO CARRINHO) */}

      {/* Breadcrumb e Navegação */}
      <Card>
        <CardContent className="p-4">
          <div className="flex flex-col gap-4">
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <span
                className={`cursor-pointer hover:text-primary ${navigation.level === "categories" ? "text-primary font-medium" : ""}`}
                onClick={() => setNavigation({ level: "categories" })}
              >
                {t('categories')}
              </span>

              {navigation.selectedCategory && (
                <>
                  <ChevronRight className="h-4 w-4" />
                  <span
                    className={`cursor-pointer hover:text-primary ${navigation.level === "groups" ? "text-primary font-medium" : ""}`}
                    onClick={() => navigateToCategory(navigation.selectedCategory!)}
                  >
                    {navigation.selectedCategory.nome}
                  </span>
                </>
              )}

              {navigation.selectedGroup && (
                <>
                  <ChevronRight className="h-4 w-4" />
                  <span
                    className={`cursor-pointer hover:text-primary ${navigation.level === "subgroups" ? "text-primary font-medium" : ""}`}
                    onClick={() => navigateToGroup(navigation.selectedGroup!)}
                  >
                    {navigation.selectedGroup.nome}
                  </span>
                </>
              )}

              {navigation.selectedSubgroup && (
                <>
                  <ChevronRight className="h-4 w-4" />
                  <span className="text-primary font-medium">{navigation.selectedSubgroup.nome}</span>
                </>
              )}
            </div>

            {/* Busca e Controles */}
            <div className="flex flex-col md:flex-row gap-4">
              {navigation.level !== "categories" && (
                <Button variant="outline" onClick={navigateBack} className="w-fit">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Voltar
                </Button>
              )}

              <div className="relative flex-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder={t('search')}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>

              <Button variant="outline" size="icon">
                <Filter className="h-4 w-4" />
              </Button>

              {/* Dropdown de Categorias */}
              <div className="flex gap-2">
                <select
                  className="px-3 py-2 border border-gray-300 rounded-md text-sm bg-white min-w-[150px]"
                  value={navigation.selectedCategory?.id || ""}
                  onChange={(e) => {
                    const categoryId = e.target.value
                    if (categoryId) {
                      const category = categories.find((c) => c.id === Number(categoryId))
                      if (category) {
                        navigateToCategory(category)
                      }
                    } else {
                      setNavigation({ level: "categories" })
                      setProducts([])
                    }
                  }}
                >
                  <option value="">{t('allCategories')}</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.nome}
                    </option>
                  ))}
                </select>

                {navigation.selectedCategory && (
                  <select
                    className="px-3 py-2 border border-gray-300 rounded-md text-sm bg-white min-w-[150px]"
                    value={navigation.selectedGroup?.id || ""}
                    onChange={(e) => {
                      const groupId = e.target.value
                      if (groupId) {
                        const group = groups.find((g) => g.id === Number(groupId))
                        if (group) {
                          navigateToGroup(group)
                        }
                      } else if (navigation.selectedCategory) {
                        navigateToCategory(navigation.selectedCategory)
                      }
                    }}
                  >
                    <option value="">Todos os Grupos</option>
                    {groups.map((group) => (
                      <option key={group.id} value={group.id}>
                        {group.nome}
                      </option>
                    ))}
                  </select>
                )}

                {navigation.selectedGroup && (
                  <select
                    className="px-3 py-2 border border-gray-300 rounded-md text-sm bg-white min-w-[150px]"
                    value={navigation.selectedSubgroup?.id || ""}
                    onChange={(e) => {
                      const subgroupId = e.target.value
                      if (subgroupId) {
                        const subgroup = subgroups.find((s) => s.id === Number(subgroupId))
                        if (subgroup) {
                          navigateToSubgroup(subgroup)
                        }
                      } else if (navigation.selectedGroup) {
                        navigateToGroup(navigation.selectedGroup)
                      }
                    }}
                  >
                    <option value="">Todos os Subgrupos</option>
                    {subgroups.map((subgroup) => (
                      <option key={subgroup.id} value={subgroup.id}>
                        {subgroup.nome}
                      </option>
                    ))}
                  </select>
                )}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Conteúdo Principal */}
      <div className="space-y-6">
        {/* Cards de Navegação (Categorias, Grupos ou Subgrupos) */}
        {navigation.level === "categories" && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {filterBySearch(categories, searchQuery)
              .slice(0, 12)
              .map((category) => (
                <Card
                  key={category.id}
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => navigateToCategory(category)}
                >
                  <CardContent className="p-4 text-center">
                    <div
                      className={`w-12 h-12 ${category.color} rounded-lg mx-auto mb-2 flex items-center justify-center`}
                    >
                      <Package className="h-6 w-6 text-white" />
                    </div>
                    <p className="text-xs font-medium">{category.nome.toUpperCase()}</p>
                  </CardContent>
                </Card>
              ))}
          </div>
        )}

        {navigation.level === "groups" && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {filterBySearch(groups, searchQuery).map((group) => (
              <Card
                key={group.id}
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => navigateToGroup(group)}
              >
                <CardContent className="p-4 text-center">
                  <div className={`w-12 h-12 ${group.color} rounded-lg mx-auto mb-2 flex items-center justify-center`}>
                    <Package className="h-6 w-6 text-white" />
                  </div>
                  <p className="text-xs font-medium">{group.nome.toUpperCase()}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {navigation.level === "subgroups" && (
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {filterBySearch(subgroups, searchQuery).map((subgroup) => (
              <Card
                key={subgroup.id}
                className="cursor-pointer hover:shadow-md transition-shadow"
                onClick={() => navigateToSubgroup(subgroup)}
              >
                <CardContent className="p-4 text-center">
                  <div
                    className={`w-12 h-12 ${subgroup.color} rounded-lg mx-auto mb-2 flex items-center justify-center`}
                  >
                    <Package className="h-6 w-6 text-white" />
                  </div>
                  <p className="text-xs font-medium">{subgroup.nome.toUpperCase()}</p>
                </CardContent>
              </Card>
            ))}
          </div>
        )}

        {/* Cards de Produtos - Aparecer também na página inicial */}
        {products.length > 0 && navigation.level === "categories" && (
          <div>
            <h3 className="text-lg font-semibold mb-4">
              {t('featuredProducts')}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
              {filterBySearch(products, searchQuery).map((product) => (
                <Card
                  key={product.id}
                  className="overflow-hidden hover:shadow-lg transition-shadow group cursor-pointer"
                  onClick={() => navigateToProduct(product.id)}
                >
                  <div className="relative">
                    <div className="aspect-square relative bg-gray-50">
                      {product.imagem ? (
                        <Image
                          src={product.imagem}
                          alt={product.nome}
                          fill
                          className="object-cover group-hover:scale-105 transition-transform"
                        />
                      ) : (
                        <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                          <ImageIcon className="h-12 w-12 text-gray-400" />
                        </div>
                      )}
                    </div>

                    {/* Ações */}
                    <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity space-y-1">
                      <Button size="icon" variant="secondary" className="h-8 w-8">
                        <Heart className="h-4 w-4" />
                      </Button>
                      <Button size="icon" variant="secondary" className="h-8 w-8">
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>

                  <CardContent className="p-3">
                    <div className="space-y-2">
                      {/* Preço em dólar */}
                      <div className="flex items-center">
                        <DollarSign className="h-4 w-4 text-green-600 mr-1" />
                        <p className="text-lg font-bold text-green-600">{formatUsdPrice(product.preco)}</p>
                      </div>

                      {/* Nome */}
                      <h3 className="text-sm font-medium line-clamp-2 min-h-[2.5rem]">{product.nome}</h3>

                      {/* Rating */}
                      {product.rating && (
                        <div className="flex items-center gap-1">
                          <div className="flex">
                            {[...Array(5)].map((_, i) => (
                              <Star
                                key={i}
                                className={`h-3 w-3 ${
                                  i < Math.floor(product.rating!) ? "text-yellow-400 fill-current" : "text-gray-300"
                                }`}
                              />
                            ))}
                          </div>
                          <span className="text-xs text-gray-500">({product.reviews})</span>
                        </div>
                      )}

                      {/* Seletor de quantidade sempre visível */}
                      <div className="flex items-center justify-center gap-2 mt-2">
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7 p-0"
                          onClick={e => {
                            e.stopPropagation();
                            setQuantities(q => ({
                              ...q,
                              [product.id]: Math.max(1, (q[product.id] || 1) - 1)
                            }))
                          }}
                        >
                          -
                        </Button>
                        <span className="font-semibold min-w-[2rem] text-center text-sm">
                          {quantities[product.id] || 1}
                        </span>
                        <Button
                          variant="outline"
                          size="icon"
                          className="h-7 w-7 p-0"
                          onClick={e => {
                            e.stopPropagation();
                            setQuantities(q => ({
                              ...q,
                              [product.id]: (q[product.id] || 1) + 1
                            }))
                          }}
                        >
                          +
                        </Button>
                      </div>

                      {/* Botão Carrinho */}
                      <div className="pt-2">
                        <Button
                          className="w-full h-8 text-xs"
                          onClick={e => {
                            e.stopPropagation();
                            addToCart(product.id, quantities[product.id] || 1);
                            setQuantities(q => ({ ...q, [product.id]: 1 })); // Resetar quantidade para 1
                          }}
                          disabled={!product.disponivel}
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          {t('add')}
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        )}

        {/* Mensagem quando não há produtos */}
        {products.length === 0 && navigation.level !== "categories" && !isLoading("products") && (
          <Card>
            <CardContent className="p-8 text-center">
              <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-semibold mb-2">Nenhum produto encontrado</h3>
              <p className="text-muted-foreground">
                {navigation.level === "products"
                  ? "Este subgrupo ainda não possui produtos cadastrados"
                  : navigation.level === "subgroups"
                    ? "Este grupo ainda não possui subgrupos cadastrados"
                    : "Esta categoria ainda não possui grupos cadastrados"}
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
