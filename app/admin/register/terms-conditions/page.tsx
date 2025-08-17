"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Search, Plus, Edit, Trash2, ArrowLeft, FileText } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"
import Link from "next/link"
import { Switch } from "@/components/ui/switch"

interface TermCondition {
  id: number
  nome: string
  categoria: string
  conteudo_en: string
  conteudo_pt: string
  ativo: boolean
}

export default function TermsConditionsPage() {
  const { t, currentLanguage } = useTranslation()
  const [terms, setTerms] = useState<TermCondition[]>([])
  const [filteredTerms, setFilteredTerms] = useState<TermCondition[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [categoryFilter, setCategoryFilter] = useState("all")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingTerm, setEditingTerm] = useState<TermCondition | null>(null)
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState({
    nome: "",
    categoria: "",
    conteudo_en: "",
    conteudo_pt: "",
  })

  const categories = [
    { value: "all", label: t("allCategories") },
    { value: "payment", label: t("payment") },
    { value: "delivery", label: t("delivery") },
    { value: "warranty", label: t("warranty") },
    { value: "general", label: t("general") },
  ]

  const fetchTerms = async () => {
    try {
      setLoading(true)
      const res = await fetch("/api/terms-conditions")
      const data = await res.json()
      if (data.success) {
        setTerms(data.data)
        setFilteredTerms(data.data)
      }
    } catch (error) {
      console.error("Failed to fetch terms:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchTerms()
  }, [])

  useEffect(() => {
    const filtered = terms.filter((term) => {
      const matchesSearch =
        term.nome.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (currentLanguage === "en-US" ? term.conteudo_en : term.conteudo_pt || term.conteudo_en)
          .toLowerCase()
          .includes(searchQuery.toLowerCase())

      const matchesCategory = categoryFilter === "all" || term.categoria === categoryFilter

      return matchesSearch && matchesCategory
    })
    setFilteredTerms(filtered)
  }, [searchQuery, categoryFilter, terms, currentLanguage])

  const handleOpenDialog = (term: TermCondition | null) => {
    setEditingTerm(term)
    setFormData(
      term
        ? {
            nome: term.nome,
            categoria: term.categoria,
            conteudo_en: term.conteudo_en,
            conteudo_pt: term.conteudo_pt,
          }
        : { nome: "", categoria: "", conteudo_en: "", conteudo_pt: "" },
    )
    setIsDialogOpen(true)
  }

  const handleSave = async () => {
    const url = editingTerm ? `/api/terms-conditions/${editingTerm.id}` : "/api/terms-conditions"
    const method = editingTerm ? "PUT" : "POST"

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        fetchTerms()
        setIsDialogOpen(false)
      } else {
        console.error("Failed to save term")
      }
    } catch (error) {
      console.error("Failed to save term:", error)
    }
  }

  const handleDelete = async (id: number) => {
    if (confirm(t("confirmDelete"))) {
      try {
        const res = await fetch(`/api/terms-conditions/${id}`, { method: "DELETE" })
        if (res.ok) {
          fetchTerms()
        } else {
          console.error("Failed to delete term")
        }
      } catch (error) {
        console.error("Failed to delete term:", error)
      }
    }
  }

  const handleToggleStatus = async (id: number, ativo: boolean) => {
    try {
      const res = await fetch(`/api/terms-conditions/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ativo }),
      })
      if (res.ok) {
        fetchTerms()
      } else {
        console.error("Failed to update status")
      }
    } catch (error) {
      console.error("Failed to update status:", error)
    }
  }

  const getCategoryBadge = (categoria: string) => {
    const colors = {
      payment: "bg-green-100 text-green-800",
      delivery: "bg-blue-100 text-blue-800",
      warranty: "bg-purple-100 text-purple-800",
      general: "bg-gray-100 text-gray-800",
    }

    const labels = {
      payment: t("payment"),
      delivery: t("delivery"),
      warranty: t("warranty"),
      general: t("general"),
    }

    return <Badge className={colors[categoria] || colors.general}>{labels[categoria] || categoria}</Badge>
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
          <h1 className="text-2xl font-bold">{t("termsConditions")}</h1>
          <p className="text-muted-foreground">{t("manageTermsConditions")}</p>
        </div>
        <Button className="gap-2" onClick={() => handleOpenDialog(null)}>
          <Plus className="h-4 w-4" />
          {t("newTerm")}
        </Button>
      </div>

      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editingTerm ? t("editTerm") : t("newTerm")}</DialogTitle>
            <DialogDescription>{t("manageTermsConditions")}</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="nome">{t("templateName")} *</Label>
                <Input
                  id="nome"
                  placeholder="Payment Terms Standard"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="categoria">{t("category")} *</Label>
                <Select value={formData.categoria} onValueChange={(value) => setFormData({ ...formData, categoria: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder={currentLanguage === "en-US" ? "Select category" : "Selecione a categoria"} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="payment">{t("payment")}</SelectItem>
                    <SelectItem value="delivery">{t("delivery")}</SelectItem>
                    <SelectItem value="warranty">{t("warranty")}</SelectItem>
                    <SelectItem value="general">{t("general")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="conteudo_en">{t("contentEnglish")} *</Label>
              <Textarea
                id="conteudo_en"
                placeholder="Payment Terms: {{advance_percentage}}% T/T in advance, {{shipment_percentage}}% T/T before shipment"
                rows={3}
                value={formData.conteudo_en}
                onChange={(e) => setFormData({ ...formData, conteudo_en: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="conteudo_pt">{t("contentPortuguese")}</Label>
              <Textarea
                id="conteudo_pt"
                placeholder="Condições de Pagamento: {{advance_percentage}}% T/T antecipado, {{shipment_percentage}}% T/T antes do embarque"
                rows={3}
                value={formData.conteudo_pt}
                onChange={(e) => setFormData({ ...formData, conteudo_pt: e.target.value })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>{t("cancel")}</Button>
            <Button onClick={handleSave}>{editingTerm ? t("update") : t("save")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t("searchTermsConditions")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {categories.map((category) => (
                  <SelectItem key={category.value} value={category.value}>
                    {category.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>
            <FileText className="h-5 w-5 inline mr-2" />
            {t("termsConditions")} ({filteredTerms.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("templateName")}</TableHead>
                  <TableHead>{t("category")}</TableHead>
                  <TableHead>{t("contentEnglish")}</TableHead>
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
                  filteredTerms.map((term) => (
                    <TableRow key={term.id}>
                      <TableCell className="font-medium">{term.nome}</TableCell>
                      <TableCell>{getCategoryBadge(term.categoria)}</TableCell>
                      <TableCell className="max-w-md truncate">
                        {currentLanguage === "en-US" ? term.conteudo_en : term.conteudo_pt || term.conteudo_en}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={term.ativo}
                            onCheckedChange={(status) => handleToggleStatus(term.id, status)}
                          />
                          <Label>{term.ativo ? t("active") : t("inactive")}</Label>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(term)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button variant="ghost" size="icon" onClick={() => handleDelete(term.id)}>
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
