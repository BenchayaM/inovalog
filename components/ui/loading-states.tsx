import React from "react"
import { Package, Loader2, FileText, ShoppingCart, Users, Settings } from "lucide-react"
import { cn } from "@/lib/utils"

// Tipos de loading disponíveis
type LoadingType = 
  | "page" 
  | "table" 
  | "form" 
  | "button" 
  | "card" 
  | "list"
  | "product"
  | "order"
  | "user"

interface LoadingStateProps {
  type?: LoadingType
  message?: string
  className?: string
  size?: "sm" | "md" | "lg"
}

// Componente principal de loading
export function LoadingState({ 
  type = "page", 
  message, 
  className,
  size = "md" 
}: LoadingStateProps) {
  const getIcon = () => {
    switch (type) {
      case "product":
        return <Package className={cn("animate-pulse", size === "sm" ? "h-6 w-6" : "h-12 w-12")} />
      case "order":
        return <ShoppingCart className={cn("animate-pulse", size === "sm" ? "h-6 w-6" : "h-12 w-12")} />
      case "user":
        return <Users className={cn("animate-pulse", size === "sm" ? "h-6 w-6" : "h-12 w-12")} />
      case "form":
        return <FileText className={cn("animate-pulse", size === "sm" ? "h-6 w-6" : "h-12 w-12")} />
      default:
        return <Loader2 className={cn("animate-spin", size === "sm" ? "h-6 w-6" : "h-12 w-12")} />
    }
  }

  const getMessage = () => {
    if (message) return message
    
    switch (type) {
      case "product":
        return "Carregando produtos..."
      case "order":
        return "Carregando pedidos..."
      case "user":
        return "Carregando usuários..."
      case "form":
        return "Carregando formulário..."
      case "table":
        return "Carregando dados..."
      case "list":
        return "Carregando lista..."
      default:
        return "Carregando..."
    }
  }

  const getContainerClass = () => {
    switch (type) {
      case "page":
        return "flex items-center justify-center min-h-[400px]"
      case "table":
        return "flex items-center justify-center py-8"
      case "form":
        return "flex items-center justify-center py-4"
      case "button":
        return "flex items-center justify-center"
      case "card":
        return "flex items-center justify-center p-6"
      case "list":
        return "flex items-center justify-center py-4"
      default:
        return "flex items-center justify-center min-h-[200px]"
    }
  }

  return (
    <div className={cn(getContainerClass(), className)}>
      <div className="text-center">
        <div className="mx-auto mb-4 text-muted-foreground">
          {getIcon()}
        </div>
        <p className="text-sm text-muted-foreground">{getMessage()}</p>
      </div>
    </div>
  )
}

// Loading para botões
export function ButtonLoading({ children, ...props }: React.ComponentProps<"button">) {
  return (
    <button {...props} disabled>
      <Loader2 className="h-4 w-4 animate-spin mr-2" />
      {children}
    </button>
  )
}

// Loading para tabelas
export function TableLoading({ rows = 5 }: { rows?: number }) {
  return (
    <div className="space-y-3">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center space-x-4 p-4 border rounded-lg">
          <div className="h-10 w-10 bg-muted animate-pulse rounded" />
          <div className="flex-1 space-y-2">
            <div className="h-4 bg-muted animate-pulse rounded w-3/4" />
            <div className="h-3 bg-muted animate-pulse rounded w-1/2" />
          </div>
        </div>
      ))}
    </div>
  )
}

// Loading para cards
export function CardLoading({ cards = 3 }: { cards?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: cards }).map((_, i) => (
        <div key={i} className="border rounded-lg p-6">
          <div className="space-y-3">
            <div className="h-6 bg-muted animate-pulse rounded w-3/4" />
            <div className="h-4 bg-muted animate-pulse rounded w-1/2" />
            <div className="h-4 bg-muted animate-pulse rounded w-2/3" />
          </div>
        </div>
      ))}
    </div>
  )
}

// Loading para formulários
export function FormLoading() {
  return (
    <div className="space-y-4">
      <div className="space-y-2">
        <div className="h-4 bg-muted animate-pulse rounded w-24" />
        <div className="h-10 bg-muted animate-pulse rounded" />
      </div>
      <div className="space-y-2">
        <div className="h-4 bg-muted animate-pulse rounded w-32" />
        <div className="h-10 bg-muted animate-pulse rounded" />
      </div>
      <div className="space-y-2">
        <div className="h-4 bg-muted animate-pulse rounded w-28" />
        <div className="h-20 bg-muted animate-pulse rounded" />
      </div>
    </div>
  )
}

// Hook para gerenciar loading states
export function useLoadingState() {
  const [loadingStates, setLoadingStates] = React.useState<Record<string, boolean>>({})

  const setLoading = (key: string, loading: boolean) => {
    setLoadingStates(prev => ({ ...prev, [key]: loading }))
  }

  const isLoading = (key: string) => loadingStates[key] || false

  const setMultipleLoading = (states: Record<string, boolean>) => {
    setLoadingStates(prev => ({ ...prev, ...states }))
  }

  return {
    loadingStates,
    setLoading,
    isLoading,
    setMultipleLoading
  }
} 