"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Search, Plus, Edit, Trash2, ArrowLeft, DollarSign } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"
import Link from "next/link"
import { Switch } from "@/components/ui/switch"
import { Badge } from "@/components/ui/badge"

interface Currency {
  id: number
  codigo: string
  nome: string
  simbolo: string
  taxa_cambio_usd: number
  pais_origem: string
  ativo: boolean
}

export default function CurrenciesPage() {
  const { t } = useTranslation()
  const [currencies, setCurrencies] = useState<Currency[]>([])
  const [filteredCurrencies, setFilteredCurrencies] = useState<Currency[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingCurrency, setEditingCurrency] = useState<Currency | null>(null)
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState({
    codigo: "",
    nome: "",
    simbolo: "",
    taxa_cambio_usd: 0,
    pais_origem: "",
  })

  const fetchCurrencies = async () => {
    try {
      setLoading(true)
      const res = await fetch("/api/currencies")
      const data = await res.json()
      if (data.success) {
        setCurrencies(data.data)
        setFilteredCurrencies(data.data)
      }
    } catch (error) {
      console.error("Failed to fetch currencies:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchCurrencies()
  }, [])

  useEffect(() => {
    const filtered = currencies.filter(
      (c) =>
        c.nome.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.codigo.toLowerCase().includes(searchQuery.toLowerCase()),
    )
    setFilteredCurrencies(filtered)
  }, [searchQuery, currencies])

  const handleOpenDialog = (currency: Currency | null) => {
    setEditingCurrency(currency)
    setFormData(
      currency
        ? {
            codigo: currency.codigo,
            nome: currency.nome,
            simbolo: currency.simbolo,
            taxa_cambio_usd: currency.taxa_cambio_usd,
            pais_origem: currency.pais_origem,
          }
        : { codigo: "", nome: "", simbolo: "", taxa_cambio_usd: 0, pais_origem: "" },
    )
    setIsDialogOpen(true)
  }

  const handleSave = async () => {
    const url = editingCurrency ? `/api/currencies/${editingCurrency.id}` : "/api/currencies"
    const method = editingCurrency ? "PUT" : "POST"

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        fetchCurrencies()
        setIsDialogOpen(false)
      } else {
        console.error("Failed to save currency")
      }
    } catch (error) {
      console.error("Failed to save currency:", error)
    }
  }

  const handleDelete = async (id: number) => {
    if (confirm(t("confirmDelete"))) {
      try {
        const res = await fetch(`/api/currencies/${id}`, { method: "DELETE" })
        if (res.ok) {
          fetchCurrencies()
        } else {
          console.error("Failed to delete currency")
        }
      } catch (error) {
        console.error("Failed to delete currency:", error)
      }
    }
  }

  const handleToggleStatus = async (id: number, ativo: boolean) => {
    try {
      const res = await fetch(`/api/currencies/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ativo }),
      })
      if (res.ok) {
        fetchCurrencies()
      } else {
        console.error("Failed to update status")
      }
    } catch (error) {
      console.error("Failed to update status:", error)
    }
  }

  return (
    <div className="container mx-auto py-6 px-4">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/register">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{t("currencies")}</h1>
          <p className="text-muted-foreground">{t("manageCurrencies")}</p>
        </div>
        <Button className="gap-2" onClick={() => handleOpenDialog(null)}>
          <Plus className="h-4 w-4" />
          {t("newCurrency")}
        </Button>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingCurrency ? t("editCurrency") : t("newCurrency")}</DialogTitle>
            <DialogDescription>{t("manageCurrencies")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="codigo">{t("currencyCode")} *</Label>
                <Input
                  id="codigo"
                  placeholder="USD"
                  maxLength={10}
                  value={formData.codigo}
                  onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="simbolo">{t("currencySymbol")} *</Label>
                <Input
                  id="simbolo"
                  placeholder="$"
                  maxLength={10}
                  value={formData.simbolo}
                  onChange={(e) => setFormData({ ...formData, simbolo: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="nome">{t("currencyName")} *</Label>
              <Input
                id="nome"
                placeholder="US Dollar"
                value={formData.nome}
                onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="taxa_cambio_usd">{t("exchangeRate")} *</Label>
                <Input
                  id="taxa_cambio_usd"
                  type="number"
                  step="0.0001"
                  placeholder="1.0000"
                  value={formData.taxa_cambio_usd}
                  onChange={(e) => setFormData({ ...formData, taxa_cambio_usd: Number(e.target.value) })}
                />
              </div>
              <div>
                <Label htmlFor="pais_origem">{t("countryOfOrigin")}</Label>
                <Input
                  id="pais_origem"
                  placeholder="USA"
                  value={formData.pais_origem}
                  onChange={(e) => setFormData({ ...formData, pais_origem: e.target.value })}
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>{t("cancel")}</Button>
            <Button onClick={handleSave}>{editingCurrency ? t("update") : t("save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t("searchCurrencies")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <DollarSign className="h-5 w-5 inline mr-2" />
            {t("currencies")} ({filteredCurrencies.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("currencyCode")}</TableHead>
                  <TableHead>{t("currencyName")}</TableHead>
                  <TableHead>{t("countryOfOrigin")}</TableHead>
                  <TableHead className="text-right">{t("exchangeRate")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                  <TableHead className="text-right">{t("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center">{t("loading")}</TableCell>
                  </TableRow>
                ) : (
                  filteredCurrencies.map((currency) => (
                    <TableRow key={currency.id}>
                      <TableCell>
                        <Badge variant="outline">{currency.codigo}</Badge>
                      </TableCell>
                      <TableCell className="font-medium">{currency.nome}</TableCell>
                      <TableCell>{currency.pais_origem}</TableCell>
                      <TableCell className="text-right">{Number(currency.taxa_cambio_usd).toFixed(4)}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={currency.ativo}
                            onCheckedChange={(status) => handleToggleStatus(currency.id, status)}
                          />
                          <Label>{currency.ativo ? t("active") : t("inactive")}</Label>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(currency)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(currency.id)}>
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
        </CardContent>
      </Card>
    </div>
  )
}
