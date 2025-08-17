"use client"

import { useState, useEffect, useRef } from "react"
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
import { Search, Plus, Edit, Trash2, Upload, ArrowLeft, FileText, Eye } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"
import Link from "next/link"
import { Switch } from "@/components/ui/switch"
import { useToast } from "@/components/ui/use-toast"

// Definir tipo para exportador
interface Exporter {
  id?: number;
  nome_empresa: string;
  cnpj: string;
  registration_number: string;
  endereco: string;
  cidade: string;
  estado: string;
  cep: string;
  pais: string;
  telefone: string;
  email: string;
  website: string;
  logo_url: string;
  carimbo_url?: string;
  nome_contato: string;
  cargo_contato: string;
  telefone_contato: string;
  email_contato: string;
  ativo: boolean;
  bank_details: {
    informacoes_bancarias?: string;
  };
  lang: string;
}

export default function ExportersPage() {
  const { t } = useTranslation()
  const [searchQuery, setSearchQuery] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingExporter, setEditingExporter] = useState<Exporter | null>(null)
  const [exportadores, setExportadores] = useState<Exporter[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const { toast } = useToast()
  const [logoUrl, setLogoUrl] = useState<string>("")
  const [logoPreview, setLogoPreview] = useState<string>("")
  const [uploadingLogo, setUploadingLogo] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [viewingExporter, setViewingExporter] = useState<Exporter | null>(null)
  const [carimboUrl, setCarimboUrl] = useState<string>("")
  const [carimboPreview, setCarimboPreview] = useState<string>("")
  const [uploadingCarimbo, setUploadingCarimbo] = useState(false)
  const carimboInputRef = useRef<HTMLInputElement>(null)

  const emptyExporter: Exporter = {
    nome_empresa: '',
    cnpj: '',
    registration_number: '',
    endereco: '',
    cidade: '',
    estado: '',
    cep: '',
    pais: '',
    telefone: '',
    email: '',
    website: '',
    logo_url: '',
    carimbo_url: '',
    nome_contato: '',
    cargo_contato: '',
    telefone_contato: '',
    email_contato: '',
    ativo: true,
    bank_details: {
      informacoes_bancarias: '',
    },
    lang: 'pt',
  }
  const [formExporter, setFormExporter] = useState<Exporter>(emptyExporter)

  // Buscar exportadores reais do backend
  useEffect(() => {
    async function fetchExporters() {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch("/api/exporters")
        const data = await res.json()
        if (data.success) {
          setExportadores(data.data)
        } else {
          setError(data.error || "Erro ao buscar exportadores")
        }
      } catch (err: any) {
        setError(err.message || "Erro ao buscar exportadores")
      } finally {
        setLoading(false)
      }
    }
    fetchExporters()
  }, [])

  // Preencher formulário ao editar
  useEffect(() => {
    if (editingExporter) {
      setFormExporter({
        ...emptyExporter,
        ...editingExporter,
        bank_details: { ...emptyExporter.bank_details, ...editingExporter.bank_details }
      })
      setLogoUrl(editingExporter.logo_url || "")
      setLogoPreview(editingExporter.logo_url || "")
      setCarimboUrl(editingExporter.carimbo_url || "")
      setCarimboPreview(editingExporter.carimbo_url || "")
    } else {
      setFormExporter(emptyExporter)
      setLogoUrl("")
      setLogoPreview("")
      setCarimboUrl("")
      setCarimboPreview("")
    }
  }, [editingExporter, isDialogOpen])

  // Atualizar campos do formulário
  function handleFormChange(e: any) {
    const { id, value } = e.target
    if (id in formExporter.bank_details) {
      setFormExporter((prev: any) => ({
        ...prev,
        bank_details: { ...prev.bank_details, [id]: value }
      }))
    } else {
      setFormExporter((prev: any) => ({ ...prev, [id]: value }))
    }
  }

  const filteredExportadores = exportadores.filter(
    (exp) =>
      (exp.nome_empresa || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (exp.email || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (exp.pais || "").toLowerCase().includes(searchQuery.toLowerCase()),
  )

  async function handleToggleActive(id: number, ativo: boolean) {
    try {
      const res = await fetch("/api/exporters", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, ativo: !ativo })
      })
      const data = await res.json()
      if (data.success) {
        setExportadores((prev) => prev.map((exp) => exp.id === id ? { ...exp, ativo: !ativo } : exp))
        toast({ title: data.message, variant: "default" })
      } else {
        toast({ title: data.message || "Erro ao atualizar status", variant: "destructive" })
      }
    } catch (err) {
      toast({ title: "Erro ao conectar ao servidor", variant: "destructive" })
    }
  }

  async function handleDelete(id: number) {
    console.log("ID para deletar (frontend):", id, typeof id);
    if (!confirm("Tem certeza que deseja excluir este exportador?")) return
    try {
      const res = await fetch("/api/exporters", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id })
      })
      const data = await res.json()
      if (data.success) {
        setExportadores((prev) => prev.filter((exp) => exp.id !== id))
        toast({ title: data.message, variant: "default" })
      } else {
        toast({ title: data.message || "Erro ao excluir exportador", variant: "destructive" })
      }
    } catch (err) {
      toast({ title: "Erro ao conectar ao servidor", variant: "destructive" })
    }
  }

  async function handleSaveExporter() {
    const payload = { ...formExporter, logo_url: logoUrl, carimbo_url: carimboUrl }
    if (editingExporter && editingExporter.id) {
      // Atualizar exportador existente
      const res = await fetch("/api/exporters", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...payload, id: editingExporter.id })
      })
      const data = await res.json()
      if (data.success) {
        window.location.reload()
      } else {
        alert(data.message || "Erro ao atualizar exportador")
      }
    } else {
      // Criar novo exportador (mantém lógica existente)
      const res = await fetch("/api/exporters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
      })
      const data = await res.json()
      if (data.success) {
        window.location.reload()
      } else {
        alert(data.message || "Erro ao cadastrar exportador")
      }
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
          <h1 className="text-2xl font-bold">{t("exporters")}</h1>
          <p className="text-muted-foreground">{t("manageExporters")}</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button onClick={() => { setEditingExporter(null); setFormExporter(emptyExporter); }} className="gap-2">
              <Plus className="h-4 w-4" />
              {t("newExporter")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingExporter ? t("editExporter") : t("newExporter")}</DialogTitle>
              <DialogDescription>{t("configureExporterData")}</DialogDescription>
            </DialogHeader>

            <div className="grid gap-6 py-4">
              {/* Dados da Empresa */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{t("companyData")}</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="md:col-span-2">
                      <Label htmlFor="nome_empresa">{t("companyName")} *</Label>
                      <Input id="nome_empresa" value={formExporter.nome_empresa} onChange={handleFormChange} placeholder="Ex: JIANJIAN TECHNOLOGY CO.,LIMITED" />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="endereco">{t("completeAddress")} *</Label>
                    <Textarea id="endereco" value={formExporter.endereco} onChange={handleFormChange} placeholder="Endereço completo da empresa..." rows={3} />
                  </div>
                </CardContent>
              </Card>

              {/* Logo */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{t("companyLogo")}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    {logoPreview ? (
                      <img src={logoPreview} alt="Logo preview" className="mx-auto mb-4 max-h-20 object-contain" />
                    ) : (
                      <Upload className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                    )}
                    <p className="text-sm text-gray-600 mb-2">{t("uploadExporterLogo")}</p>
                    <p className="text-xs text-gray-500">{t("recommendedSize")}</p>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      ref={fileInputRef}
                      onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        setUploadingLogo(true)
                        const formData = new FormData()
                        formData.append("file", file)
                        try {
                          const res = await fetch("/api/upload-exporter-logo", {
                            method: "POST",
                            body: formData,
                          })
                          const data = await res.json()
                          if (data.success && data.url) {
                            setLogoUrl(data.url)
                            setLogoPreview(URL.createObjectURL(file))
                          } else {
                            alert(data.message || "Erro ao fazer upload da logo")
                          }
                        } catch (err) {
                          alert("Erro ao conectar ao servidor")
                        } finally {
                          setUploadingLogo(false)
                        }
                      }}
                    />
                    <Button
                      variant="outline"
                      className="mt-4"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingLogo}
                    >
                      {uploadingLogo ? t("uploading") : t("selectFile")}
                    </Button>
                    {logoUrl && (
                      <div className="mt-2 text-xs text-green-600">{t("logoUploaded")}</div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Carimbo */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{t("exporterStamp")}</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    {carimboPreview ? (
                      <img src={carimboPreview} alt="Carimbo preview" className="mx-auto mb-4 max-h-20 object-contain" />
                    ) : (
                      <Upload className="h-12 w-12 mx-auto text-gray-400 mb-4" />
                    )}
                    <p className="text-sm text-gray-600 mb-2">{t("uploadExporterStamp")}</p>
                    <p className="text-xs text-gray-500">{t("recommendedSize")}</p>
                    <input
                      type="file"
                      accept="image/*"
                      className="hidden"
                      ref={carimboInputRef}
                      onChange={async (e) => {
                        const file = e.target.files?.[0]
                        if (!file) return
                        setUploadingCarimbo(true)
                        const formData = new FormData()
                        formData.append("file", file)
                        try {
                          const res = await fetch("/api/upload-exporter-stamp", {
                            method: "POST",
                            body: formData,
                          })
                          const data = await res.json()
                          if (data.success && data.url) {
                            setCarimboUrl(data.url)
                            setCarimboPreview(URL.createObjectURL(file))
                          } else {
                            alert(data.message || "Erro ao fazer upload do carimbo")
                          }
                        } catch (err) {
                          alert("Erro ao conectar ao servidor")
                        } finally {
                          setUploadingCarimbo(false)
                        }
                      }}
                    />
                    <Button
                      variant="outline"
                      className="mt-4"
                      onClick={() => carimboInputRef.current?.click()}
                      disabled={uploadingCarimbo}
                    >
                      {uploadingCarimbo ? t("uploading") : t("selectFile")}
                    </Button>
                    {carimboUrl && (
                      <div className="mt-2 text-xs text-green-600">{t("stampUploaded")}</div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Contato Principal */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{t("mainContact")}</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="nome_contato">{t("contactName")}</Label>
                      <Input id="nome_contato" value={formExporter.nome_contato} onChange={handleFormChange} placeholder="Nome completo" />
                    </div>
                    <div>
                      <Label htmlFor="cargo_contato">{t("position")}</Label>
                      <Input id="cargo_contato" value={formExporter.cargo_contato} onChange={handleFormChange} placeholder="Export Manager" />
                    </div>
                    <div>
                      <Label htmlFor="telefone_contato">{t("directPhone")}</Label>
                      <Input id="telefone_contato" value={formExporter.telefone_contato} onChange={handleFormChange} placeholder="+852 2234 5679" />
                    </div>
                    <div>
                      <Label htmlFor="email_contato">{t("directEmail")}</Label>
                      <Input id="email_contato" value={formExporter.email_contato} onChange={handleFormChange} type="email" placeholder="contato@empresa.com" />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Dados Bancários */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">{t("bankData")}</CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4">
                  <div>
                    <Label htmlFor="informacoes_bancarias">{t("bankInformation")}</Label>
                    <Textarea
                      id="informacoes_bancarias"
                      value={formExporter.bank_details?.informacoes_bancarias || ""}
                      onChange={e => setFormExporter({
                        ...formExporter,
                        bank_details: { ...formExporter.bank_details, informacoes_bancarias: e.target.value }
                      })}
                      placeholder={t("enterBankInfo")}
                      rows={6}
                    />
                  </div>
                </CardContent>
              </Card>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                {t("cancel")}
              </Button>
              <Button onClick={handleSaveExporter}>
                {editingExporter ? t("updateExporter") : t("saveExporter")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filtros */}
      <Card className="mb-6">
        <CardContent className="p-4">
          <div className="flex items-center justify-between mb-6">
            <div className="relative w-full max-w-sm">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder={t("searchExporters")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Tabela */}
      <Card>
        <CardHeader>
          <CardTitle>
            {t("registeredExporters")} ({filteredExportadores.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading && <div className="mb-4">{t("loading")}</div>}
          {error && <div className="mb-4 text-red-500">{error}</div>}
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("company")}</TableHead>
                  <TableHead>{t("country")}</TableHead>
                  <TableHead>{t("contact")}</TableHead>
                  <TableHead>{t("bank")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                  <TableHead className="text-right">{t("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center">
                      {t("loading")}
                    </TableCell>
                  </TableRow>
                ) : filteredExportadores.length > 0 ? (
                  filteredExportadores.map((exp) => (
                    <TableRow key={exp.id}>
                      <TableCell>
                        <div className="flex flex-col">
                          <span className="font-medium">{exp.nome_empresa}</span>
                          <span className="text-sm text-muted-foreground">{exp.email}</span>
                        </div>
                      </TableCell>
                      <TableCell>{exp.pais}</TableCell>
                      <TableCell>
                        <div className="flex flex-col">
                          <span>{exp.telefone}</span>
                          <a href={`http://${exp.website}`} target="_blank" rel="noopener noreferrer" className="text-sm text-blue-500 hover:underline">
                            {exp.website}
                          </a>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span>{exp.bank_details?.informacoes_bancarias || "-"}</span>
                      </TableCell>
                      <TableCell>
                                              <Badge variant={exp.ativo ? "default" : "secondary"}>
                        {exp.ativo ? t("active") : t("inactive")}
                      </Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            title={t("view")}
                            onClick={() => setViewingExporter(exp)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            title={t("edit")}
                            onClick={() => {
                              setEditingExporter(exp)
                              setIsDialogOpen(true)
                            }}
                          >
                            <FileText className="h-4 w-4" />
                          </Button>
                          <Switch
                            checked={!!exp.ativo}
                            aria-label={exp.ativo ? t("deactivate") : t("activate")}
                            className="data-[state=checked]:bg-green-500 data-[state=unchecked]:bg-gray-300"
                            onCheckedChange={() => { if (typeof exp.id === 'number') handleToggleActive(exp.id, !!exp.ativo) }}
                            title={exp.ativo ? t("deactivate") : t("activate")}
                          />
                          <Button
                            variant="ghost"
                            size="icon"
                            title={t("delete")}
                            onClick={() => { if (typeof exp.id === 'number') handleDelete(exp.id) }}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center">
                      {t("noExportersFound")}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Dialog de visualização do exportador */}
              <Dialog open={!!viewingExporter} onOpenChange={() => setViewingExporter(null)}>
          <DialogContent className="max-w-3xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{t("viewExporter")}</DialogTitle>
              <DialogDescription>{t("viewExporterData")}</DialogDescription>
            </DialogHeader>
            {viewingExporter && (
              <div className="grid gap-4">
                <div><b>Empresa:</b> {viewingExporter.nome_empresa}</div>
                <div><b>País:</b> {viewingExporter.pais}</div>
                <div><b>Email:</b> {viewingExporter.email}</div>
                <div><b>Telefone:</b> {viewingExporter.telefone}</div>
                <div><b>Website:</b> {viewingExporter.website}</div>
                <div><b>Contato:</b> {viewingExporter.nome_contato}</div>
                <div><b>Cargo:</b> {viewingExporter.cargo_contato}</div>
                <div><b>Telefone Contato:</b> {viewingExporter.telefone_contato}</div>
                <div><b>Email Contato:</b> {viewingExporter.email_contato}</div>
                <div><b>Informações Bancárias:</b> {viewingExporter.bank_details?.informacoes_bancarias || "-"}</div>
              </div>
            )}
            <DialogFooter>
              <Button variant="outline" onClick={() => setViewingExporter(null)}>{t("close")}</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
    </div>
  )
}
