"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { ShoppingCart, Plus, Minus, Trash2, DollarSign, Package, ArrowRight } from "lucide-react"
import Image from "next/image"
import { useTranslation } from "@/lib/TranslationProvider"

interface CartItem {
  id: number
  nome: string
  codigo: string
  preco_base: number
  quantity: number
  imagem?: string
  main_image?: string
}

interface CartDrawerProps {
  children: React.ReactNode
}

export function CartDrawer({ children }: CartDrawerProps) {
  const { t } = useTranslation()
  const [cart, setCart] = useState<{ [key: number]: number }>({})
  const [cartItems, setCartItems] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(false)
  const [open, setOpen] = useState(false)
  const router = useRouter()

  // Formatar preço em dólar (sem conversão)
  const formatUsdPrice = (price: number) => {
    return `$${price.toFixed(2)}`
  }

  // Carregar carrinho do localStorage
  useEffect(() => {
    const loadCart = () => {
      const savedCart = localStorage.getItem("cart")
      if (savedCart) {
        try {
          const parsedCart = JSON.parse(savedCart)
          setCart(parsedCart)
        } catch (error) {
          console.log("Erro ao carregar carrinho")
        }
      }
    }

    loadCart()

    // Escutar mudanças no localStorage
    const handleStorageChange = () => {
      loadCart()
    }

    window.addEventListener("storage", handleStorageChange)

    // Também escutar eventos customizados para mudanças no carrinho
    window.addEventListener("cartUpdated", handleStorageChange)

    return () => {
      window.removeEventListener("storage", handleStorageChange)
      window.removeEventListener("cartUpdated", handleStorageChange)
    }
  }, [])

  // Buscar detalhes dos produtos no carrinho
  useEffect(() => {
    const fetchCartItems = async () => {
      if (Object.keys(cart).length === 0) {
        setCartItems([])
        return
      }

      setLoading(true)
      try {
        const items: CartItem[] = []

        // Verificar se o usuário está logado
        let customerId = null
        try {
          const authResponse = await fetch("/api/check-current-auth", { credentials: "include" })
          const authData = await authResponse.json()
          if (authData.success && authData.authenticated && authData.user?.type === "cliente") {
            customerId = authData.user.id
            console.log("🔍 Cliente logado no carrinho ID:", customerId)
          }
        } catch (error) {
          console.log("ℹ️ Erro na verificação de auth:", error)
        }

        for (const [productId, quantity] of Object.entries(cart)) {
          if (quantity > 0) {
            // Usar API com preços personalizados se cliente logado
            const apiUrl = customerId 
              ? `/api/products-customer?customerId=${customerId}&productId=${productId}`
              : `/api/products/${productId}`
            
            console.log("📡 Buscando produto no carrinho:", apiUrl)
            
            const response = await fetch(apiUrl)
            const data = await response.json()

            if (data.success && (data.product || data.products)) {
              const product = data.product || (data.products && data.products[0])
              

              

              
              // Buscar imagem do produto
              let imagem = ""
              try {
                const imagesResponse = await fetch(`/api/products/${productId}/images`)
                const imagesData = await imagesResponse.json()
                console.log(`Imagens do produto ${productId}:`, imagesData)
                if (imagesData.success && imagesData.data && imagesData.data.length > 0) {
                  imagem = imagesData.data[0].file_path
                  console.log(`Imagem encontrada para produto ${productId}:`, imagem)
                }
              } catch (imgError) {
                console.log("Erro ao buscar imagem do produto:", imgError)
                // Usar placeholder se não conseguir buscar imagem
              }

              // Usar preço personalizado se disponível, senão usar preço base
              let price = 0
              if (customerId && data.products && data.products[0]) {
                price = Number.parseFloat(data.products[0].preco) || Number.parseFloat(product.preco_original) || Number.parseFloat(product.preco_base) || 0
              } else {
                price = Number.parseFloat(product.preco_base) || 0
              }

              items.push({
                id: product.id,
                nome: product.nome,
                codigo: product.codigo,
                preco_base: price,
                quantity: quantity,
                imagem: imagem || product.imagem_url || product.imagem_principal || `/placeholder.svg?height=80&width=80&text=${encodeURIComponent(product.nome)}`,
              })
              

            }
          }
        }

                        setCartItems(items)
      } catch (error) {
        console.error("Erro ao buscar itens do carrinho:", error)
      } finally {
        setLoading(false)
      }
    }

    fetchCartItems()
  }, [cart])

  // Salvar carrinho no localStorage
  const saveCart = (newCart: { [key: number]: number }) => {
    setCart(newCart)
    localStorage.setItem("cart", JSON.stringify(newCart))
    // Disparar evento customizado
    window.dispatchEvent(new Event("cartUpdated"))
  }

  // Atualizar quantidade
  const updateQuantity = (productId: number, newQuantity: number) => {
    const newCart = { ...cart }
    if (newQuantity <= 0) {
      delete newCart[productId]
    } else {
      newCart[productId] = newQuantity
    }
    saveCart(newCart)
  }

  // Remover item
  const removeItem = (productId: number) => {
    const newCart = { ...cart }
    delete newCart[productId]
    saveCart(newCart)
  }

  // Limpar carrinho
  const clearCart = () => {
    setCart({})
    localStorage.removeItem("cart")
    window.dispatchEvent(new Event("cartUpdated"))
  }

  // Calcular totais
  const getTotalItems = () => {
    return Object.values(cart).reduce((sum, qty) => sum + qty, 0)
  }

  const getTotalPrice = () => {
    return cartItems.reduce((sum, item) => sum + item.preco_base * item.quantity, 0)
  }

  // Finalizar pedido
  const handleCheckout = () => {
    setOpen(false)
    router.push("/products/cart?type=order")
  }

  // Solicitar orçamento
  const handleQuote = () => {
    setOpen(false)
    router.push("/products/cart?type=quote")
  }

  const totalItems = getTotalItems()

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger asChild>{children}</SheetTrigger>
      <SheetContent className="w-[400px] sm:w-[540px]">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <ShoppingCart className="h-5 w-5" />
            {t("shopping_cart")}
            {totalItems > 0 && (
              <Badge variant="secondary">
                {totalItems} {totalItems === 1 ? t("item") : t("items")}
              </Badge>
            )}
          </SheetTitle>
          <SheetDescription>{t("cart_review_subtitle")}</SheetDescription>
        </SheetHeader>

        <div className="flex flex-col h-full">
          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <Package className="h-8 w-8 mx-auto mb-2 text-muted-foreground animate-pulse" />
                <p className="text-sm text-muted-foreground">{t("loading")}</p>
              </div>
            </div>
          ) : totalItems === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <div className="text-center">
                <ShoppingCart className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="font-semibold mb-2">{t("cart_empty")}</h3>
                <p className="text-sm text-muted-foreground mb-4">{t("add_products_to_start_shopping")}</p>
                <Button onClick={() => setOpen(false)}>{t("continue_shopping")}</Button>
              </div>
            </div>
          ) : (
            <>
              {/* Lista de itens - área rolável */}
              <ScrollArea className="flex-1 mt-6 mb-4" style={{ maxHeight: 'calc(100vh - 260px)' }}>
                <div className="space-y-4">
                  {cartItems.map((item) => (
                    <div key={item.id} className="flex gap-3 p-3 border rounded-lg">
                      {/* Imagem */}
                      <div className="w-20 h-20 relative bg-gray-50 rounded-md overflow-hidden flex-shrink-0 flex items-center justify-center mr-2">
                        <Image
                          src={item.imagem || item.main_image || "/placeholder.svg?height=80&width=80&text=" + encodeURIComponent(item.nome)}
                          alt={item.nome}
                          fill
                          className="object-contain"
                          onError={(e) => {
                            // Se a imagem falhar, usar placeholder
                            const target = e.target as HTMLImageElement;
                            target.src = `/placeholder.svg?height=80&width=80&text=${encodeURIComponent(item.nome)}`;
                          }}
                        />
                      </div>

                      {/* Informações */}
                      <div className="flex-1 min-w-0 flex flex-col justify-between">
                        <div>
                          <h4 className="font-medium text-sm truncate">{item.nome}</h4>
                          <p className="text-xs text-muted-foreground">{item.codigo}</p>
                          <p className="text-sm font-semibold text-green-600">{formatUsdPrice(item.preco_base)}</p>
                        </div>
                        {/* Controles de quantidade e remover - linha horizontal */}
                        <div className="flex items-center gap-2 mt-2">
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7 p-0 border-r-0 rounded-r-none"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            aria-label="Aumentar"
                          >
                            <span className="sr-only">Aumentar</span>
                            <svg width="16" height="16" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" strokeWidth="2" d="M12 5v14m7-7H5"/></svg>
                          </Button>
                          <input
                            type="number"
                            min={1}
                            value={item.quantity}
                            onChange={e => {
                              const val = Math.max(1, Number(e.target.value) || 1);
                              updateQuantity(item.id, val);
                            }}
                            className="w-10 text-center border-t border-b border-gray-300 focus:outline-none"
                            style={{ MozAppearance: 'textfield' }}
                          />
                          <Button
                            variant="outline"
                            size="icon"
                            className="h-7 w-7 p-0 border-l-0 rounded-l-none"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            aria-label="Diminuir"
                            disabled={item.quantity <= 1}
                          >
                            <span className="sr-only">Diminuir</span>
                            <svg width="16" height="16" fill="none" viewBox="0 0 24 24"><path stroke="currentColor" strokeWidth="2" d="M5 12h14"/></svg>
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-7 w-7 text-red-500 hover:text-red-700 ml-2"
                            onClick={() => removeItem(item.id)}
                            aria-label="Remover"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>

              {/* Rodapé fixo */}
              <div className="sticky bottom-0 left-0 right-0 bg-white pt-2 pb-4 border-t z-10">
                <div className="space-y-4 px-1">
                  <div className="flex justify-between items-center">
                    <span className="font-medium">{t("total")} ({totalItems} {t("items")}):</span>
                    <div className="flex items-center gap-1">
                      <span className="font-bold text-lg">{formatUsdPrice(getTotalPrice())}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <Button variant="destructive" className="flex-1" onClick={clearCart}>
                      {t("clear_cart")}
                    </Button>
                    <Button className="flex-1" onClick={handleCheckout}>
                      {t("finalize_order")}
                      <ArrowRight className="ml-2 h-4 w-4" />
                    </Button>
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </SheetContent>
    </Sheet>
  )
}

