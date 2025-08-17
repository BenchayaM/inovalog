import React from "react"
import { LoadingState, ButtonLoading, TableLoading, CardLoading, FormLoading, useLoadingState } from "./loading-states"
import { Button } from "./button"
import { Card, CardContent, CardHeader, CardTitle } from "./card"

// Exemplo 1: Página de produtos com loading
export function ProductsPageExample() {
  const { isLoading, setLoading } = useLoadingState()

  const handleLoadProducts = async () => {
    setLoading("products", true)
    // Simular requisição
    await new Promise(resolve => setTimeout(resolve, 2000))
    setLoading("products", false)
  }

  if (isLoading("products")) {
    return <LoadingState type="product" message="Carregando catálogo de produtos..." />
  }

  return (
    <div>
      <Button onClick={handleLoadProducts}>Carregar Produtos</Button>
      {/* Conteúdo da página */}
    </div>
  )
}

// Exemplo 2: Formulário com loading
export function FormExample() {
  const { isLoading, setLoading } = useLoadingState()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading("submit", true)
    // Simular envio
    await new Promise(resolve => setTimeout(resolve, 1500))
    setLoading("submit", false)
  }

  return (
    <form onSubmit={handleSubmit}>
      {isLoading("submit") ? (
        <FormLoading />
      ) : (
        <>
          <input type="text" placeholder="Nome" />
          <input type="email" placeholder="Email" />
          <ButtonLoading type="submit">
            Enviar
          </ButtonLoading>
        </>
      )}
    </form>
  )
}

// Exemplo 3: Tabela com loading
export function TableExample() {
  const { isLoading, setLoading } = useLoadingState()

  React.useEffect(() => {
    setLoading("table", true)
    // Simular carregamento
    setTimeout(() => setLoading("table", false), 2000)
  }, [])

  if (isLoading("table")) {
    return <TableLoading rows={8} />
  }

  return (
    <div>
      {/* Tabela real aqui */}
      <p>Dados carregados!</p>
    </div>
  )
}

// Exemplo 4: Cards com loading
export function CardsExample() {
  const { isLoading, setLoading } = useLoadingState()

  React.useEffect(() => {
    setLoading("cards", true)
    // Simular carregamento
    setTimeout(() => setLoading("cards", false), 1500)
  }, [])

  if (isLoading("cards")) {
    return <CardLoading cards={6} />
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {/* Cards reais aqui */}
      <Card>
        <CardHeader>
          <CardTitle>Card 1</CardTitle>
        </CardHeader>
        <CardContent>
          <p>Conteúdo do card</p>
        </CardContent>
      </Card>
    </div>
  )
}

// Exemplo 5: Múltiplos loading states
export function MultipleLoadingExample() {
  const { loadingStates, setLoading, isLoading } = useLoadingState()

  const handleComplexOperation = async () => {
    // Iniciar múltiplos loadings
    setLoading("data", true)
    setLoading("images", true)
    setLoading("validation", true)

    try {
      // Simular operações paralelas
      await Promise.all([
        new Promise(resolve => setTimeout(() => {
          setLoading("data", false)
          resolve(null)
        }, 1000)),
        new Promise(resolve => setTimeout(() => {
          setLoading("images", false)
          resolve(null)
        }, 2000)),
        new Promise(resolve => setTimeout(() => {
          setLoading("validation", false)
          resolve(null)
        }, 1500))
      ])
    } catch (error) {
      // Limpar todos os loadings em caso de erro
      setLoading("data", false)
      setLoading("images", false)
      setLoading("validation", false)
    }
  }

  return (
    <div className="space-y-4">
      <Button onClick={handleComplexOperation}>
        Executar Operação Complexa
      </Button>

      {/* Mostrar status de cada operação */}
      <div className="space-y-2">
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isLoading("data") ? "bg-blue-500" : "bg-green-500"}`} />
          <span>Dados: {isLoading("data") ? "Carregando..." : "Pronto"}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isLoading("images") ? "bg-blue-500" : "bg-green-500"}`} />
          <span>Imagens: {isLoading("images") ? "Carregando..." : "Pronto"}</span>
        </div>
        <div className="flex items-center gap-2">
          <div className={`w-2 h-2 rounded-full ${isLoading("validation") ? "bg-blue-500" : "bg-green-500"}`} />
          <span>Validação: {isLoading("validation") ? "Carregando..." : "Pronto"}</span>
        </div>
      </div>

      {/* Loading geral */}
      {Object.values(loadingStates).some(Boolean) && (
        <LoadingState type="page" message="Processando operações..." />
      )}
    </div>
  )
} 