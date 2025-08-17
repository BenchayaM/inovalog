"use client"

import { useState, useEffect } from "react"
import { ArrowLeft, Download, Database, Clock, CheckCircle, XCircle, Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { useTranslation } from "@/lib/TranslationProvider"
import Link from "next/link"

export default function BackupSettingsPage() {
  const { t } = useTranslation()
  const [autoBackup, setAutoBackup] = useState(true)
  const [frequency, setFrequency] = useState("daily")
  const [backupHistory, setBackupHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [creatingBackup, setCreatingBackup] = useState(false)
  const [settings, setSettings] = useState<any>({})

  // Carregar dados de backup
  useEffect(() => {
    const fetchBackupData = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/admin/settings/backup')
        const result = await response.json()

        if (result.success) {
          setBackupHistory(result.data.history || [])
          setSettings(result.data.settings || {})
          
          // Configurar estado inicial
          setAutoBackup(result.data.settings?.auto === '1')
          setFrequency(result.data.settings?.frequency || 'daily')
        }
      } catch (error) {
        console.error('Erro ao carregar dados de backup:', error)
      } finally {
        setLoading(false)
      }
    }

    fetchBackupData()
  }, [])

  const successRate = backupHistory.length > 0 
    ? ((backupHistory.filter((b) => b.status === "success").length / backupHistory.length) * 100).toFixed(1)
    : "0.0"

  // Função para criar backup
  const createBackup = async () => {
    try {
      setCreatingBackup(true)
      const response = await fetch('/api/admin/settings/backup', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'create_backup'
        })
      })

      const result = await response.json()

      if (result.success) {
        // Recarregar dados de backup
        const backupResponse = await fetch('/api/admin/settings/backup')
        const backupResult = await backupResponse.json()
        
        if (backupResult.success) {
          setBackupHistory(backupResult.data.history || [])
        }
        
        alert('Backup criado com sucesso!')
      } else {
        alert('Erro ao criar backup: ' + result.error)
      }
    } catch (error) {
      console.error('Erro ao criar backup:', error)
      alert('Erro ao criar backup')
    } finally {
      setCreatingBackup(false)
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
          <h1 className="text-3xl font-bold">{t("systemBackup")}</h1>
          <p className="text-muted-foreground">{t("manageSystemBackups")}</p>
        </div>
      </div>

      <div className="grid gap-6 mb-6 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("totalBackups")}</CardTitle>
            <Database className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{backupHistory.length}</div>
            <p className="text-xs text-muted-foreground">{t("last30Days")}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("successRate")}</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{successRate}%</div>
            <p className="text-xs text-muted-foreground">{t("last30Days")}</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("lastBackup")}</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">02:00</div>
            <p className="text-xs text-muted-foreground">15/01/2024</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">{t("nextBackup")}</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">02:00</div>
            <p className="text-xs text-muted-foreground">16/01/2024</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>{t("backupSettings")}</CardTitle>
            <CardDescription>{t("configureBackupSettings")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <Label>{t("autoBackup")}</Label>
                <div className="text-sm text-muted-foreground">{t("enableAutoBackup")}</div>
              </div>
              <Switch 
                checked={autoBackup} 
                onCheckedChange={setAutoBackup}
                disabled={loading}
              />
            </div>

            {autoBackup && (
              <div className="space-y-2">
                <Label>{t("frequency")}</Label>
                <Select value={frequency} onValueChange={setFrequency} disabled={loading}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">{t("daily")}</SelectItem>
                    <SelectItem value="weekly">{t("weekly")}</SelectItem>
                    <SelectItem value="monthly">{t("monthly")}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}

            <div className="pt-4">
              <Button 
                className="w-full" 
                disabled={creatingBackup || loading}
                onClick={createBackup}
              >
                <Play className={`h-4 w-4 mr-2 ${creatingBackup ? 'animate-spin' : ''}`} />
                {creatingBackup ? 'Criando Backup...' : t("createBackupNow")}
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("backupHistory")}</CardTitle>
            <CardDescription>{t("recentBackups")}</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Carregando histórico de backups...</p>
              </div>
            ) : backupHistory.length === 0 ? (
              <div className="text-center py-8">
                <p className="text-muted-foreground">Nenhum backup encontrado</p>
              </div>
            ) : (
              <div className="space-y-4">
                {backupHistory.map((backup) => (
                  <div key={backup.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex items-center gap-3">
                      {backup.status === "success" ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-500" />
                      )}
                      <div>
                        <div className="font-medium">
                          {backup.backup_date} {backup.backup_time}
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {backup.backup_type} • {backup.file_size || '-'} • {backup.duration}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={backup.status === "success" ? "default" : "destructive"}>
                        {backup.status === "success" ? t("success") : t("error")}
                      </Badge>
                      {backup.status === "success" && backup.file_path && (
                        <Button variant="ghost" size="sm">
                          <Download className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
