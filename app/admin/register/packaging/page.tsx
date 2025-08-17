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
import { Search, Plus, Edit, Trash2, ArrowLeft, Package } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"
import Link from "next/link"
import { Switch } from "@/components/ui/switch"

interface PackagingType {
  id: number
  codigo: string
  nome: string
  descricao: string
  ativo: boolean
}

export default function PackagingPage() {
  const { t } = useTranslation()
  const [packagingTypes, setPackagingTypes] = useState<PackagingType[]>([])
  const [filteredPackaging, setFilteredPackaging] = useState<PackagingType[]>([])
  const [searchQuery, setSearchQuery] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingPackaging, setEditingPackaging] = useState<PackagingType | null>(null)
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState({ codigo: "", nome: "", descricao: "" })

  const fetchPackagingTypes = async () => {
    try {
      setLoading(true)
      const res = await fetch("/api/packaging-types")
      const data = await res.json()
      if (data.success) {
        setPackagingTypes(data.data)
        setFilteredPackaging(data.data)
      }
    } catch (error) {
      console.error("Failed to fetch packaging types:", error)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchPackagingTypes()
  }, [])

  useEffect(() => {
    const filtered = packagingTypes.filter(
      (p) =>
        p.codigo.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.nome.toLowerCase().includes(searchQuery.toLowerCase()) ||
        p.descricao.toLowerCase().includes(searchQuery.toLowerCase()),
    )
    setFilteredPackaging(filtered)
  }, [searchQuery, packagingTypes])

  const handleOpenDialog = (packaging: PackagingType | null) => {
    setEditingPackaging(packaging)
    setFormData(
      packaging
        ? { codigo: packaging.codigo, nome: packaging.nome, descricao: packaging.descricao }
        : { codigo: "", nome: "", descricao: "" },
    )
    setIsDialogOpen(true)
  }

  const handleSave = async () => {
    const url = editingPackaging
      ? `/api/packaging-types/${editingPackaging.id}`
      : "/api/packaging-types"
    const method = editingPackaging ? "PUT" : "POST"

    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      })
      if (res.ok) {
        fetchPackagingTypes()
        setIsDialogOpen(false)
      } else {
        console.error("Failed to save packaging type")
      }
    } catch (error) {
      console.error("Failed to save packaging type:", error)
    }
  }

  const handleDelete = async (id: number) => {
    if (confirm(t("confirmDelete"))) {
      try {
        const res = await fetch(`/api/packaging-types/${id}`, { method: "DELETE" })
        if (res.ok) {
          fetchPackagingTypes()
        } else {
          console.error("Failed to delete packaging type")
        }
      } catch (error) {
        console.error("Failed to delete packaging type:", error)
      }
    }
  }

  const handleToggleStatus = async (id: number, ativo: boolean) => {
    try {
      const res = await fetch(`/api/packaging-types/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ativo }),
      })
      if (res.ok) {
        fetchPackagingTypes()
      } else {
        console.error("Failed to update packaging status")
      }
    } catch (error) {
      console.error("Failed to update packaging status:", error)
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
          <h1 className="text-2xl font-bold">{t("packagingTypes")}</h1>
          <p className="text-muted-foreground">{t("managePackaging")}</p>
        </div>
        <Button className="gap-2" onClick={() => handleOpenDialog(null)}>
          <Plus className="h-4 w-4" />
          {t("newPackaging")}
        </Button>
      </div>
      
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>{editingPackaging ? t("editPackaging") : t("newPackaging")}</DialogTitle>
            <DialogDescription>{t("managePackaging")}</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="codigo">{t("packagingCode")} *</Label>
                <Input
                  id="codigo"
                  placeholder="STD_EXPORT"
                  maxLength={20}
                  value={formData.codigo}
                  onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="nome">{t("packagingName")} *</Label>
                <Input
                  id="nome"
                  placeholder="Standard Export Packing"
                  value={formData.nome}
                  onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="descricao">{t("packagingDescription")}</Label>
              <Textarea
                id="descricao"
                placeholder={t("packagingDescription")}
                rows={3}
                value={formData.descricao}
                onChange={(e) => setFormData({ ...formData, descricao: e.target.value })}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
              {t("cancel")}
            </Button>
            <Button onClick={handleSave}>
              {editingPackaging ? t("update") : t("save")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Filtros */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t("searchPackaging")}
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
            <Package className="h-5 w-5 inline mr-2" />
            {t("packagingTypes")} ({filteredPackaging.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("packagingCode")}</TableHead>
                  <TableHead>{t("packagingName")}</TableHead>
                  <TableHead>{t("packagingDescription")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                  <TableHead className="text-right">{t("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center">{t("loading")}</TableCell>
                  </TableRow>
                ) : filteredPackaging.map((packaging) => (
                  <TableRow key={packaging.id}>
                    <TableCell>
                      <Badge variant="outline" className="font-mono">{packaging.codigo}</Badge>
                    </TableCell>
                    <TableCell className="font-medium">{packaging.nome}</TableCell>
                    <TableCell className="max-w-md">
                      <p className="text-sm text-muted-foreground">{packaging.descricao}</p>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={packaging.ativo}
                          onCheckedChange={(status) => handleToggleStatus(packaging.id, status)}
                        />
                        <Label>{packaging.ativo ? t("active") : t("inactive")}</Label>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleOpenDialog(packaging)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(packaging.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
