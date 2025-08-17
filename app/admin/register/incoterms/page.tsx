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
import Link from "next/link"
import { Switch } from "@/components/ui/switch"
import { useTranslation } from "@/lib/TranslationProvider"

interface Incoterm {
  id: number
  codigo: string
  nome: string
  descricao: string
  responsabilidades: string
  ativo: boolean
}

export default function IncotermsPage() {
  const { t } = useTranslation()
  const [searchQuery, setSearchQuery] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingIncoterm, setEditingIncoterm] = useState<Incoterm | null>(null)
  const [incoterms, setIncoterms] = useState<Incoterm[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetchIncoterms()
  }, [])

  const fetchIncoterms = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/incoterms")
      const data = await response.json()
      
      if (data.success) {
        setIncoterms(data.data)
      } else {
        setError(data.error || "Erro ao carregar incoterms")
      }
    } catch (error) {
      setError("Erro ao conectar com o servidor")
      console.error("Erro ao buscar incoterms:", error)
    } finally {
      setLoading(false)
    }
  }

  const toggleStatus = async (id: number, currentStatus: boolean) => {
    try {
      const response = await fetch("/api/incoterms", {
        method: "PUT",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          id,
          ativo: !currentStatus,
        }),
      })

      const data = await response.json()
      
      if (data.success) {
        // Atualiza o estado local
        setIncoterms(prev => 
          prev.map(incoterm => 
            incoterm.id === id 
              ? { ...incoterm, ativo: !currentStatus }
              : incoterm
          )
        )
      } else {
        setError(data.error || "Erro ao atualizar status")
      }
    } catch (error) {
      setError("Erro ao conectar com o servidor")
      console.error("Erro ao atualizar status:", error)
    }
  }

  const filteredIncoterms = incoterms.filter(
    (incoterm) =>
      incoterm.codigo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      incoterm.nome.toLowerCase().includes(searchQuery.toLowerCase()) ||
      incoterm.descricao.toLowerCase().includes(searchQuery.toLowerCase()),
  )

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
          <h1 className="text-2xl font-bold">{t('Incoterms')}</h1>
          <p className="text-muted-foreground">{t('Configure international commercial terms')}</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              {t('New Incoterm')}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>{editingIncoterm ? t('Edit Incoterm') : t('New Incoterm')}</DialogTitle>
              <DialogDescription>{t('Configure international commercial terms')}</DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="codigo">{t('Incoterm Code *')}</Label>
                  <Input id="codigo" placeholder="FOB" maxLength={10} />
                </div>
                <div>
                  <Label htmlFor="nome">{t('Incoterm Name *')}</Label>
                  <Input id="nome" placeholder="Free On Board" />
                </div>
              </div>

              <div>
                <Label htmlFor="descricao">{t('Description')}</Label>
                <Textarea id="descricao" placeholder={t('Description')} rows={3} />
              </div>

              <div>
                <Label htmlFor="responsabilidades">{t('Responsibilities')}</Label>
                <Textarea id="responsabilidades" placeholder={t('Responsibilities')} rows={3} />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                {t('Cancel')}
              </Button>
              <Button onClick={() => setIsDialogOpen(false)}>
                {editingIncoterm ? t('Update Incoterm') : t('Save Incoterm')}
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
                placeholder={t('Search Incoterms')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Mensagem de erro */}
      {error && (
        <Card className="mb-6 border-red-200 bg-red-50">
          <CardContent className="p-4">
            <p className="text-red-800">{error}</p>
          </CardContent>
        </Card>
      )}

      {/* Tabela */}
      <Card>
        <CardHeader>
          <CardTitle>
            {t('Incoterms')} ({filteredIncoterms.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
              <span className="ml-2 text-muted-foreground">{t('Carregando Incoterms...')}</span>
            </div>
          ) : (
            <div className="rounded-md border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>ID</TableHead>
                    <TableHead>{t('Incoterm Code')}</TableHead>
                    <TableHead>{t('Incoterm Name')}</TableHead>
                    <TableHead>{t('Description')}</TableHead>
                    <TableHead>{t('Responsibilities')}</TableHead>
                    <TableHead>{t('Status')}</TableHead>
                    <TableHead className="text-right">{t('Actions')}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredIncoterms.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                        {searchQuery ? t('Nenhum Incoterm encontrado para a busca.') : t('Nenhum Incoterm cadastrado.')}
                      </TableCell>
                    </TableRow>
                  ) : (
                    filteredIncoterms.map((incoterm) => (
                      <TableRow key={incoterm.id}>
                        <TableCell className="font-mono text-sm">{incoterm.id}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className="font-mono">
                            {incoterm.codigo}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">{incoterm.nome}</TableCell>
                        <TableCell className="max-w-md">
                          <p className="text-sm text-muted-foreground">{incoterm.descricao}</p>
                        </TableCell>
                        <TableCell className="max-w-md">
                          <p className="text-sm text-muted-foreground">{incoterm.responsabilidades}</p>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Switch 
                              checked={incoterm.ativo} 
                              onCheckedChange={() => toggleStatus(incoterm.id, incoterm.ativo)}
                            />
                            <Badge variant={incoterm.ativo ? "default" : "secondary"}>
                              {incoterm.ativo ? "Ativo" : "Inativo"}
                            </Badge>
                          </div>
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => {
                                setEditingIncoterm(incoterm)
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
