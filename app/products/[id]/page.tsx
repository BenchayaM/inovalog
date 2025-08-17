"use client"

import { useState, useEffect } from "react"
import { useParams, useRouter } from "next/navigation"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import {
  ArrowLeft,
  Star,
  Heart,
  Share2,
  Plus,
  Minus,
  ShoppingCart,
  DollarSign,
  Package,
  ImageIcon,
  ZoomIn,
} from "lucide-react"
import Image from "next/image"

interface ProductDetail {
  id: number
  codigo: string
  nome: string
  descricao: string
  preco_base: number
  categoria_nome?: string
  grupo_nome?: string
  subgrupo_nome?: string
  marca?: string
  modelo?: string
  fornecedor_nome?: string
  ativo: boolean
  estoque_atual?: number
  peso_unitario?: number
  comprimento?: number
  largura?: number
  altura?: number
  imagens: string[]
  imagem_url?: string
  rating?: number
  reviews?: number
}

export default function ProductDetailPage() {
  const params = useParams()
  const router = useRouter()
  const productId = params.id as string

  const [product, setProduct] = useState<ProductDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [quantity, setQuantity] = useState(1)
  const [cart, setCart] = useState<{ [key: number]: number }>({})

  // Formatar preço em dólar (sem conversão)
  const formatUsdPrice = (price: number) => {
    return `$${price.toFixed(2)}`
  }

  // Buscar detalhes do produto
  useEffect(() => {
    const fetchProductDetail = async () => {
      try {
        setLoading(true)
        console.log("🔍 Buscando produto ID:", productId)

        const response = await fetch(`/api/products/${productId}`)
        console.log("📡 Status da resposta:", response.status)

        const data = await response.json()
        console.log("📦 Dados recebidos:", data)

        if (data.success && data.product) {
          // Buscar imagens do produto
          let imagens: string[] = []
          try {
            const imagesResponse = await fetch(`/api/products/${productId}/images`)
            const imagesData = await imagesResponse.json()
            if (imagesData.success && imagesData.data) {
              imagens = imagesData.data.map((img: any) => img.file_path)
            }
          } catch (imgError) {
            console.log("⚠️ Erro ao buscar imagens, usando placeholder")
          }

          // Adicione a imagem principal ao início do array, se não estiver presente
          if (data.product.imagem_url && !imagens.includes(data.product.imagem_url)) {
            imagens.unshift(data.product.imagem_url)
          }

          const productDetail: ProductDetail = {
            id: data.product.id,
            codigo: data.product.codigo || "N/A",
            nome: data.product.nome || "Produto sem nome",
            descricao: data.product.descricao || "Descrição não disponível",
            preco_base: Number.parseFloat(data.product.preco_base) || 0,
            categoria_nome: data.product.categoria_nome || "Categoria",
            grupo_nome: data.product.grupo_nome || "Grupo",
            subgrupo_nome: data.product.subgrupo_nome || "Subgrupo",
            marca: data.product.marca,
            modelo: data.product.modelo,
            fornecedor_nome: data.product.fornecedor_nome,
            ativo: Boolean(data.product.ativo),
            estoque_atual: data.product.estoque_atual !== undefined ? data.product.estoque_atual : 0,
            peso_unitario: data.product.peso_unitario,
            comprimento: data.product.comprimento,
            largura: data.product.largura,
            altura: data.product.altura,
            imagens: imagens,
            imagem_url: data.product.imagem_url,
            rating: 4.0 + Math.random() * 1, // rating simulado
            reviews: Math.floor(Math.random() * 200) + 10, // reviews simuladas
          }

          // Se não há imagens, usar placeholder
          if (productDetail.imagens.length === 0 && !productDetail.imagem_url) {
            productDetail.imagens = [
              `/placeholder.svg?height=600&width=600&text=${encodeURIComponent(productDetail.nome)}`,
            ]
          }

          console.log("✅ Produto processado:", productDetail)
          setProduct(productDetail)
        } else {
          console.log("❌ Produto não encontrado na resposta")
          setProduct(null)
        }
      } catch (error) {
        console.error("❌ Erro ao buscar produto:", error)
        setProduct(null)
      } finally {
        setLoading(false)
      }
    }

    if (productId) {
      fetchProductDetail()
    }
  }, [productId])

  // Carregar carrinho do localStorage
  useEffect(() => {
    const savedCart = localStorage.getItem("cart")
    if (savedCart) {
      try {
        setCart(JSON.parse(savedCart))
      } catch (error) {
        console.log("Erro ao carregar carrinho do localStorage")
      }
    }
  }, [])

  // Salvar carrinho no localStorage
  const saveCart = (newCart: { [key: number]: number }) => {
    setCart(newCart)
    localStorage.setItem("cart", JSON.stringify(newCart))
  }

  // Adicionar ao carrinho
  const addToCart = () => {
    if (!product) return

    const newCart = {
      ...cart,
      [product.id]: (cart[product.id] || 0) + quantity,
    }
    saveCart(newCart)

    // Disparar evento de atualização do carrinho
    window.dispatchEvent(new Event("cartUpdated"))

    // Feedback visual
    alert(`${quantity} ${product.nome} adicionado(s) ao carrinho!`)
  }

  // Voltar
  const goBack = () => {
    router.back()
  }

  if (loading) {
    return (
      <div className="container mx-auto p-4 md:p-6">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground animate-pulse" />
            <p className="text-muted-foreground">Carregando produto...</p>
          </div>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="container mx-auto p-4 md:p-6">
        <Card>
          <CardContent className="p-8 text-center">
            <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">Produto não encontrado</h3>
            <p className="text-muted-foreground mb-4">O produto que você está procurando não existe ou foi removido.</p>
            <Button onClick={goBack}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Voltar
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      {/* Header com botão voltar */}
      <div className="flex items-center gap-4">
        <Button variant="outline" onClick={goBack}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Voltar
        </Button>

        <div className="flex-1">
          <div className="text-sm text-muted-foreground">
            {product.categoria_nome} → {product.grupo_nome} → {product.subgrupo_nome}
          </div>
        </div>

        <div className="flex gap-2">
          <Button variant="outline" size="icon">
            <Heart className="h-4 w-4" />
          </Button>
          <Button variant="outline" size="icon">
            <Share2 className="h-4 w-4" />
          </Button>
        </div>
      </div>

      {/* Conteúdo principal */}
      <div className="grid lg:grid-cols-2 gap-8">
        {/* Galeria de imagens */}
        <div className="space-y-4">
          {/* Imagem principal */}
          <Card className="overflow-hidden">
            <div className="aspect-square relative bg-gray-50 group">
              {product.imagens[selectedImageIndex] ? (
                <Image
                  src={product.imagens[selectedImageIndex] || "/placeholder.svg"}
                  alt={product.nome}
                  fill
                  className="object-cover"
                />
              ) : (
                <div className="w-full h-full bg-gray-200 flex items-center justify-center">
                  <ImageIcon className="h-24 w-24 text-gray-400" />
                </div>
              )}

              {/* Botão de zoom */}
              <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                <Button size="icon" variant="secondary">
                  <ZoomIn className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </Card>

          {/* Miniaturas */}
          {product.imagens.length > 1 && (
            <div className="grid grid-cols-4 gap-2">
              {product.imagens.map((image, index) => (
                <Card
                  key={index}
                  className={`overflow-hidden cursor-pointer transition-all ${
                    selectedImageIndex === index ? "ring-2 ring-primary" : "hover:ring-1 hover:ring-gray-300"
                  }`}
                  onClick={() => setSelectedImageIndex(index)}
                >
                  <div className="aspect-square relative bg-gray-50">
                    <Image
                      src={image || "/placeholder.svg"}
                      alt={`${product.nome} ${index + 1}`}
                      fill
                      className="object-cover"
                    />
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>

        {/* Informações do produto */}
        <div className="space-y-6">
          {/* Título e preço */}
          <div>
            <div className="flex items-center gap-2 mb-2">
              <Badge variant="secondary">{product.codigo}</Badge>
              {Boolean(product.ativo) ? (
                <Badge className="bg-green-500">Em estoque</Badge>
              ) : (
                <Badge variant="destructive">Indisponível</Badge>
              )}
            </div>

            <h1 className="text-2xl md:text-3xl font-bold mb-4">{product.nome}</h1>

            {/* Rating */}
            {product.rating && (
              <div className="flex items-center gap-2 mb-4">
                <div className="flex">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className={`h-4 w-4 ${
                        i < Math.floor(product.rating!) ? "text-yellow-400 fill-current" : "text-gray-300"
                      }`}
                    />
                  ))}
                </div>
                <span className="text-sm text-muted-foreground">
                  {product.rating.toFixed(1)} ({product.reviews} avaliações)
                </span>
              </div>
            )}

            {/* Preço */}
            <div className="flex items-center gap-2 mb-6">
              <DollarSign className="h-6 w-6 text-green-600" />
              <span className="text-3xl font-bold text-green-600">{formatUsdPrice(product.preco_base)}</span>
            </div>
          </div>

          <Separator />

          {/* Especificações */}
          <div>
            <h3 className="text-lg font-semibold mb-3">Especificações</h3>
            <div className="grid grid-cols-2 gap-4 text-sm">
              {product.marca && (
                <div>
                  <span className="font-medium">Marca:</span>
                  <span className="ml-2 text-muted-foreground">{product.marca}</span>
                </div>
              )}
              {product.modelo && (
                <div>
                  <span className="font-medium">Modelo:</span>
                  <span className="ml-2 text-muted-foreground">{product.modelo}</span>
                </div>
              )}
              {product.fornecedor_nome && (
                <div>
                  <span className="font-medium">Fornecedor:</span>
                  <span className="ml-2 text-muted-foreground">{product.fornecedor_nome}</span>
                </div>
              )}
              {product.peso_unitario && (
                <div>
                  <span className="font-medium">Peso:</span>
                  <span className="ml-2 text-muted-foreground">{product.peso_unitario}kg</span>
                </div>
              )}
              {(product.comprimento || product.largura || product.altura) && (
                <div>
                  <span className="font-medium">Dimensões:</span>
                  <span className="ml-2 text-muted-foreground">
                    {product.comprimento}x{product.largura}x{product.altura}cm
                  </span>
                </div>
              )}
              {product.estoque_atual !== undefined && (
                <div>
                  <span className="font-medium">Estoque:</span>
                  <span className="ml-2 text-muted-foreground">{product.estoque_atual} unidades</span>
                </div>
              )}
            </div>
          </div>

          <Separator />

          {/* Controles de compra */}
          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium mb-2 block">Quantidade</label>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  disabled={quantity <= 1}
                >
                  <Minus className="h-4 w-4" />
                </Button>
                <span className="font-semibold text-lg min-w-[3rem] text-center">{quantity}</span>
                <Button
                  variant="outline"
                  size="icon"
                  onClick={() => setQuantity(quantity + 1)}
                  disabled={!Boolean(product.ativo) || (product.estoque_atual !== undefined && quantity >= product.estoque_atual)}
                >
                  <Plus className="h-4 w-4" />
                </Button>
              </div>
            </div>

            <div className="flex gap-3">
              <Button className="flex-1" size="lg" onClick={addToCart} disabled={!Boolean(product.ativo) || quantity <= 0}>
                <ShoppingCart className="h-5 w-5 mr-2" />
                Adicionar ao Carrinho
              </Button>
            </div>

            {/* Total */}
            <div className="bg-muted p-4 rounded-lg">
              <div className="flex justify-between items-center">
                <span className="font-medium">Total:</span>
                <span className="text-xl font-bold text-green-600">
                  {formatUsdPrice(product.preco_base * quantity)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Descrição do produto em toda a largura */}
      <div className="mt-8">
        <h3 className="text-lg font-semibold mb-3">Descrição</h3>
        <p className="text-muted-foreground leading-relaxed break-words whitespace-pre-line">
          {product.descricao}
        </p>
      </div>
    </div>
  )
}
