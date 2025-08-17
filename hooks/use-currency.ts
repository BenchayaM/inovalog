"use client"

import { useState } from "react"

interface CurrencyConfig {
  code: string
  symbol: string
  name: string
  rate: number
}

const currencies: CurrencyConfig[] = [
  { code: "BRL", symbol: "R$", name: "Real Brasileiro", rate: 1 },
  { code: "USD", symbol: "$", name: "Dólar Americano", rate: 0.2 },
  { code: "EUR", symbol: "€", name: "Euro", rate: 0.18 },
]

export function useCurrency() {
  const [currentCurrency, setCurrentCurrency] = useState<CurrencyConfig>(currencies[0])

  const formatPrice = (price: number | undefined | null): string => {
    // Verificar se o preço é válido
    if (price === undefined || price === null || isNaN(price)) {
      return `${currentCurrency.symbol} 0,00`
    }

    try {
      const convertedPrice = price * currentCurrency.rate
      return `${currentCurrency.symbol} ${convertedPrice.toFixed(2).replace(".", ",")}`
    } catch (error) {
      console.error("Erro ao formatar preço:", error, "Preço recebido:", price)
      return `${currentCurrency.symbol} 0,00`
    }
  }

  const convertPrice = (price: number | undefined | null): number => {
    if (price === undefined || price === null || isNaN(price)) {
      return 0
    }
    return price * currentCurrency.rate
  }

  return {
    currentCurrency,
    currencies,
    setCurrentCurrency,
    formatPrice,
    convertPrice,
  }
}
