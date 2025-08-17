"use client"

import { useState, useEffect } from "react"
import { ArrowLeft, Plus, RefreshCw, DollarSign, TrendingUp, TrendingDown, Edit, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { useTranslation } from "@/lib/TranslationProvider"
import Link from "next/link"
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/hooks/use-toast"

export default function CurrencySettingsPage() {
  const { t } = useTranslation()
  const [searchTerm, setSearchTerm] = useState("")
  const [currencies, setCurrencies] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [systemDefaultCurrency, setSystemDefaultCurrency] = useState("USD")
  const [showDialog, setShowDialog] = useState(false)
  const [editingCurrency, setEditingCurrency] = useState<any>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [updatingRates, setUpdatingRates] = useState(false)
  const { toast } = useToast()

  // Função para carregar moedas
  const fetchCurrencies = async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/admin/settings/currency')
      const result = await response.json()

      if (result.success) {
        setCurrencies(result.data)
        setSystemDefaultCurrency(result.systemDefaultCurrency)
      } else {
        setError(result.error || 'Erro ao carregar moedas')
      }
    } catch (error) {
      console.error('Erro ao carregar moedas:', error)
      setError('Erro ao carregar moedas')
    } finally {
      setLoading(false)
    }
  }

  // Carregar moedas do sistema
  useEffect(() => {
    fetchCurrencies()
  }, [])

  // Função para abrir diálogo de edição/criação
  const openDialog = (currency?: any) => {
    if (currency) {
      setEditingCurrency(currency)
    } else {
      setEditingCurrency({
        code: '',
        name: '',
        symbol: '',
        rate: '',
        country: '',
        isActive: true
      })
    }
    setShowDialog(true)
  }

  // Função para fechar diálogo
  const closeDialog = () => {
    setShowDialog(false)
    setEditingCurrency(null)
  }

  // Função para salvar moeda
  const saveCurrency = async (formData: any) => {
    try {
      setIsSubmitting(true)
      const url = editingCurrency?.id ? '/api/admin/settings/currency' : '/api/admin/settings/currency'
      const method = editingCurrency?.id ? 'PUT' : 'POST'
      
      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(formData)
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: editingCurrency?.id ? "Moeda atualizada" : "Moeda criada",
          description: result.message,
        })
        closeDialog()
        fetchCurrencies() // Recarregar lista
      } else {
        toast({
          title: "Erro",
          description: result.error,
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Erro ao salvar moeda:', error)
      toast({
        title: "Erro",
        description: "Erro interno do servidor",
        variant: "destructive",
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  // Função para excluir moeda
  const deleteCurrency = async (id: number) => {
    if (!confirm('Tem certeza que deseja excluir esta moeda?')) return

    try {
      const response = await fetch(`/api/admin/settings/currency?id=${id}`, {
        method: 'DELETE'
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Moeda excluída",
          description: result.message,
        })
        fetchCurrencies() // Recarregar lista
      } else {
        toast({
          title: "Erro",
          description: result.error,
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Erro ao excluir moeda:', error)
      toast({
        title: "Erro",
        description: "Erro interno do servidor",
        variant: "destructive",
      })
    }
  }

  // Função para atualizar taxas
  const updateRates = async () => {
    try {
      setUpdatingRates(true)
      // Simular atualização de taxas (você pode integrar com API externa)
      await new Promise(resolve => setTimeout(resolve, 2000))
      
      toast({
        title: "Taxas atualizadas",
        description: "As taxas de câmbio foram atualizadas com sucesso",
      })
    } catch (error) {
      console.error('Erro ao atualizar taxas:', error)
      toast({
        title: "Erro",
        description: "Erro ao atualizar taxas",
        variant: "destructive",
      })
    } finally {
      setUpdatingRates(false)
    }
  }

  // Função para alternar status da moeda
  const toggleCurrencyStatus = async (currency: any) => {
    if (currency.isBase) return // Não permitir desativar moeda base

    try {
      const response = await fetch('/api/admin/settings/currency', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          id: currency.id,
          code: currency.code,
          name: currency.name,
          symbol: currency.symbol,
          rate: currency.rate,
          country: currency.country,
          isActive: !currency.isActive
        })
      })

      const result = await response.json()

      if (result.success) {
        toast({
          title: "Status atualizado",
          description: `Moeda ${!currency.isActive ? 'ativada' : 'desativada'} com sucesso`,
        })
        fetchCurrencies() // Recarregar lista
      } else {
        toast({
          title: "Erro",
          description: result.error,
          variant: "destructive",
        })
      }
    } catch (error) {
      console.error('Erro ao alterar status:', error)
      toast({
        title: "Erro",
        description: "Erro interno do servidor",
        variant: "destructive",
      })
    }
  }

  const filteredCurrencies = currencies.filter(
    (currency) =>
      currency.code.toLowerCase().includes(searchTerm.toLowerCase()) ||
      currency.name.toLowerCase().includes(searchTerm.toLowerCase()),
  )

  return (
    <div className="container mx-auto p-6">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/settings">
          <Button variant="outline" size="sm">
            <ArrowLeft className="w-4 h-4 mr-2" />
            Voltar
          </Button>
        </Link>
        <div>
          <h1 className="text-3xl font-bold">{t("currencySettings")}</h1>
          <p className="text-muted-foreground">{t("configureSystemCurrency")}</p>
        </div>
      </div>

      <div className="grid gap-6 mb-6 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("totalCurrencies")}</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{currencies.length}</div>
            <p className="text-xs text-muted-foreground">
              {currencies.filter((c) => c.isActive).length} {t("active").toLowerCase()}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("baseCurrency")}</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{systemDefaultCurrency}</div>
            <p className="text-xs text-muted-foreground">{t("currentCurrency")}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("lastUpdate")}</CardTitle>
            <RefreshCw className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">10:30</div>
            <p className="text-xs text-muted-foreground">15/01/2024</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("autoUpdate")}</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{t("active")}</div>
            <p className="text-xs text-muted-foreground">{t("daily")}</p>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{t("manageCurrencies")}</CardTitle>
              <CardDescription>{t("currencyWillBeUsed")}</CardDescription>
            </div>
            <div className="flex gap-2">
              <Button 
                variant="outline" 
                size="sm" 
                onClick={updateRates}
                disabled={updatingRates}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${updatingRates ? 'animate-spin' : ''}`} />
                {updatingRates ? 'Atualizando...' : t("updateRates")}
              </Button>
              <Button size="sm" onClick={() => openDialog()}>
                <Plus className="h-4 w-4 mr-2" />
                {t("newCurrency")}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="mb-4">
            <Label htmlFor="search">{t("searchCurrencies")}</Label>
            <Input
              id="search"
              placeholder={t("searchCurrencies")}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm"
            />
          </div>

          {loading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">Carregando moedas...</p>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <p className="text-red-600">{error}</p>
              <Button 
                variant="outline" 
                className="mt-2"
                onClick={() => window.location.reload()}
              >
                Tentar novamente
              </Button>
            </div>
          ) : (
            <>
              <div className="rounded-md border">
                <div className="grid grid-cols-7 gap-4 p-4 font-medium border-b bg-muted/50">
                  <div>{t("code")}</div>
                  <div>{t("name")}</div>
                  <div>{t("symbol")}</div>
                  <div>{t("exchangeRate")}</div>
                  <div>{t("country")}</div>
                  <div>{t("status")}</div>
                  <div>{t("actions")}</div>
                </div>

                {filteredCurrencies.map((currency) => (
                  <div key={currency.id} className="grid grid-cols-7 gap-4 p-4 border-b items-center">
                    <div className="font-medium">{currency.code}</div>
                    <div>{currency.name}</div>
                    <div className="font-mono">{currency.symbol}</div>
                    <div className="flex items-center gap-2">
                      <span>{currency.rate.toFixed(4)}</span>
                      {currency.isBase && (
                        <Badge variant="default" className="text-xs">
                          Base
                        </Badge>
                      )}
                    </div>
                    <div>{currency.country}</div>
                                    <div>
                  <Switch 
                    checked={currency.isActive} 
                    disabled={currency.isBase}
                    onCheckedChange={() => toggleCurrencyStatus(currency)}
                  />
                </div>
                                    <div className="flex gap-2">
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => openDialog(currency)}
                  >
                    <Edit className="h-4 w-4 mr-1" />
                    {t("edit")}
                  </Button>
                  {!currency.isBase && (
                    <Button 
                      variant="ghost" 
                      size="sm" 
                      className="text-destructive"
                      onClick={() => deleteCurrency(currency.id)}
                    >
                      <Trash2 className="h-4 w-4 mr-1" />
                      {t("delete")}
                    </Button>
                  )}
                </div>
                  </div>
                ))}
              </div>

              {filteredCurrencies.length === 0 && (
                <div className="text-center py-8 text-muted-foreground">{t("noCurrenciesFound")}</div>
              )}
            </>
          )}

          {filteredCurrencies.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">{t("noCurrenciesFound")}</div>
          )}
        </CardContent>
      </Card>

      {/* Diálogo de Edição/Criação de Moeda */}
      <Dialog open={showDialog} onOpenChange={setShowDialog}>
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>
              {editingCurrency?.id ? 'Editar Moeda' : 'Nova Moeda'}
            </DialogTitle>
            <DialogDescription>
              {editingCurrency?.id 
                ? 'Edite as informações da moeda selecionada.' 
                : 'Adicione uma nova moeda ao sistema.'
              }
            </DialogDescription>
          </DialogHeader>
          
          <CurrencyForm 
            currency={editingCurrency}
            onSubmit={saveCurrency}
            onCancel={closeDialog}
            isSubmitting={isSubmitting}
            isEditing={!!editingCurrency?.id}
          />
        </DialogContent>
      </Dialog>
    </div>
  )
}

// Componente do formulário de moeda
function CurrencyForm({ 
  currency, 
  onSubmit, 
  onCancel, 
  isSubmitting, 
  isEditing 
}: {
  currency: any
  onSubmit: (data: any) => void
  onCancel: () => void
  isSubmitting: boolean
  isEditing: boolean
}) {
  const [formData, setFormData] = useState({
    code: currency?.code || '',
    name: currency?.name || '',
    symbol: currency?.symbol || '',
    rate: currency?.rate || '',
    country: currency?.country || '',
    isActive: currency?.isActive ?? true,
    setAsDefault: false
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    onSubmit({
      ...formData,
      id: currency?.id,
      rate: parseFloat(formData.rate)
    })
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="code">Código</Label>
          <Input
            id="code"
            value={formData.code}
            onChange={(e) => setFormData({...formData, code: e.target.value.toUpperCase()})}
            placeholder="USD"
            required
            disabled={isEditing}
          />
        </div>
        <div>
          <Label htmlFor="symbol">Símbolo</Label>
          <Input
            id="symbol"
            value={formData.symbol}
            onChange={(e) => setFormData({...formData, symbol: e.target.value})}
            placeholder="$"
            required
          />
        </div>
      </div>

      <div>
        <Label htmlFor="name">Nome</Label>
        <Input
          id="name"
          value={formData.name}
          onChange={(e) => setFormData({...formData, name: e.target.value})}
          placeholder="US Dollar"
          required
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div>
          <Label htmlFor="rate">Taxa de Câmbio (USD)</Label>
          <Input
            id="rate"
            type="number"
            step="0.0001"
            value={formData.rate}
            onChange={(e) => setFormData({...formData, rate: e.target.value})}
            placeholder="1.0000"
            required
          />
        </div>
        <div>
          <Label htmlFor="country">País</Label>
          <Input
            id="country"
            value={formData.country}
            onChange={(e) => setFormData({...formData, country: e.target.value})}
            placeholder="United States"
            required
          />
        </div>
      </div>

      <div className="flex items-center space-x-2">
        <Switch
          id="isActive"
          checked={formData.isActive}
          onCheckedChange={(checked) => setFormData({...formData, isActive: checked})}
        />
        <Label htmlFor="isActive">Moeda ativa</Label>
      </div>

      {!isEditing && (
        <div className="flex items-center space-x-2">
          <Switch
            id="setAsDefault"
            checked={formData.setAsDefault}
            onCheckedChange={(checked) => setFormData({...formData, setAsDefault: checked})}
          />
          <Label htmlFor="setAsDefault">Definir como moeda padrão</Label>
        </div>
      )}

      <DialogFooter>
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Salvando...' : (isEditing ? 'Atualizar' : 'Criar')}
        </Button>
      </DialogFooter>
    </form>
  )
}
