"use client"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { Trash2, Edit, ArrowLeft, CheckCircle } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { useTranslation } from "@/lib/TranslationProvider"

// Tipo de produto
interface Product {
  id: number
  codigo: string
  nome: string
  categoria: string
  preco_base: number | null
  imagem: string
}

// Tipo de item no carrinho
interface CartItem {
  product: Product
  quantity: number
  notes: string
  selected: boolean // Novo campo para seleção
}

export default function CartPage() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const operationType = searchParams.get("type") || "order"
  const { t } = useTranslation()

  // Estado do carrinho
  const [cart, setCart] = useState<CartItem[]>([])
  const [generalNotes, setGeneralNotes] = useState("")
  const [editingItem, setEditingItem] = useState<CartItem | null>(null)
  const [editQuantity, setEditQuantity] = useState(1)
  const [editNotes, setEditNotes] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)
  const [confirmDialogOpen, setConfirmDialogOpen] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)
  const [itemToDelete, setItemToDelete] = useState<CartItem | null>(null)
  const [submissionComplete, setSubmissionComplete] = useState(false)
  const [finalOrderSummary, setFinalOrderSummary] = useState<{
    itemCount: number
    totalValue: number
  } | null>(null)
  const [referenceNumber, setReferenceNumber] = useState("")
  const [loading, setLoading] = useState(true)

  // Formatar preço em dólar (sem conversão)
  const formatUsdPrice = (price: number) => {
    return `$${price.toFixed(2)}`
  }

  // Carregar dados do localStorage
  useEffect(() => {
    const loadCartFromLocalStorage = async () => {
      setLoading(true)
      try {
        // Obter carrinho do localStorage
        const savedCart = localStorage.getItem("cart")
        if (!savedCart) {
          setCart([])
          setLoading(false)
          return
        }

        const cartIds = JSON.parse(savedCart) as { [key: number]: number }
        const cartItems: CartItem[] = []

        // Verificar se o usuário está logado
        let customerId = null
        try {
          const authResponse = await fetch("/api/check-current-auth", { credentials: "include" })
          const authData = await authResponse.json()
          if (authData.success && authData.authenticated && authData.user?.type === "cliente") {
            customerId = authData.user.id
            console.log("🔍 Cliente logado na página de confirmação ID:", customerId)
          }
        } catch (error) {
          console.log("ℹ️ Usuário não logado ou erro na verificação")
        }

        // Buscar detalhes de cada produto
        for (const [productId, quantity] of Object.entries(cartIds)) {
          try {
            // Usar API com preços personalizados se cliente logado
            let apiUrl
            if (customerId) {
              // Se cliente logado, usar products-catalog com customer_id
              apiUrl = `/api/products-catalog?customer_id=${customerId}&page=1&limit=1000`
            } else {
              // Se não logado, usar products normal
              apiUrl = `/api/products/${productId}`
            }
            
            console.log("📡 Buscando produto na página de confirmação:", apiUrl)
            
            let product = null
            let price = 0
            
            if (customerId) {
              // Buscar todos os produtos com preços personalizados
              const response = await fetch(apiUrl)
              const data = await response.json()
              
              if (data.success && data.products) {
                // Encontrar o produto específico
                product = data.products.find((p: any) => p.id.toString() === productId)
                if (product) {
                  price = Number.parseFloat(product.preco) || 0
                }
              }
            } else {
              // Buscar produto individual
              const response = await fetch(apiUrl)
              const data = await response.json()
              
              if (data.success && data.product) {
                product = data.product
                price = Number.parseFloat(product.preco_base) || 0
              }
            }
            
            if (product) {
              // Buscar imagem do produto
              let imagem = ""
              try {
                const imagesResponse = await fetch(`/api/products/${productId}/images`)
                const imagesData = await imagesResponse.json()
                if (imagesData.success && imagesData.images && imagesData.images.length > 0) {
                  imagem = imagesData.images[0].url
                }
              } catch (imgError) {
                console.error("Erro ao buscar imagem:", imgError)
              }

              console.log(`💰 Produto ${productId}: Preço final ${price}`)

              cartItems.push({
                product: {
                  id: product.id,
                  codigo: product.codigo || "N/A",
                  nome: product.nome || "Produto sem nome",
                  categoria: product.categoria || "Categoria",
                  preco_base: price,
                  imagem: imagem || `/placeholder.svg?height=80&width=80&text=${encodeURIComponent(product.nome)}`,
                },
                quantity: quantity,
                notes: "",
                selected: true, // Por padrão, todos os itens são selecionados
              })
            }
          } catch (error) {
            console.error(`Erro ao buscar produto ${productId}:`, error)
          }
        }

        setCart(cartItems)
      } catch (error) {
        console.error("Erro ao carregar carrinho:", error)
      } finally {
        setLoading(false)
      }
    }

    loadCartFromLocalStorage()
  }, [])

  // Calcular total apenas dos itens selecionados
  const calculateTotal = () => {
    return cart.reduce((total, item) => {
      if (item.selected && item.product.preco_base) {
        return total + item.product.preco_base * item.quantity
      }
      return total
    }, 0)
  }

  // Contar itens selecionados
  const getSelectedItemsCount = () => {
    return cart.filter(item => item.selected).length
  }

  // Alternar seleção de item
  const toggleItemSelection = (index: number) => {
    const newCart = [...cart]
    newCart[index].selected = !newCart[index].selected
    setCart(newCart)
  }

  // Selecionar todos os itens
  const selectAllItems = () => {
    const newCart = cart.map(item => ({ ...item, selected: true }))
    setCart(newCart)
  }

  // Desmarcar todos os itens
  const deselectAllItems = () => {
    const newCart = cart.map(item => ({ ...item, selected: false }))
    setCart(newCart)
  }

  // Remover item do carrinho (temporário)
  const handleRemoveItem = (index: number) => {
    // Remover do estado local
    const newCart = [...cart]
    const removedItem = newCart.splice(index, 1)[0]
    setCart(newCart)

    // Remover do localStorage
    const savedCart = localStorage.getItem("cart")
    if (savedCart) {
      const cartObj = JSON.parse(savedCart)
      delete cartObj[removedItem.product.id]
      localStorage.setItem("cart", JSON.stringify(cartObj))
      // Disparar evento de atualização
      window.dispatchEvent(new Event("cartUpdated"))
    }
  }

  // Deletar item permanentemente
  const handleDeleteItem = (item: CartItem) => {
    setItemToDelete(item)
    setDeleteDialogOpen(true)
  }

  // Confirmar deleção permanente
  const confirmDeleteItem = () => {
    if (!itemToDelete) return

    // Remover do estado local
    const newCart = cart.filter(item => item.product.id !== itemToDelete.product.id)
    setCart(newCart)

    // Remover do localStorage
    const savedCart = localStorage.getItem("cart")
    if (savedCart) {
      const cartObj = JSON.parse(savedCart)
      delete cartObj[itemToDelete.product.id]
      localStorage.setItem("cart", JSON.stringify(cartObj))
      // Disparar evento de atualização
      window.dispatchEvent(new Event("cartUpdated"))
    }

    setDeleteDialogOpen(false)
    setItemToDelete(null)
  }

  // Editar item
  const handleEditItem = (item: CartItem) => {
    setEditingItem(item)
    setEditQuantity(item.quantity)
    setEditNotes(item.notes)
    setDialogOpen(true)
  }

  // Salvar edição
  const handleSaveEdit = () => {
    if (editingItem) {
      // Atualizar no estado local
      const newCart = cart.map((item) => {
        if (item.product.id === editingItem.product.id) {
          return {
            ...item,
            quantity: editQuantity,
            notes: editNotes,
          }
        }
        return item
      })
      setCart(newCart)

      // Atualizar no localStorage
      const savedCart = localStorage.getItem("cart")
      if (savedCart) {
        const cartObj = JSON.parse(savedCart)
        cartObj[editingItem.product.id] = editQuantity
        localStorage.setItem("cart", JSON.stringify(cartObj))
        // Disparar evento de atualização
        window.dispatchEvent(new Event("cartUpdated"))
      }

      setDialogOpen(false)
    }
  }

  // Finalizar solicitação
  const handleFinalize = () => {
    const selectedItems = cart.filter(item => item.selected)
    if (selectedItems.length === 0) {
      alert("Selecione pelo menos um item para finalizar o pedido.")
      return
    }
    setConfirmDialogOpen(true)
  }

  // Confirmar envio
  const handleConfirmSubmission = async () => {
    const selectedItems = cart.filter(item => item.selected)
    
    // Salvar valores antes de limpar o carrinho
    const finalSelectedCount = selectedItems.length
    const finalTotal = calculateTotal()
    
    try {
      const response = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: selectedItems.map(item => ({
            product_id: item.product.id,
            quantity: item.quantity,
            notes: item.notes,
          })),
          generalNotes,
          total: finalTotal,
          operationType,
        }),
      });
      const data = await response.json();
      if (data.success && data.referenceNumber) {
        setReferenceNumber(data.referenceNumber);
        
        // Salvar valores finais para exibição na tela de sucesso
        setFinalOrderSummary({
          itemCount: finalSelectedCount,
          totalValue: finalTotal
        });
        
        // Remover apenas os itens selecionados do carrinho
        const remainingItems = cart.filter(item => !item.selected)
        setCart(remainingItems)
        
        // Atualizar localStorage com os itens restantes
        const remainingCartObj: { [key: number]: number } = {}
        remainingItems.forEach(item => {
          remainingCartObj[item.product.id] = item.quantity
        })
        localStorage.setItem("cart", JSON.stringify(remainingCartObj))
        window.dispatchEvent(new Event("cartUpdated"));
        
        setConfirmDialogOpen(false);
        setSubmissionComplete(true);
      } else {
        alert(data.message || "Erro ao salvar pedido.");
      }
    } catch (error) {
      alert("Erro ao salvar pedido.");
    }
  }

  // Voltar para o catálogo
  const handleContinueShopping = () => {
    router.push("/products")
  }

  // Ir para o dashboard
  const handleGoToDashboard = () => {
    router.push("/dashboard")
  }

  // Ver solicitações
  const handleViewRequests = () => {
    if (operationType === "quote") {
      router.push("/quotes")
    } else {
      router.push("/orders")
    }
  }

  if (loading) {
    return (
      <div className="container mx-auto py-6 px-4">
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="h-12 w-12 mx-auto mb-4 rounded-full border-4 border-primary border-t-transparent animate-spin"></div>
            <p className="text-muted-foreground">Carregando seu carrinho...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto py-6 px-4">
      {!submissionComplete ? (
        <>
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
            <div>
              <h1 className="text-2xl font-bold">{t("cart_review_title")}</h1>
              <p className="text-muted-foreground">{t("cart_review_subtitle")}</p>
            </div>
          </div>

          {cart.length > 0 ? (
            <>
              <Card className="mb-6">
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle>{t("selected_items")}</CardTitle>
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={selectAllItems}>
                        {t("select_all")}
                      </Button>
                      <Button variant="outline" size="sm" onClick={deselectAllItems}>
                        {t("deselect_all")}
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead className="w-12">
                          <Checkbox 
                            checked={cart.length > 0 && cart.every(item => item.selected)}
                            onCheckedChange={(checked) => {
                              if (checked) {
                                selectAllItems()
                              } else {
                                deselectAllItems()
                              }
                            }}
                          />
                        </TableHead>
                        <TableHead>{t("product")}</TableHead>
                        <TableHead>{t("code")}</TableHead>
                        <TableHead>{t("quantity")}</TableHead>
                        <TableHead>{t("unit_price")}</TableHead>
                        <TableHead>{t("subtotal")}</TableHead>
                        <TableHead>{t("notes")}</TableHead>
                        <TableHead>{t("actions")}</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {cart.map((item, index) => (
                        <TableRow key={index} className={!item.selected ? "opacity-50" : ""}>
                          <TableCell>
                            <Checkbox 
                              checked={item.selected}
                              onCheckedChange={() => toggleItemSelection(index)}
                            />
                          </TableCell>
                          <TableCell className="font-medium">{item.product.nome}</TableCell>
                          <TableCell>{item.product.codigo}</TableCell>
                          <TableCell>
                            <div className="flex items-center gap-1">
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-7 w-7 p-0 border-r-0 rounded-r-none"
                                onClick={() => {
                                  // Aumentar quantidade
                                  const newCart = [...cart]
                                  newCart[index].quantity = (newCart[index].quantity || 1) + 1
                                  setCart(newCart)
                                  // Atualizar localStorage
                                  const savedCart = localStorage.getItem("cart")
                                  if (savedCart) {
                                    const cartObj = JSON.parse(savedCart)
                                    cartObj[item.product.id] = newCart[index].quantity
                                    localStorage.setItem("cart", JSON.stringify(cartObj))
                                    window.dispatchEvent(new Event("cartUpdated"))
                                  }
                                }}
                                aria-label="Aumentar"
                              >
                                +
                              </Button>
                              <span className="w-8 text-center text-sm">{item.quantity}</span>
                              <Button
                                variant="outline"
                                size="icon"
                                className="h-7 w-7 p-0 border-l-0 rounded-l-none"
                                onClick={() => {
                                  // Diminuir quantidade
                                  if (item.quantity > 1) {
                                    const newCart = [...cart]
                                    newCart[index].quantity = newCart[index].quantity - 1
                                    setCart(newCart)
                                    // Atualizar localStorage
                                    const savedCart = localStorage.getItem("cart")
                                    if (savedCart) {
                                      const cartObj = JSON.parse(savedCart)
                                      cartObj[item.product.id] = newCart[index].quantity
                                      localStorage.setItem("cart", JSON.stringify(cartObj))
                                      window.dispatchEvent(new Event("cartUpdated"))
                                    }
                                  }
                                }}
                                aria-label="Diminuir"
                                disabled={item.quantity <= 1}
                              >
                                -
                              </Button>
                            </div>
                          </TableCell>
                          <TableCell>
                            {item.product.preco_base ? `$ ${formatUsdPrice(item.product.preco_base)}` : t("upon_request")}
                          </TableCell>
                          <TableCell>
                            {item.product.preco_base
                              ? `$ ${formatUsdPrice(item.product.preco_base * item.quantity)}`
                              : "-"}
                          </TableCell>
                          <TableCell className="max-w-[200px] truncate">{item.notes || "-"}</TableCell>
                          <TableCell>
                            <div className="flex gap-2">
                              <Button variant="ghost" size="icon" onClick={() => handleDeleteItem(item)}>
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </CardContent>
                <CardFooter className="flex justify-between">
                  <div>
                    <p className="text-sm text-muted-foreground">
                      {getSelectedItemsCount()} {t('of')} {cart.length} {t('itemsSelected')}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {operationType === "quote"
                        ? t("values_upon_request")
                        : t("order_total")}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-muted-foreground">{t("estimated_total")}:</p>
                    <p className="text-xl font-bold">$ {formatUsdPrice(calculateTotal())}</p>
                  </div>
                </CardFooter>
              </Card>

              <Card className="mb-6">
                <CardHeader>
                  <CardTitle>{t("general_notes")}</CardTitle>
                </CardHeader>
                <CardContent>
                  <Textarea
                    placeholder={t("add_general_notes")}
                    value={generalNotes}
                    onChange={(e) => setGeneralNotes(e.target.value)}
                    rows={4}
                  />
                </CardContent>
              </Card>

              <div className="flex justify-between mt-6">
                <Button variant="outline" onClick={handleContinueShopping} className="gap-2">
                  <ArrowLeft className="h-4 w-4" />
                  {t("continue_selecting")}
                </Button>
                <Button 
                  onClick={handleFinalize}
                  disabled={getSelectedItemsCount() === 0}
                >
                  {t("finalize_request")} ({getSelectedItemsCount()} {t('items')})
                </Button>
              </div>
            </>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <p className="text-muted-foreground mb-4">{t("cart_empty")}</p>
                <Button onClick={handleContinueShopping}>{t("select_products")}</Button>
              </CardContent>
            </Card>
          )}

          {/* Diálogo de edição de item */}
          <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("edit_item")}</DialogTitle>
                <DialogDescription>
                  {editingItem?.product.nome} - {editingItem?.product.codigo}
                </DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 py-4">
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="edit-quantity" className="text-right">
                    {t("quantity")}
                  </Label>
                  <Input
                    id="edit-quantity"
                    type="number"
                    value={editQuantity}
                    onChange={(e) => setEditQuantity(Number.parseInt(e.target.value) || 1)}
                    min={1}
                    className="col-span-3"
                  />
                </div>
                <div className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor="edit-notes" className="text-right">
                    {t("notes")}
                  </Label>
                  <Textarea
                    id="edit-notes"
                    value={editNotes}
                    onChange={(e) => setEditNotes(e.target.value)}
                    placeholder={t("add_item_notes")}
                    className="col-span-3"
                  />
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setDialogOpen(false)}>
                  {t("cancel")}
                </Button>
                <Button onClick={handleSaveEdit}>{t("save_changes")}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>

          {/* Diálogo de confirmação */}
          <Dialog open={confirmDialogOpen} onOpenChange={setConfirmDialogOpen}>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>{t("confirm_submission")}</DialogTitle>
                <DialogDescription>
                  {t("about_to_submit", { type: operationType === "quote" ? t("quote") : t("order") })}
                </DialogDescription>
              </DialogHeader>

              <div className="py-4">
                <p className="mb-2">{t("request_summary")}</p>
                <ul className="list-disc pl-5 space-y-1">
                  <li>
                    {getSelectedItemsCount()} {getSelectedItemsCount() === 1 ? t("item") : t("items")} {t('selected')}
                  </li>
                  {operationType === "quote" && cart.filter(item => item.selected && item.product.preco_base === null).length > 0 && (
                    <li>
                      {cart.filter(item => item.selected && item.product.preco_base === null).length} {cart.filter(item => item.selected && item.product.preco_base === null).length === 1 ? t("item") : t("items")}
                      {" " + t("upon_request")}
                    </li>
                  )}
                  <li>{t("estimated_value")}: $ {formatUsdPrice(calculateTotal())}</li>
                </ul>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setConfirmDialogOpen(false)}>
                  {t("back")}
                </Button>
                <Button onClick={handleConfirmSubmission}>{t("confirm_submission")}</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </>
      ) : (
        // Tela de confirmação após envio
        <Card className="max-w-2xl mx-auto">
          <CardHeader className="text-center">
            <div className="flex justify-center mb-4">
              <div className="w-16 h-16 rounded-full bg-green-100 flex items-center justify-center">
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </div>
            <CardTitle className="text-2xl">
              {operationType === "quote"
                ? t("quote_success")
                : t("order_success")}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-center">
            <div className="mb-6">
              <p className="font-medium">
                {operationType === "quote" ? t("quote_number") : t("order_number")}:
                <span className="font-bold ml-2">{referenceNumber}</span>
              </p>
              <p className="text-sm text-muted-foreground mt-1">{t("date")}: {new Date().toLocaleDateString()}</p>
              <p className="text-sm text-muted-foreground mt-1">
                {t("status")}: {operationType === "quote" ? t("in_analysis") : t("pending")}
              </p>
            </div>

            <div className="bg-muted p-4 rounded-lg mb-6">
              <p className="text-sm">
                {operationType === "quote"
                  ? t("quote_notification")
                  : t("order_notification")}
              </p>
            </div>

            <div className="text-left mb-6">
              <p className="font-medium mb-2">{t("request_summary")}</p>
              <ul className="list-disc pl-5 space-y-1 text-sm">
                <li>
                  {finalOrderSummary?.itemCount || 0} {(finalOrderSummary?.itemCount || 0) === 1 ? t("item") : t("items")} {t('processed')}
                </li>
                {operationType === "quote" && cart.filter(item => item.selected && item.product.preco_base === null).length > 0 && (
                  <li>
                    {cart.filter(item => item.selected && item.product.preco_base === null).length} {cart.filter(item => item.selected && item.product.preco_base === null).length === 1 ? t("item") : t("items")}
                    {" " + t("upon_request")}
                  </li>
                )}
                <li>{t("estimated_value")}: $ {formatUsdPrice(finalOrderSummary?.totalValue || 0)}</li>
              </ul>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button variant="outline" onClick={handleViewRequests}>
              {operationType === "quote" ? t("view_my_quotes") : t("view_my_orders")}
            </Button>
            <Button variant="outline" onClick={handleContinueShopping}>
              {operationType === "quote" ? t("newQuote") : t("newOrder")}
            </Button>
            <Button onClick={handleGoToDashboard}>{t("back_to_dashboard")}</Button>
          </CardFooter>
        </Card>
      )}
    </div>
  )
}
