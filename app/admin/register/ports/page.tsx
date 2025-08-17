"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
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
import { Search, Plus, Edit, Trash2, ArrowLeft } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"
import Link from "next/link"
import { Switch } from "@/components/ui/switch"

interface Port {
  id: number
  codigo: string
  nome: string
  cidade: string
  pais: string
  tipo: string
  ativo: boolean
}

export default function PortsPage() {
  const { t } = useTranslation()
  const [searchQuery, setSearchQuery] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingPort, setEditingPort] = useState<Port | null>(null)
  const [ports, setPorts] = useState<Port[]>([])
  const [loading, setLoading] = useState(true)
  const [formData, setFormData] = useState({
    codigo: "",
    nome: "",
    cidade: "",
    pais: "",
    tipo: "",
  })

  useEffect(() => {
    fetchPorts()
  }, [])

  const fetchPorts = async () => {
    try {
      setLoading(true)
      const response = await fetch("/api/shipping-ports")
      const data = await response.json()
      
      if (data.success) {
        setPorts(data.data)
      } else {
        console.error("Erro ao buscar portos:", data.error)
      }
    } catch (error) {
      console.error("Erro ao buscar portos:", error)
    } finally {
      setLoading(false)
    }
  }

  const handleSubmit = async () => {
    try {
      const url = editingPort ? `/api/shipping-ports/${editingPort.id}` : "/api/shipping-ports"
      const method = editingPort ? "PUT" : "POST"
      
      const response = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(formData),
      })

      const data = await response.json()
      
      if (data.success) {
        setIsDialogOpen(false)
        setEditingPort(null)
        setFormData({ codigo: "", nome: "", cidade: "", pais: "", tipo: "" })
        fetchPorts()
      } else {
        console.error("Erro ao salvar porto:", data.error)
      }
    } catch (error) {
      console.error("Erro ao salvar porto:", error)
    }
  }

  const handleToggleStatus = async (portId: number, newStatus: boolean) => {
    try {
      const response = await fetch(`/api/shipping-ports/${portId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ ativo: newStatus }),
      });

      const data = await response.json();
      if (data.success) {
        fetchPorts();
      } else {
        console.error('Erro ao mudar status do porto:', data.error);
      }
    } catch (error) {
      console.error('Erro ao mudar status do porto:', error);
    }
  };

  const handleEdit = (port: Port) => {
    setEditingPort(port)
    setFormData({
      codigo: port.codigo,
      nome: port.nome,
      cidade: port.cidade,
      pais: port.pais,
      tipo: port.tipo,
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (portId: number) => {
    if (confirm(t("confirmDelete"))) {
      try {
        const response = await fetch(`/api/shipping-ports/${portId}`, {
          method: "DELETE",
        })

        const data = await response.json()
        
        if (data.success) {
          fetchPorts()
        } else {
          console.error("Erro ao deletar porto:", data.error)
        }
      } catch (error) {
        console.error("Erro ao deletar porto:", error)
      }
    }
  }

  const filteredPorts = ports.filter(
    (port) =>
      port.nome.toLowerCase().includes(searchQuery.toLowerCase()) ||
      port.codigo.toLowerCase().includes(searchQuery.toLowerCase()) ||
      port.pais.toLowerCase().includes(searchQuery.toLowerCase()),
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
          <h1 className="text-2xl font-bold">{t("shippingPorts")}</h1>
          <p className="text-muted-foreground">{t("manageShippingPorts")}</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              {t("newPort")}
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{editingPort ? t("editPort") : t("newPort")}</DialogTitle>
              <DialogDescription>{t("configurePortDescription")}</DialogDescription>
            </DialogHeader>

            <div className="grid gap-4 py-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="codigo">{t("portCode")} *</Label>
                  <Input 
                    id="codigo" 
                    placeholder={t("portCodePlaceholder")}
                    value={formData.codigo}
                    onChange={(e) => setFormData({ ...formData, codigo: e.target.value })}
                  />
                  <p className="text-xs text-muted-foreground mt-1">{t("portCodeDescription")}</p>
                </div>
                <div>
                  <Label htmlFor="nome">{t("portName")} *</Label>
                  <Input 
                    id="nome" 
                    placeholder={t("portNamePlaceholder")}
                    value={formData.nome}
                    onChange={(e) => setFormData({ ...formData, nome: e.target.value })}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="cidade">{t("city")}</Label>
                  <Input 
                    id="cidade" 
                    placeholder="Ex: Hong Kong"
                    value={formData.cidade}
                    onChange={(e) => setFormData({ ...formData, cidade: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="pais">{t("country")} *</Label>
                  <Input 
                    id="pais" 
                    placeholder="Ex: Hong Kong"
                    value={formData.pais}
                    onChange={(e) => setFormData({ ...formData, pais: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="tipo">{t("port_type")}</Label>
                <Select value={formData.tipo} onValueChange={(value) => setFormData({ ...formData, tipo: value })}>
                  <SelectTrigger>
                    <SelectValue placeholder={t("selectPortType")} />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="Marítimo">{t("maritime")}</SelectItem>
                    <SelectItem value="Aéreo">{t("air")}</SelectItem>
                    <SelectItem value="Terrestre">{t("land")}</SelectItem>
                    <SelectItem value="Fluvial">{t("river")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => {
                setIsDialogOpen(false)
                setEditingPort(null)
                setFormData({ codigo: "", nome: "", cidade: "", pais: "", tipo: "" })
              }}>
                {t("cancel")}
              </Button>
              <Button onClick={handleSubmit}>
                {editingPort ? t("update") : t("save")} {t("port")}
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
                placeholder={t("searchPorts")}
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
            {t("registeredPorts")} ({filteredPorts.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("code")}</TableHead>
                  <TableHead>{t("name")}</TableHead>
                  <TableHead>{t("location")}</TableHead>
                  <TableHead>{t("type")}</TableHead>
                  <TableHead>{t("status")}</TableHead>
                  <TableHead className="text-right">{t("actions")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8">
                      {t("loading")}
                    </TableCell>
                  </TableRow>
                ) : filteredPorts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">
                      {t("no_records_found")}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredPorts.map((port) => (
                    <TableRow key={port.id}>
                      <TableCell>
                        <Badge variant="outline">{port.codigo}</Badge>
                      </TableCell>
                      <TableCell className="font-medium">{port.nome}</TableCell>
                      <TableCell>
                        <div>
                          <p>{port.cidade}</p>
                          <p className="text-sm text-muted-foreground">{port.pais}</p>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="secondary">{port.tipo}</Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={port.ativo}
                            onCheckedChange={(newStatus) => handleToggleStatus(port.id, newStatus)}
                            id={`status-${port.id}`}
                          />
                          <Label htmlFor={`status-${port.id}`} className="cursor-pointer">
                            {port.ativo ? t("active") : t("inactive")}
                          </Label>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleEdit(port)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDelete(port.id)}
                          >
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
