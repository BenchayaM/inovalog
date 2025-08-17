"use client"

import { useState, useEffect } from "react"
import { useSearchParams } from "next/navigation"
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Textarea } from "@/components/ui/textarea"
import { AlertCircle, ChevronLeft, ChevronRight, Filter, Plus, Search, ShoppingCart } from "lucide-react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Label } from "@/components/ui/label"
import { useTranslation } from "@/lib/TranslationProvider"

// Tipo de produto
interface Product {
  id: number
  code: string
  name: string
  category: string
  price: number | null
  image: string
}

// Tipo de item no carrinho
interface CartItem {
  product: Product
  quantity: number
  notes: string
}

export default function AdminProductCatalogPage() {
  const { t } = useTranslation()
  const searchParams = useSearchParams()
  const operationType = searchParams.get("type") || "quote"

  const [products, setProducts] = useState<Product[]>([])
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [cart, setCart] = useState<CartItem[]>([])
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [quantity, setQuantity] = useState(1)
  const [notes, setNotes] = useState("")
  const [dialogOpen, setDialogOpen] = useState(false)

  // Simular carregamento de produtos
  useEffect(() => {
    // Dados simulados
    const mockProducts: Product[] = [
      {
        id: 1,
        code: "PRD001",
        name: "Produto A",
        category: "Categoria 1",
        price: 100.0,
        image: "/diverse-products-still-life.png",
      },
      {
        id: 2,
        code: "PRD002",
        name: "Produto B",
        category: "Categoria 1",
        price: null,
        image: "/diverse-products-still-life.png",
      },
      {
        id: 3,
        code: "PRD003",
        name: "Produto C",
        category: "Categoria 2",
        price: 250.0,
        image: "/diverse-products-still-life.png",
      },
      {
        id: 4,
        code: "PRD004",
        name: "Produto D",
        category: "Categoria 2",
        price: 75.0,
        image: "/diverse-products-still-life.png",
      },
      {
        id: 5,
        code: "PRD005",
        name: "Produto E",
        category: "Categoria 3",
        price: 180.0,
        image: "/diverse-products-still-life.png",
      },
      {
        id: 6,
        code: "PRD006",
        name: "Produto F",
        category: "Categoria 3",
        price: null,
        image: "/diverse-products-still-life.png",
      },
    ]

    setProducts(mockProducts)
    setFilteredProducts(mockProducts)
  }, [])

  // Filtrar produtos
  useEffect(() => {
    let result = [...products]

    // Filtrar por pesquisa
    if (searchQuery) {
      result = result.filter(
        (product) =>
          product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
          product.code.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    }

    // Filtrar por categoria
    if (categoryFilter !== "all") {
      result = result.filter((product) => product.category === categoryFilter)
    }

    // Se for pedido direto, filtrar apenas produtos com preço
    if (operationType === "order") {
      result = result.filter((product) => product.price !== null)
    }

    setFilteredProducts(result)
  }, [searchQuery, categoryFilter, products, operationType])

  // Categorias únicas para o filtro
  const categories = Array.from(new Set(products.map((product) => product.category)))

  // Abrir diálogo para adicionar produto
  const handleAddProduct = (product: Product) => {
    setSelectedProduct(product)
    setQuantity(1)
    setNotes("")
    setDialogOpen(true)
  }

  // Adicionar produto ao carrinho
  const handleConfirmAdd = () => {
    if (selectedProduct) {
      setCart([
        ...cart,
        {
          product: selectedProduct,
          quantity,
          notes,
        },
      ])
      setDialogOpen(false)
    }
  }

  // Verificar se o produto pode ser adicionado
  const canAddProduct = (product: Product) => {
    if (operationType === "order") {
      return product.price !== null
    }
    return true
  }

  return (
    <div className="container mx-auto py-6 px-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl font-bold">
            {t("product_catalog")} - {t("administrator")}
          </h1>
          <p className="text-muted-foreground">
            {operationType === "quote" ? t("select_products_quote") : t("select_products_order")}
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Badge variant={operationType === "quote" ? "default" : "outline"}>
            {operationType === "quote" ? t("quote") : t("direct_order")}
          </Badge>

          <Button variant="outline" size="sm" className="gap-1">
            <ShoppingCart className="h-4 w-4" />
            <span>
              {t("cart")} ({cart.length})
            </span>
          </Button>
        </div>
      </div>

      {operationType === "order" && (
        <Alert className="mb-6">
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>{t("direct_order_mode")}</AlertTitle>
          <AlertDescription>{t("only_priced_products")}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("search_products")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="flex gap-2">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[180px]">
              <SelectValue placeholder={t("all_categories")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t("all_categories")}</SelectItem>
              {categories.map((category) => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Button variant="outline" size="icon">
            <Filter className="h-4 w-4" />
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
        {filteredProducts.map((product) => (
          <Card key={product.id} className="overflow-hidden">
            <div className="aspect-square relative bg-muted">
              <img
                src={product.image || "/placeholder.svg"}
                alt={product.name}
                className="object-cover w-full h-full"
              />
            </div>
            <CardHeader className="p-4">
              <CardTitle className="text-lg">{product.name}</CardTitle>
              <div className="text-sm text-muted-foreground">
                {t("code")}: {product.code}
              </div>
              <div className="text-sm text-muted-foreground">
                {t("category")}: {product.category}
              </div>
            </CardHeader>
            <CardContent className="p-4 pt-0">
              <div className="font-medium">
                {product.price ? (
                  `$ ${product.price.toFixed(2)}`
                ) : (
                  <span className="text-muted-foreground">{t("on_request")}</span>
                )}
              </div>
            </CardContent>
            <CardFooter className="p-4 pt-0">
              <Button
                onClick={() => handleAddProduct(product)}
                disabled={!canAddProduct(product)}
                variant="default"
                className="w-full gap-2"
              >
                <Plus className="h-4 w-4" />
                <span>{t("add")}</span>
              </Button>
            </CardFooter>
          </Card>
        ))}
      </div>

      {filteredProducts.length === 0 && (
        <div className="text-center py-12">
          <p className="text-muted-foreground">{t("no_products_found")}</p>
        </div>
      )}

      <div className="flex justify-between items-center mt-6">
        <Button variant="outline" size="sm">
          <ChevronLeft className="h-4 w-4 mr-1" />
          {t("previous")}
        </Button>
        <div className="text-sm text-muted-foreground">
          {t("page")} 1 {t("of")} 1
        </div>
        <Button variant="outline" size="sm">
          {t("next")}
          <ChevronRight className="h-4 w-4 ml-1" />
        </Button>
      </div>

      {/* Diálogo para adicionar produto */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("add_product")}</DialogTitle>
            <DialogDescription>
              {selectedProduct?.name} - {selectedProduct?.code}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="quantity" className="text-right">
                {t("quantity")}
              </Label>
              <Input
                id="quantity"
                type="number"
                value={quantity}
                onChange={(e) => setQuantity(Number.parseInt(e.target.value) || 1)}
                min={1}
                className="col-span-3"
              />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="notes" className="text-right">
                {t("notes")}
              </Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={t("product_notes_placeholder")}
                className="col-span-3"
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setDialogOpen(false)}>
              {t("cancel")}
            </Button>
            <Button onClick={handleConfirmAdd}>
              {t("add_to")} {operationType === "quote" ? t("quote") : t("order")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
