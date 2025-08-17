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
} from "@/components/ui/dialog"
import { Search, Plus, Edit, Trash2, ArrowLeft, Clock } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"
import Link from "next/link"
import { Switch } from "@/components/ui/switch"

interface Condition {
  id: number
  nome: string
  dias_minimo: number
  dias_maximo: number
  descricao: string
  observacoes: string
  ativo: boolean
}

export default function DeliveryConditionsPage() {
  const { t } = useTranslation()
  const [conditions, setConditions] = useState<Condition[]>([])
  const [filteredConditions, setFilteredConditions] = useState<Condition[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingCondition, setEditingCondition] = useState<Condition | null>(null)
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState({
    nome: "",
    dias_minimo: 0,
    dias_maximo: 0,
    descricao: "",
    observacoes: "",
  })

  const fetchConditions = async () => {
    try {
      setLoading(true)
      const res = await fetch("/api/delivery-conditions")
      const data = await res.json()
      if (data.success) {
        setConditions(data.data)
        setFilteredConditions(data.data)
      }
    } catch (error) {
      console.error("Failed to fetch conditions:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchConditions()
  }, [])

  useEffect(() => {
    const filtered = conditions.filter(
      (c) =>
        c.nome.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.descricao.toLowerCase().includes(searchQuery.toLowerCase()),
    )
    setFilteredConditions(filtered)
  }, [searchQuery, conditions])

  const handleOpenDialog = (condition: Condition | null) => {
    setEditingCondition(condition)
    setFormData(
      condition
        ? {
            nome: condition.nome,
            dias_minimo: condition.dias_minimo,
            dias_maximo: condition.dias_maximo,
            descricao: condition.descricao,
            observacoes: condition.observacoes,
          }
        : { nome: "", dias_minimo: 0, dias_maximo: 0, descricao: "", observacoes: "" },
    )
    setIsDialogOpen(true)
  }

  const handleSave = async () => {
    const url = editingCondition
      ? `/api/delivery-conditions/${editingCondition.id}`
      : "/api/delivery-conditions"
    const method = editingCondition ? "PUT" : "POST"

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        fetchConditions()
        setIsDialogOpen(false)
      } else {
        console.error("Failed to save condition")
      }
    } catch (error) {
      console.error("Failed to save condition:", error)
    }
  }

  const handleDelete = async (id: number) => {
    if (confirm(t("confirmDelete"))) {
      try {
        const res = await fetch(`/api/delivery-conditions/${id}`, { method: "DELETE" })
        if (res.ok) {
          fetchConditions()
        } else {
          console.error("Failed to delete condition")
        }
      } catch (error) {
        console.error("Failed to delete condition:", error)
      }
    }
  }

  const handleToggleStatus = async (id: number, ativo: boolean) => {
    try {
      const res = await fetch(`/api/delivery-conditions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ativo }),
      })
      if (res.ok) {
        fetchConditions()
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
          <h1 className="text-2xl font-bold">{t("deliveryConditions")}</h1>
          <p className="text-muted-foreground">{t("manageDeliveryConditions")}</p>
        </div>
        <Button className="gap-2" onClick={() => handleOpenDialog(null)}>
          <Plus className="h-4 w-4" />
          {t("newDeliveryCondition")}
        </Button>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingCondition ? t("editDeliveryCondition") : t("newDeliveryCondition")}</DialogTitle>
            <DialogDescription>{t("manageDeliveryConditions")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div>
              <Label htmlFor="nome">{t("conditionName")} *</Label>
              <Input
                id="nome"
                placeholder="Ex: Pronta Entrega"
                value={formData.nome}
                onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="dias_minimo">{t("minimumDays")} *</Label>
                <Input
                  id="dias_minimo"
                  type="number"
                  placeholder="7"
                  min="0"
                  value={formData.dias_minimo}
                  onChange={(e) => setFormData({ ...formData, dias_minimo: Number(e.target.value) })}
                />
              </div>
              <div>
                <Label htmlFor="dias_maximo">{t("maximumDays")} *</Label>
                <Input
                  id="dias_maximo"
                  type="number"
                  placeholder="15"
                  min="0"
                  value={formData.dias_maximo}
                  onChange={(e) => setFormData({ ...formData, dias_maximo: Number(e.target.value) })}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="descricao">{t("conditionDescription")}</Label>
              <Input
                id="descricao"
                placeholder="7-15 days after receipt of deposit"
                value={formData.descricao}
                onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
              />
            </div>
            <div>
              <Label htmlFor="observacoes">{t("observations")}</Label>
              <Textarea
                id="observacoes"
                placeholder="Observações internas..."
                rows={3}
                value={formData.observacoes}
                onChange={(e) => setFormData({ ...formData, observacoes: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>{t("cancel")}</Button>
            <Button onClick={handleSave}>{editingCondition ? t("update") : t("save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t("searchDeliveryConditions")}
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
            {t("deliveryConditions")} ({filteredConditions.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("conditionName")}</TableHead>
                  <TableHead className="text-center">
                    <Clock className="h-4 w-4 inline mr-2" />
                    {t("deadlineDays")}
                  </TableHead>
                  <TableHead>{t("conditionDescription")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                  <TableHead className="text-right">{t("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center">{t("loading")}</TableCell>
                  </TableRow>
                ) : (
                  filteredConditions.map((condition) => (
                    <TableRow key={condition.id}>
                      <TableCell>
                        <div>
                          <p className="font-medium">{condition.nome}</p>
                          {condition.observacoes && (
                            <p className="text-sm text-muted-foreground">{condition.observacoes}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        {condition.dias_minimo} - {condition.dias_maximo}
                      </TableCell>
                      <TableCell>{condition.descricao}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={condition.ativo}
                            onCheckedChange={(status) => handleToggleStatus(condition.id, status)}
                          />
                          <Label>{condition.ativo ? t("active") : t("inactive")}</Label>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(condition)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(condition.id)}>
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
