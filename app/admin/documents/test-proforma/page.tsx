"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Suspense } from "react"
import { Button } from "@/components/ui/button"
import { FileText, Download, Eye, Printer } from "lucide-react"

// Importação dinâmica para evitar erros de build
import dynamic from "next/dynamic"

const ProformaPreview = dynamic(() => import("../proforma-preview"), {
  loading: () => <div className="p-8 text-center">Carregando proforma...</div>,
  ssr: false,
})

const ProformaPreviewDetailed = dynamic(() => import("../proforma-preview-detailed"), {
  loading: () => <div className="p-8 text-center">Carregando proforma...</div>,
  ssr: false,
})

export default function TestProforma() {
  const dadosExemplo = {
    numero: "PI-2025-001",
    dataEmissao: "28/05/2025",
    dataValidade: "28/06/2025",
    exportador: {
      nome: "JIANJIAN TECHNOLOGY CO.,LIMITED",
      endereco:
        "ROOM 1318, 13/F, SOUTH TOWER, WORLD FINANCE CENTRE, HARBOUR CITY, 17 CANTON ROAD, TSIM SHA TSUI, KOWLOON, HONG KONG",
      telefone: "+852 2234 5678",
      email: "info@jianjian.com.hk",
      website: "www.jianjian.com.hk",
      logo: "/exporters-logos/exporter_logo_1750367947636.webp",
    },
    cliente: {
      nome: "INOVA-LOG IMPORTAÇÃO LTDA",
      endereco: "RUA DAS IMPORTAÇÕES, 456 - CENTRO EMPRESARIAL - SÃO PAULO/SP - CEP: 01234-567 - BRASIL",
      telefone: "+55 11 99999-9999",
      email: "import@inova-log.com",
      attn: "Sr. João Silva - Gerente de Compras",
    },
    configuracao: {
      moeda: "USD",
      incoterm: "FOB",
      porto: "Hong Kong",
      condicaoEntrega: "30-45 days after receipt of deposit",
      tipoPagamento: "30% T/T in advance, 70% T/T before shipment",
      observacoes: "All products must comply with Brazilian import standards.",
    },
    items: [
      {
        itemNo: "001",
        descricao: "SINOMACH WHEEL LOADER",
        modelo: "WL956",
        quantidade: 2,
        unidade: "UNITS",
        precoUnitario: 45000.0,
        qtyPerCtn: 1,
        totalCtns: 2,
        cbmUnitario: 25.5,
        observacoes: "Standard configuration",
        ncm: "8429.51.00",
        fabricante: {
          nome: "SINOMACH HEAVY INDUSTRY CO., LTD",
          endereco: "Building 1, Sinomach Industrial Park, Changsha, Hunan, China",
          telefone: "+86 731 8888 8888",
          email: "info@sinomach.com",
        },
      },
      {
        itemNo: "002",
        descricao: "EXCAVATOR HYDRAULIC",
        modelo: "EX200-5",
        quantidade: 1,
        unidade: "UNIT",
        precoUnitario: 85000.0,
        qtyPerCtn: 1,
        totalCtns: 1,
        cbmUnitario: 35.2,
        observacoes: "Extended warranty included",
        ncm: "8429.52.00",
        fabricante: {
          nome: "KOMATSU MANUFACTURING CO., LTD",
          endereco: "2-3-6 Akasaka, Minato-ku, Tokyo 107-8414, Japan",
          telefone: "+81 3 5561 2611",
          email: "info@komatsu.com",
        },
      },
    ],
    servicos: [
      {
        codigo: "FUMIGATION",
        descricao: "Container Fumigation Service",
        quantidade: 2,
        precoUnitario: 150.0,
        total: 300.0,
      },
      {
        codigo: "INSPECTION",
        descricao: "Quality Inspection Service",
        quantidade: 1,
        precoUnitario: 500.0,
        total: 500.0,
      },
    ],
    dadosBancarios: {
      beneficiario: "JIANJIAN TECHNOLOGY CO.,LIMITED",
      nomeBanco: "HSBC HONG KONG",
      enderecoBanco: "1ST QUEEN'S ROAD CENTRAL, CENTRAL, HONG KONG",
      numeroConta: "652-403247-838",
      swift: "HSBCHKHHHKH",
      iban: "HK50HSBC652403247838",
    },
    totais: {
      subtotal: 175000.0,
      totalServicos: 800.0,
      valorTotal: 175800.0,
      pesoTotal: 47.5,
      cbmTotal: 86.2,
    },
  }

  const handlePrint = () => {
    window.print()
  }

  const handleDownload = () => {
    // Implementar download da proforma
    console.log("Download proforma")
  }

  return (
    <div className="container mx-auto p-6">
      {/* Header com informações */}
      <Card className="mb-6">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-blue-600" />
                Teste da Proforma Invoice - Layout Profissional
              </CardTitle>
              <p className="text-muted-foreground mt-2">
                Visualização do novo layout profissional da Proforma Invoice com design moderno e informações completas.
              </p>
            </div>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={handlePrint}>
                <Printer className="h-4 w-4 mr-2" />
                Imprimir
              </Button>
              <Button variant="outline" size="sm" onClick={handleDownload}>
                <Download className="h-4 w-4 mr-2" />
                Download
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
            <div>
              <p className="font-medium text-gray-600">Número PI</p>
              <p className="font-bold">{dadosExemplo.numero}</p>
            </div>
            <div>
              <p className="font-medium text-gray-600">Valor Total</p>
              <p className="font-bold text-green-600">
                {dadosExemplo.configuracao.moeda} {dadosExemplo.totais.valorTotal.toLocaleString()}
              </p>
            </div>
            <div>
              <p className="font-medium text-gray-600">Itens</p>
              <p className="font-bold">
                {dadosExemplo.items.length} produtos + {dadosExemplo.servicos.length} serviços
              </p>
            </div>
            <div>
              <p className="font-medium text-gray-600">Volume</p>
              <p className="font-bold">{dadosExemplo.totais.cbmTotal.toFixed(2)} CBM</p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Proforma */}
      <div className="bg-white border rounded-lg shadow-lg print:shadow-none print:border-0">
        <Suspense fallback={<div className="p-8 text-center">Carregando proforma...</div>}>
          <ProformaPreview proformaData={dadosExemplo} />
        </Suspense>
      </div>

      {/* Exemplo de Preview Limpo */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Eye className="h-5 w-5 text-blue-600" />
            Exemplo de Preview Limpo
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground mb-4">
            Este é um exemplo de como o preview limpo pode ser usado para mostrar apenas o documento final, sem controles de edição.
          </p>
          <div className="border rounded-lg">
            <Suspense fallback={<div className="p-8 text-center">Carregando...</div>}>
              <ProformaPreviewDetailed
                proformaData={dadosExemplo}
                cleanPreview={true}
                showEditButtons={false}
              />
            </Suspense>
          </div>
        </CardContent>
      </Card>

      {/* Footer com informações técnicas */}
      <Card className="mt-6 print:hidden">
        <CardContent className="p-4">
          <div className="text-sm space-y-2">
            <p className="font-semibold text-gray-800">📋 Características do Layout:</p>
            <ul className="text-gray-600 space-y-1 ml-4">
              <li>• <strong>Header profissional</strong> com logo da empresa e informações do documento</li>
              <li>• <strong>Seções bem definidas</strong> para exportador, importador e termos comerciais</li>
              <li>• <strong>Tabela de produtos</strong> com informações completas incluindo fabricantes</li>
              <li>• <strong>Serviços extras</strong> com cálculos automáticos</li>
              <li>• <strong>Dados bancários</strong> organizados e completos</li>
              <li>• <strong>Layout responsivo</strong> para impressão e visualização digital</li>
            </ul>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
