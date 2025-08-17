"use client"

import { useState } from "react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Loader2, AlertTriangle, CheckCircle2, RefreshCw, Database, Trash2 } from "lucide-react"
import Link from "next/link"

export default function ResetProductDatabasePage() {
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState<{ success: boolean; message: string } | null>(null)
  const [showConfirmDialog, setShowConfirmDialog] = useState(false)

  const resetDatabase = async () => {
    try {
      setLoading(true)
      setResult(null)

      const response = await fetch("/api/reset-product-database", {
        method: "POST",
      })

      const data = await response.json()

      setResult({
        success: data.success,
        message: data.success
          ? "Banco de dados de produtos resetado com sucesso!"
          : `Erro: ${data.error || "Falha desconhecida"}`,
      })
    } catch (err) {
      setResult({
        success: false,
        message: "Erro ao conectar com a API",
      })
    } finally {
      setLoading(false)
      setShowConfirmDialog(false)
    }
  }

  return (
    <div className="container mx-auto py-6 px-4">
      <Card className="max-w-2xl mx-auto">
        <CardHeader>
          <CardTitle className="text-2xl flex items-center gap-2 text-red-600">
            <Database className="h-6 w-6" />
            Reset do Banco de Dados de Produtos
          </CardTitle>
          <CardDescription>
            Esta operação irá limpar completamente todas as tabelas relacionadas a produtos
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Atenção!</AlertTitle>
            <AlertDescription>
              Esta ação irá apagar permanentemente todos os produtos, categorias, grupos e subgrupos do banco de dados.
              Esta operação não pode ser desfeita.
            </AlertDescription>
          </Alert>

          <div className="border rounded-md p-4 bg-muted/50">
            <h3 className="font-medium mb-2">Tabelas que serão limpas:</h3>
            <ul className="list-disc pl-5 space-y-1 text-sm">
              <li>categorias</li>
              <li>grupos</li>
              <li>subgrupos</li>
              <li>produtos</li>
              <li>product_images</li>
              <li>order_items (relacionados a produtos)</li>
              <li>quote_items (relacionados a produtos)</li>
            </ul>
          </div>

          {result && (
            <Alert variant={result.success ? "default" : "destructive"}>
              {result.success ? <CheckCircle2 className="h-4 w-4" /> : <AlertTriangle className="h-4 w-4" />}
              <AlertTitle>{result.success ? "Sucesso" : "Erro"}</AlertTitle>
              <AlertDescription>{result.message}</AlertDescription>
            </Alert>
          )}
        </CardContent>

        <CardFooter className="flex justify-between">
          <Button variant="outline" asChild>
            <Link href="/admin/test-database-status">
              <RefreshCw className="h-4 w-4 mr-2" />
              Verificar Status
            </Link>
          </Button>

          <Button variant="destructive" onClick={() => setShowConfirmDialog(true)} disabled={loading}>
            {loading ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Trash2 className="h-4 w-4 mr-2" />}
            Resetar Banco de Dados
          </Button>
        </CardFooter>
      </Card>

      <AlertDialog open={showConfirmDialog} onOpenChange={setShowConfirmDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Você tem certeza?</AlertDialogTitle>
            <AlertDialogDescription>
              Esta ação irá apagar permanentemente todos os produtos, categorias, grupos e subgrupos. Esta operação não
              pode ser desfeita.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={resetDatabase} className="bg-red-600 hover:bg-red-700">
              Sim, resetar banco de dados
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  )
}
