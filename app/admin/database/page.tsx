"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Database, CheckCircle, XCircle, RefreshCw, Settings } from "lucide-react"

interface ConnectionStatus {
  success: boolean
  message: string
  database?: string
  host?: string
  port?: string
  tablesFound?: number
  tables?: string[]
  missingTables?: string[]
  timestamp?: string
  error?: string
  details?: string
}

export default function DatabasePage() {
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [setupLoading, setSetupLoading] = useState(false)

  const testConnection = async () => {
    setIsLoading(true)
    try {
      const response = await fetch("/api/test-connection")
      const data = await response.json()
      setConnectionStatus(data)
    } catch (error) {
      setConnectionStatus({
        success: false,
        message: "Erro ao conectar com a API",
        error: error instanceof Error ? error.message : "Erro desconhecido",
      })
    } finally {
      setIsLoading(false)
    }
  }

  const setupDatabase = async () => {
    setSetupLoading(true)
    try {
      const response = await fetch("/api/setup-database", {
        method: "POST",
      })
      const data = await response.json()

      if (data.success) {
        // Atualizar status da conexão após setup
        await testConnection()
      } else {
        setConnectionStatus(data)
      }
    } catch (error) {
      setConnectionStatus({
        success: false,
        message: "Erro ao configurar banco de dados",
        error: error instanceof Error ? error.message : "Erro desconhecido",
      })
    } finally {
      setSetupLoading(false)
    }
  }

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center gap-3">
        <Database className="h-8 w-8 text-blue-600" />
        <div>
          <h1 className="text-3xl font-bold">Gerenciamento do Banco de Dados</h1>
          <p className="text-muted-foreground">Teste e configure a conexão com o MySQL da Braslink</p>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        {/* Card de Teste de Conexão */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <RefreshCw className="h-5 w-5" />
              Teste de Conexão
            </CardTitle>
            <CardDescription>Verificar conectividade com o banco MySQL</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button onClick={testConnection} disabled={isLoading} className="w-full">
              {isLoading ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Testando...
                </>
              ) : (
                <>
                  <Database className="mr-2 h-4 w-4" />
                  Testar Conexão
                </>
              )}
            </Button>

            {connectionStatus && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  {connectionStatus.success ? (
                    <CheckCircle className="h-5 w-5 text-green-600" />
                  ) : (
                    <XCircle className="h-5 w-5 text-red-600" />
                  )}
                  <span className={connectionStatus.success ? "text-green-600" : "text-red-600"}>
                    {connectionStatus.message}
                  </span>
                </div>

                {connectionStatus.success && (
                  <div className="space-y-2 text-sm">
                    <div>
                      <strong>Database:</strong> {connectionStatus.database}
                    </div>
                    <div>
                      <strong>Host:</strong> {connectionStatus.host}:{connectionStatus.port}
                    </div>
                    <div>
                      <strong>Tabelas encontradas:</strong> {connectionStatus.tablesFound}
                    </div>
                    {connectionStatus.timestamp && (
                      <div>
                        <strong>Último teste:</strong> {new Date(connectionStatus.timestamp).toLocaleString()}
                      </div>
                    )}
                  </div>
                )}

                {connectionStatus.error && (
                  <div className="text-sm text-red-600 bg-red-50 p-3 rounded">
                    <strong>Erro:</strong> {connectionStatus.details || connectionStatus.error}
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Card de Setup do Banco */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Setup do Banco
            </CardTitle>
            <CardDescription>Criar tabelas e dados iniciais</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button onClick={setupDatabase} disabled={setupLoading} variant="outline" className="w-full">
              {setupLoading ? (
                <>
                  <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
                  Configurando...
                </>
              ) : (
                <>
                  <Settings className="mr-2 h-4 w-4" />
                  Configurar Banco
                </>
              )}
            </Button>

            <div className="text-sm text-muted-foreground">
              <p>Este processo irá:</p>
              <ul className="list-disc list-inside mt-2 space-y-1">
                <li>Criar todas as tabelas necessárias</li>
                <li>Inserir dados iniciais</li>
                <li>Configurar índices e relacionamentos</li>
                <li>Adicionar produtos de exemplo</li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detalhes das Tabelas */}
      {connectionStatus?.success && connectionStatus.tables && (
        <Card>
          <CardHeader>
            <CardTitle>Tabelas do Banco de Dados</CardTitle>
            <CardDescription>{connectionStatus.tablesFound} tabelas encontradas</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-wrap gap-2">
              {connectionStatus.tables.map((table) => (
                <Badge key={table} variant="secondary">
                  {table}
                </Badge>
              ))}
            </div>

            {connectionStatus.missingTables && connectionStatus.missingTables.length > 0 && (
              <div className="mt-4">
                <Separator className="mb-3" />
                <h4 className="font-medium text-red-600 mb-2">Tabelas em falta:</h4>
                <div className="flex flex-wrap gap-2">
                  {connectionStatus.missingTables.map((table) => (
                    <Badge key={table} variant="destructive">
                      {table}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  )
}
