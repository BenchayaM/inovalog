"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Search, Plus, Edit, Trash2, ArrowLeft, Loader2 } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"
import Link from "next/link"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/hooks/use-toast"

interface PaymentType {
  id: number
  codigo: string
  nome: string
  descricao: string
  termos_padrao: string
  percentual_antecipado: number
  percentual_embarque: number
  ativo: boolean
  created_at: string
}

export default function PaymentTypesPage() {
  const { t } = useTranslation()
  const { toast } = useToast()
  const [searchQuery, setSearchQuery] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingType, setEditingType] = useState<PaymentType | null>(null)
  const [paymentTypes, setPaymentTypes] = useState<PaymentType[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updatingStatus, setUpdatingStatus] = useState<number | null>(null)

  useEffect(() => {
    const fetchPaymentTypes = async () => {
      try {
        setIsLoading(true)
        setError(null)
        const response = await fetch('/api/payment-types')
        const result = await response.json()
        
        if (result.success) {
          setPaymentTypes(result.data)
        } else {
          setError(result.error || 'Erro ao carregar tipos de pagamento')
        }
      } catch (error) {
        setError('Erro de conexão com o servidor')
        console.error('Erro ao buscar tipos de pagamento:', error)
      } finally {
        setIsLoading(false)
      }
    }

    fetchPaymentTypes()
  }, [])

  const filteredTypes = paymentTypes.filter(
    (tipo) =>
      tipo.nome.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tipo.codigo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tipo.termos_padrao.toLowerCase().includes(searchQuery.toLowerCase()),
  )

  const updatePaymentTypeStatus = async (id: number, ativo: boolean) => {
    try {
      setUpdatingStatus(id)
      const response = await fetch('/api/payment-types', {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ id, ativo }),
      })
      
      const result = await response.json()
      
      if (result.success) {
        // Atualizar o estado local
        setPaymentTypes(prev => 
          prev.map(type => 
            type.id === id ? { ...type, ativo } : type
          )
        )
        
        toast({
          title: "Sucesso",
          description: result.message,
        })
      } else {
        toast({
          title: "Erro",
          description: result.error || "Erro ao atualizar status",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Erro",
        description: "Erro de conexão com o servidor",
        variant: "destructive",
      })
    } finally {
      setUpdatingStatus(null)
    }
  }

  return (
    <div className="container mx-auto py-6 px-4">
      {/* Header */}
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/register">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{t("payment_types")}</h1>
          <p className="text-muted-foreground">Configure os tipos de pagamento disponíveis</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              {t("new_payment_type")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingType ? "Editar Tipo de Pagamento" : t("new_payment_type")}</DialogTitle>
              <DialogDescription>Configure os dados do tipo de pagamento abaixo</DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="codigo">{t("payment_code")} *</Label>
                  <Input id="codigo" placeholder="Ex: TT_30_70" />
                </div>
                <div>
                  <Label htmlFor="nome">{t("payment_name")} *</Label>
                  <Input id="nome" placeholder="Ex: 30% Antecipado + 70% Antes Embarque" />
                </div>
              </div>

              <div>
                <Label htmlFor="descricao">{t("payment_description")}</Label>
                <Input id="descricao" placeholder="Descrição detalhada do tipo de pagamento" />
              </div>

              <div>
                <Label htmlFor="termos_padrao">{t("standard_terms")} (Inglês) *</Label>
                <Textarea id="termos_padrao" placeholder="Ex: 30% T/T in advance, 70% T/T before shipment" rows={3} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="percentual_antecipado">{t("advance_percentage")}</Label>
                  <Input id="percentual_antecipado" type="number" min="0" max="100" step="0.01" placeholder="30.00" />
                </div>
                <div>
                  <Label htmlFor="percentual_embarque">{t("shipment_percentage")}</Label>
                  <Input id="percentual_embarque" type="number" min="0" max="100" step="0.01" placeholder="70.00" />
                </div>
              </div>

              <div className="bg-blue-50 p-4 rounded-lg">
                <p className="text-sm text-blue-800">
                  <strong>Dica:</strong> Os percentuais devem somar 100% ou menos
                </p>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                {t("cancel")}
              </Button>
              <Button onClick={() => setIsDialogOpen(false)}>
                {editingType ? t("update") : t("save")} Tipo de Pagamento
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filtros */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar tipos de pagamento"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabela */}
      <Card>
        <CardHeader>
          <CardTitle>
            {t("payment_types")} ({filteredTypes.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="flex justify-center items-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">Carregando tipos de pagamento...</span>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <p className="text-red-600">{error}</p>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("payment_code")}</TableHead>
                    <TableHead>{t("payment_name")}</TableHead>
                    <TableHead>{t("standard_terms")}</TableHead>
                    <TableHead>Percentuais</TableHead>
                    <TableHead>{t("status")}</TableHead>
                    <TableHead className="text-right">{t("actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredTypes.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                        Nenhum tipo de pagamento encontrado
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredTypes.map((tipo) => (
                      <TableRow key={tipo.id}>
                        <TableCell>
                          <Badge variant="outline">{tipo.codigo}</Badge>
                        </TableCell>
                        <TableCell>
                          <div>
                            <p className="font-medium">{tipo.nome}</p>
                            <p className="text-sm text-muted-foreground">{tipo.descricao}</p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <p className="text-sm">{tipo.termos_padrao}</p>
                        </TableCell>
                        <TableCell>
                          <div className="text-sm">
                            <p>
                              Antecipado: {tipo.percentual_antecipado}%
                            </p>
                            <p>
                              Embarque: {tipo.percentual_embarque}%
                            </p>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Switch
                              checked={tipo.ativo}
                              onCheckedChange={(checked) => updatePaymentTypeStatus(tipo.id, checked)}
                              disabled={updatingStatus === tipo.id}
                            />
                            {updatingStatus === tipo.id && (
                              <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                            )}
                            <span className="text-sm">
                              {tipo.ativo ? t("active") : t("inactive")}
                            </span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEditingType(tipo)
                                setIsDialogOpen(true)
                              }}
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button variant="ghost" size="icon">
                              <Trash2 className="h-4 w-4" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
