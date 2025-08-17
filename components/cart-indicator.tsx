"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { ShoppingCart } from "lucide-react"
import { CartDrawer } from "./cart-drawer"

interface CartIndicatorProps {
  hasOpenCarts?: boolean
}

export function CartIndicator({ hasOpenCarts }: CartIndicatorProps) {
  const [cart, setCart] = useState<{ [key: number]: number }>({})
  const [totalPrice, setTotalPrice] = useState(0)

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

    // Escutar mudanças no carrinho
    const handleCartUpdate = () => {
      loadCart()
    }

    window.addEventListener("storage", handleCartUpdate)
    window.addEventListener("cartUpdated", handleCartUpdate)

    return () => {
      window.removeEventListener("storage", handleCartUpdate)
      window.removeEventListener("cartUpdated", handleCartUpdate)
    }
  }, [])

  // Calcular preço total
  useEffect(() => {
    const calculateTotal = async () => {
      if (Object.keys(cart).length === 0) {
        setTotalPrice(0)
        return
      }

      let total = 0
      for (const [productId, quantity] of Object.entries(cart)) {
        if (quantity > 0) {
          try {
            const response = await fetch(`/api/products/${productId}`)
            const data = await response.json()
            if (data.success && data.product) {
              const price = Number.parseFloat(data.product.preco_base) || 0
              total += price * quantity
            }
          } catch (error) {
            console.error("Erro ao calcular total:", error)
          }
        }
      }
      setTotalPrice(total)
    }

    calculateTotal()
  }, [cart])

  const getTotalItems = () => {
    return Object.values(cart).reduce((sum, qty) => sum + qty, 0)
  }

  const totalItems = getTotalItems()

  return (
    <CartDrawer>
      <Button variant="ghost" size="icon" className="relative">
        <ShoppingCart className="h-5 w-5" />
        {totalItems > 0 && (
          <Badge variant="secondary" className="absolute -top-2 -right-2 h-5 w-5 rounded-full p-0 text-xs">
            {totalItems}
          </Badge>
        )}
        <span className="sr-only">Carrinho de Compras</span>
      </Button>
    </CartDrawer>
  )
}
