"use client"

import { useState, useEffect } from "react"
import { ArrowLeft, BarChart3, TrendingUp, TrendingDown, DollarSign, Calendar, FileText, Download, Plus, Edit, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useTranslation } from "@/lib/TranslationProvider"
import Link from "next/link"

export default function DreSettingsPage() {
  const { t } = useTranslation()
  const [searchTerm, setSearchTerm] = useState("")
  const [selectedPeriod, setSelectedPeriod] = useState("monthly")
  const [autoGenerateReports, setAutoGenerateReports] = useState(true)

  const dreReports = [
    {
      id: 1,
      name: "DRE Janeiro 2024",
      period: "2024-01",
      type: "monthly",
      status: "completed",
      revenue: 125000.00,
      expenses: 89000.00,
      profit: 36000.00,
      margin: 28.8,
      created_at: "2024-01-31",
      last_updated: "2024-02-01 10:30",
    },
    {
      id: 2,
      name: "DRE Dezembro 2023",
      period: "2023-12",
      type: "monthly",
      status: "completed",
      revenue: 118000.00,
      expenses: 85000.00,
      profit: 33000.00,
      margin: 28.0,
      created_at: "2023-12-31",
      last_updated: "2024-01-02 09:15",
    },
    {
      id: 3,
      name: "DRE Trimestral Q4 2023",
      period: "2023-Q4",
      type: "quarterly",
      status: "completed",
      revenue: 345000.00,
      expenses: 245000.00,
      profit: 100000.00,
      margin: 29.0,
      created_at: "2023-12-31",
      last_updated: "2024-01-05 14:20",
    },
    {
      id: 4,
      name: "DRE Anual 2023",
      period: "2023",
      type: "annual",
      status: "completed",
      revenue: 1250000.00,
      expenses: 890000.00,
      profit: 360000.00,
      margin: 28.8,
      created_at: "2023-12-31",
      last_updated: "2024-01-15 16:45",
    },
    {
      id: 5,
      name: "DRE Fevereiro 2024",
      period: "2024-02",
      type: "monthly",
      status: "in_progress",
      revenue: 0.00,
      expenses: 0.00,
      profit: 0.00,
      margin: 0.0,
      created_at: "2024-02-01",
      last_updated: "2024-02-15 11:00",
    },
  ]

  const filteredReports = dreReports.filter(
    (report) =>
      report.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      report.period.toLowerCase().includes(searchTerm.toLowerCase())
  )

  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2,
    }).format(value)
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge variant="default" className="bg-green-100 text-green-800">Concluído</Badge>
      case 'in_progress':
        return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Em Andamento</Badge>
      case 'draft':
        return <Badge variant="outline">Rascunho</Badge>
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const getTypeBadge = (type: string) => {
    switch (type) {
      case 'monthly':
        return <Badge variant="secondary">Mensal</Badge>
      case 'quarterly':
        return <Badge variant="secondary">Trimestral</Badge>
      case 'annual':
        return <Badge variant="secondary">Anual</Badge>
      default:
        return <Badge variant="outline">{type}</Badge>
    }
  }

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
          <h1 className="text-3xl font-bold">{t("dreSettings")}</h1>
          <p className="text-muted-foreground">{t("configureDreSettings")}</p>
        </div>
      </div>

      <div className="grid gap-6 mb-6 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Relatórios</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dreReports.length}</div>
            <p className="text-xs text-muted-foreground">
              {dreReports.filter((r) => r.status === "completed").length} concluídos
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Receita Total</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(dreReports.reduce((sum, r) => sum + r.revenue, 0))}
            </div>
            <p className="text-xs text-muted-foreground">Todos os períodos</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Lucro Total</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">
              {formatCurrency(dreReports.reduce((sum, r) => sum + r.profit, 0))}
            </div>
            <p className="text-xs text-muted-foreground">Margem média 28.8%</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Geração Automática</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <Switch checked={autoGenerateReports} onCheckedChange={setAutoGenerateReports} />
              <Label className="text-sm">{autoGenerateReports ? "Ativado" : "Desativado"}</Label>
            </div>
            <p className="text-xs text-muted-foreground mt-1">Relatórios mensais</p>
          </CardContent>
        </Card>
      </div>

      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">Relatórios DRE</h2>
            <p className="text-muted-foreground">{t("manageDreReports")}</p>
          </div>
          <div className="flex gap-2">
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Novo Relatório
            </Button>
          </div>
        </div>

        <div className="flex gap-4 items-center">
          <div className="flex-1">
            <Input
              placeholder="Buscar relatórios..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="max-w-sm"
            />
          </div>
          <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Filtrar por período" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todos os Períodos</SelectItem>
              <SelectItem value="monthly">Mensais</SelectItem>
              <SelectItem value="quarterly">Trimestrais</SelectItem>
              <SelectItem value="annual">Anuais</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="rounded-md border">
          <div className="grid grid-cols-8 gap-4 p-4 font-medium border-b bg-muted/50">
            <div>Nome</div>
            <div>Período</div>
            <div>Tipo</div>
            <div>Receita</div>
            <div>Despesas</div>
            <div>Lucro</div>
            <div>Status</div>
            <div>Ações</div>
          </div>

          {filteredReports.map((report) => (
            <div key={report.id} className="grid grid-cols-8 gap-4 p-4 border-b items-center">
              <div className="font-medium">{report.name}</div>
              <div>{report.period}</div>
              <div>{getTypeBadge(report.type)}</div>
              <div className="text-green-600 font-medium">{formatCurrency(report.revenue)}</div>
              <div className="text-red-600 font-medium">{formatCurrency(report.expenses)}</div>
              <div className="text-blue-600 font-medium">{formatCurrency(report.profit)}</div>
              <div>{getStatusBadge(report.status)}</div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm">
                  <FileText className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm">
                  <Download className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm">
                  <Edit className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="sm" className="text-destructive">
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
} 