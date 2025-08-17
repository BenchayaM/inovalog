"use client"

import { useCurrency } from "@/hooks/use-currency"

interface PriceDisplayProps {
  price: number | undefined | null
  className?: string
  showFree?: boolean
}

export function PriceDisplay({ price, className = "", showFree = true }: PriceDisplayProps) {
  const { formatPrice } = useCurrency()

  // Debug: vamos ver o que está chegando
  console.log("PriceDisplay recebeu:", { price, type: typeof price })

  // Se o preço for inválido e showFree for true, mostrar "Consulte"
  if ((price === undefined || price === null || isNaN(price)) && showFree) {
    return <span className={className}>Consulte</span>
  }

  return <span className={className}>{formatPrice(price)}</span>
}
