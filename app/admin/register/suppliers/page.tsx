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
import { Search, Plus, Edit, Trash2, ArrowLeft } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"
import Link from "next/link"
import { useToast } from "@/components/ui/use-toast"
import { Switch } from "@/components/ui/switch"

export default function SuppliersPage() {
  const { t } = useTranslation()
  const { toast } = useToast()
  const [suppliers, setSuppliers] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState("")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingSupplier, setEditingSupplier] = useState<any | null>(null);
  const [formData, setFormData] = useState({
    id: null,
    nome_empresa: "",
    cnpj: "",
    endereco: "",
    cidade: "",
    estado: "",
    provincia: "",
    cep: "",
    pais: "",
    telefone: "",
    email: "",
    website: "",
    nome_contato: "",
    cargo_contato: "",
    telefone_contato: "",
    email_contato: "",
    observacoes: "",
  });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { id, value } = e.target;
    setFormData((prev) => ({ ...prev, [id]: value }));
  };

  const resetFormData = () => {
    setFormData({
      id: null,
      nome_empresa: "",
      cnpj: "",
      endereco: "",
      cidade: "",
      estado: "",
      provincia: "",
      cep: "",
      pais: "",
      telefone: "",
      email: "",
      website: "",
      nome_contato: "",
      cargo_contato: "",
      telefone_contato: "",
      email_contato: "",
      observacoes: "",
    });
  };

  const fetchSuppliers = async () => {
    setLoading(true)
    try {
      const res = await fetch("/api/suppliers")
      const data = await res.json()
      if (data.success) {
        setSuppliers(data.data)
      } else {
        setError(data.error || "Erro ao buscar fornecedores")
        toast({ title: "Erro", description: data.error, variant: "destructive" })
      }
    } catch (err: any) {
      setError(err.message || "Erro de conexão")
      toast({ title: "Erro de Conexão", description: "Não foi possível conectar ao servidor.", variant: "destructive" })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchSuppliers()
  }, [])

  const handleSaveSupplier = async () => {
    const url = '/api/suppliers';
    const method = editingSupplier ? 'PUT' : 'POST';

    const payload: any = { ...formData };
    if (!editingSupplier) {
      delete payload.id; // Garante que o ID não seja enviado na criação
    } else {
      payload.id = editingSupplier.id;
    }

    try {
      const res = await fetch(url, {
        method: method,
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        toast({ title: "Sucesso", description: data.message });
        setIsDialogOpen(false);
        fetchSuppliers(); 
      } else {
        toast({ title: "Erro", description: data.error, variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Erro de Rede", description: "Não foi possível conectar ao servidor.", variant: "destructive" });
    }
  };

  const handleNew = () => {
    setEditingSupplier(null);
    resetFormData();
    setIsDialogOpen(true);
  };

  const handleEdit = (supplier: any) => {
    setEditingSupplier(supplier);
    setFormData({
      id: supplier.id,
      nome_empresa: supplier.nome_empresa || "",
      cnpj: supplier.cnpj || "",
      endereco: supplier.endereco || "",
      cidade: supplier.cidade || "",
      estado: supplier.estado || "",
      provincia: supplier.provincia || "",
      cep: supplier.cep || "",
      pais: supplier.pais || "",
      telefone: supplier.telefone || "",
      email: supplier.email || "",
      website: supplier.website || "",
      nome_contato: supplier.nome_contato || "",
      cargo_contato: supplier.cargo_contato || "",
      telefone_contato: supplier.telefone_contato || "",
      email_contato: supplier.email_contato || "",
      observacoes: supplier.observacoes || "",
    });
    setIsDialogOpen(true);
  };

  const handleDelete = async (id: number) => {
    if (!confirm(t("confirmDeleteSupplier"))) {
      return;
    }

    try {
      const res = await fetch('/api/suppliers', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id }),
      });

      const data = await res.json();

      if (data.success) {
        toast({ title: "Sucesso", description: data.message });
        fetchSuppliers(); // Re-fetch para atualizar a lista
      } else {
        toast({ title: "Erro", description: data.error, variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Erro de Rede", description: "Não foi possível conectar ao servidor.", variant: "destructive" });
    }
  };

  const handleToggleActive = async (id: number, ativo: boolean) => {
    try {
      const res = await fetch('/api/suppliers', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, ativo: !ativo }),
      });
      const data = await res.json();
      if (data.success) {
        toast({ title: "Sucesso", description: data.message });
        fetchSuppliers(); // Re-fetch para atualizar a lista
      } else {
        toast({ title: "Erro", description: data.error, variant: "destructive" });
      }
    } catch (error) {
      toast({ title: "Erro de Rede", description: "Não foi possível conectar ao servidor.", variant: "destructive" });
    }
  };

  const isSaveDisabled = !formData.nome_empresa.trim() || !formData.endereco.trim() || !formData.cep.trim() || !formData.pais.trim();

  const filteredSuppliers = suppliers.filter(
    (sup) =>
      (sup.nome_empresa || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (sup.email || "").toLowerCase().includes(searchQuery.toLowerCase()) ||
      (sup.pais || "").toLowerCase().includes(searchQuery.toLowerCase()),
  )

  return (
    <div className="container mx-auto py-6 px-4">
      <div className="flex items-center gap-4 mb-6">
        <Link href="/admin/register">
          <Button variant="outline" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div className="flex-1">
          <h1 className="text-2xl font-bold">{t("suppliers")}</h1>
          <p className="text-muted-foreground">{t("manageSuppliers")}</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2" onClick={handleNew}>
              <Plus className="h-4 w-4" />
              {t("newSupplier")}
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingSupplier ? t("editSupplier") : t("newSupplier")}</DialogTitle>
              <DialogDescription>
                {t("fillSupplierData")}
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              {/* Campos Obrigatórios */}
              <div className="bg-blue-50 p-4 rounded-lg border border-blue-200">
                <h3 className="text-lg font-medium text-blue-800 mb-4">{t("requiredFields")}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="nome_empresa" className="text-blue-800 font-medium">{t("supplierName")} *</Label>
                    <Input id="nome_empresa" value={formData.nome_empresa} onChange={handleInputChange} className="border-blue-300" />
                  </div>
                  <div>
                    <Label htmlFor="pais" className="text-blue-800 font-medium">{t("country")} *</Label>
                    <Input id="pais" value={formData.pais} onChange={handleInputChange} className="border-blue-300" />
                  </div>
                </div>
                <div className="mt-4">
                  <Label htmlFor="endereco" className="text-blue-800 font-medium">{t("completeAddress")} *</Label>
                  <Textarea id="endereco" value={formData.endereco} onChange={handleInputChange} className="border-blue-300" />
                </div>
                <div className="mt-4">
                  <Label htmlFor="cep" className="text-blue-800 font-medium">{t("postalCode")} *</Label>
                  <Input id="cep" value={formData.cep} onChange={handleInputChange} className="border-blue-300" />
                </div>
              </div>

              {/* Campos Opcionais */}
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <h3 className="text-lg font-medium text-gray-700 mb-4">{t("optionalFields")}</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="cnpj">CNPJ</Label>
                    <Input id="cnpj" value={formData.cnpj} onChange={handleInputChange} />
                  </div>
                  <div>
                    <Label htmlFor="cidade">{t("city")}</Label>
                    <Input id="cidade" value={formData.cidade} onChange={handleInputChange} />
                  </div>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-4">
                  <div>
                    <Label htmlFor="estado">{t("state")}</Label>
                    <Input id="estado" value={formData.estado} onChange={handleInputChange} />
                  </div>
                  <div>
                    <Label htmlFor="provincia">{t("province")}</Label>
                    <Input id="provincia" value={formData.provincia} onChange={handleInputChange} />
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                 <div>
                    <Label htmlFor="telefone">{t("phone")}</Label>
                    <Input id="telefone" value={formData.telefone} onChange={handleInputChange}/>
                </div>
                <div>
                    <Label htmlFor="email">{t("email")}</Label>
                    <Input id="email" type="email" value={formData.email} onChange={handleInputChange}/>
                </div>
                <div>
                    <Label htmlFor="website">{t("website")}</Label>
                    <Input id="website" value={formData.website} onChange={handleInputChange}/>
                </div>
              </div>
              <hr/>
              <h3 className="text-lg font-medium">{t("mainContact")}</h3>
               <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                 <div>
                    <Label htmlFor="nome_contato">{t("contactName")}</Label>
                    <Input id="nome_contato" value={formData.nome_contato} onChange={handleInputChange}/>
                </div>
                <div>
                    <Label htmlFor="cargo_contato">{t("position")}</Label>
                    <Input id="cargo_contato" value={formData.cargo_contato} onChange={handleInputChange}/>
                </div>
                <div>
                    <Label htmlFor="telefone_contato">{t("directPhone")}</Label>
                    <Input id="telefone_contato" value={formData.telefone_contato} onChange={handleInputChange}/>
                </div>
                <div>
                    <Label htmlFor="email_contato">{t("directEmail")}</Label>
                    <Input id="email_contato" type="email" value={formData.email_contato} onChange={handleInputChange}/>
                </div>
              </div>
              <hr/>
              <div>
                <Label htmlFor="observacoes">{t("observations")}</Label>
                <Textarea id="observacoes" value={formData.observacoes} onChange={handleInputChange}/>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsDialogOpen(false)}>{t("cancel")}</Button>
              <Button onClick={handleSaveSupplier} disabled={isSaveDisabled}>
                {editingSupplier ? t("updateSupplier") : t("saveSupplier")}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex items-center justify-between mb-6">
        <div className="relative w-full max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder={t("searchSuppliers")}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>
            {t("registeredSuppliers")} ({filteredSuppliers.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("company")}</TableHead>
                <TableHead>{t("country")}</TableHead>
                <TableHead>{t("contact")}</TableHead>
                <TableHead>{t("status")}</TableHead>
                <TableHead className="text-right">{t("actions")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">
                    {t("loading")}
                  </TableCell>
                </TableRow>
              ) : error ? (
                <TableRow>
                  <TableCell colSpan={5} className="text-center text-red-500">
                    {error}
                  </TableCell>
                </TableRow>
              ) : filteredSuppliers.length > 0 ? (
                filteredSuppliers.map((supplier) => (
                  <TableRow key={supplier.id}>
                    <TableCell>
                      <div className="flex flex-col">
                        <span className="font-medium">{supplier.nome_empresa}</span>
                        <span className="text-sm text-muted-foreground">{supplier.email}</span>
                      </div>
                    </TableCell>
                    <TableCell>{supplier.pais}</TableCell>
                    <TableCell>
                      <div className="flex flex-col">
                        <span>{supplier.nome_contato || "-"}</span>
                        <span className="text-sm text-muted-foreground">{supplier.email_contato}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant={supplier.ativo ? "default" : "secondary"}>
                        {supplier.ativo ? t("active") : t("inactive")}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center justify-end gap-2">
                        <Button variant="ghost" size="icon" onClick={() => handleEdit(supplier)}>
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Switch
                          checked={!!supplier.ativo}
                          onCheckedChange={() => handleToggleActive(supplier.id, !!supplier.ativo)}
                          aria-label={supplier.ativo ? "Desativar" : "Ativar"}
                          className="data-[state=checked]:bg-green-500 data-[state=unchecked]:bg-gray-300"
                        />
                        <Button variant="ghost" size="icon" onClick={() => handleDelete(supplier.id)}>
                          <Trash2 className="h-4 w-4 text-red-500" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={5} className="text-center">
                    {t("noSuppliersFound")}
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  )
}
