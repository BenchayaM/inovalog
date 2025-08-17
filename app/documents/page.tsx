"use client"

import { useState } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { FileText, Package, Ship, FolderOpen, Download, Upload, Edit, Trash2, CheckCircle, Square } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"

export default function DocumentsPage() {
  const { t } = useTranslation()
  const [documents, setDocuments] = useState({
    "PED-2025-0001": {
      client: "Empresa ABC Ltda",
      date: "17/05/2025",
      documents: {
        proforma: {
          exists: true,
          number: "PI-2025-001",
          date: "18/05/2025",
        },
        commercial: {
          exists: true,
          number: "CI-2025-001",
          date: "20/05/2025",
        },
        packing: {
          exists: true,
          number: "PL-2025-001",
          date: "21/05/2025",
        },
        bill_of_lading: {
          exists: true,
          number: "BL-2025-001",
          date: "22/05/2025",
        },
        others: {
          exists: true,
          documents: [
            { name: "Certificate_Origin.pdf", type: "certificate", date: "23/05/2025" },
            { name: "Insurance_Certificate.pdf", type: "insurance", date: "23/05/2025" },
          ],
        },
      },
    },
    "PED-2025-0002": {
      client: "Tech Solutions Inc",
      date: "15/05/2025",
      documents: {
        proforma: {
          exists: true,
          number: "PI-2025-002",
          date: "16/05/2025",
        },
        commercial: {
          exists: false,
        },
        packing: {
          exists: false,
        },
        bill_of_lading: {
          exists: false,
        },
        others: {
          exists: false,
          documents: [],
        },
      },
    },
  })

  return (
    <div className="container mx-auto p-6">
      <h1 className="text-3xl font-bold mb-6">{t("documents")}</h1>

      {/* Legenda */}
      <div className="flex gap-6 text-sm text-gray-600 mb-6">
        <div className="flex items-center gap-2">
          <Square className="h-4 w-4 fill-gray-800 text-gray-800" />
          <span>{t("whenIconDarkClickToGenerate")}</span>
        </div>
        <div className="flex items-center gap-2">
          <Square className="h-4 w-4 fill-blue-600 text-blue-600" />
          <span>{t("whenIconBlueClickToView")}</span>
        </div>
      </div>

      {/* Lista de Pedidos e Documentos */}
      <div className="space-y-8">
        {Object.entries(documents).map(([orderNumber, orderData]) => (
          <div key={orderNumber} className="border-b border-gray-200 pb-8">
            {/* Informações do Pedido */}
            <div className="mb-4">
              <div className="flex items-center gap-4 text-lg">
                <span className="font-bold">{orderNumber}</span>
                <span className="font-medium">{orderData.client}</span>
                <span className="text-gray-600">{orderData.date}</span>
              </div>
            </div>

            {/* Cards de Documentos */}
            <div className="flex gap-4 overflow-x-auto pb-2">
              {renderDocumentCard("proforma", orderData.documents.proforma, orderNumber)}
              {renderDocumentCard("commercial", orderData.documents.commercial, orderNumber)}
              {renderDocumentCard("packing", orderData.documents.packing, orderNumber)}
              {renderDocumentCard("bill_of_lading", orderData.documents.bill_of_lading, orderNumber)}
              {renderDocumentCard("others", orderData.documents.others, orderNumber)}
            </div>
          </div>
        ))}
      </div>
    </div>
  )

  // Corrigir a tipagem da função renderDocumentCard
  function renderDocumentCard(docType: string, docData: any, orderId: string) {
    const docConfig: Record<string, any> = {
      proforma: {
        title: t('proformaInvoice'),
        icon: FileText,
        color: docData.exists ? "bg-blue-600 text-white" : "bg-gray-600 text-white",
      },
      commercial: {
        title: t('commercialInvoice'),
        icon: FileText,
        color: docData.exists ? "bg-blue-600 text-white" : "bg-gray-600 text-white",
      },
      packing: {
        title: t('packingList'),
        icon: Package,
        color: docData.exists ? "bg-blue-600 text-white" : "bg-gray-600 text-white",
      },
      bill_of_lading: {
        title: t('billOfLading'),
        icon: Ship,
        color: docData.exists ? "bg-blue-600 text-white" : "bg-gray-600 text-white",
      },
      others: {
        title: t('outrosDocs'),
        icon: FolderOpen,
        color: docData.exists ? "bg-blue-600 text-white" : "bg-gray-600 text-white",
      },
    }

    const config = docConfig[docType]
    const Icon = config.icon

    return (
      <div key={docType} className="w-[220px] flex-shrink-0">
        {/* Card do Documento */}
        <Card className={`${config.color} border-0 mb-3 h-[80px]`}>
          <CardContent className="p-3 text-center flex flex-col justify-center h-full">
            <Icon className="h-5 w-5 mx-auto mb-1" />
            <h3 className="font-medium text-xs leading-tight">{config.title}</h3>
            {docData.exists && docData.number && <p className="text-[10px] opacity-90 mt-1">{docData.number}</p>}
          </CardContent>
        </Card>

        {/* Ações */}
        <div className="space-y-1">
          {docData.exists ? (
            <>
              <div className="flex gap-1">
                <Button variant="outline" size="sm" className="text-[10px] px-2 py-1 h-6 flex-1">
                  <Edit className="h-2.5 w-2.5 mr-1" />
                  {t("edit")}
                </Button>
                <Button variant="outline" size="sm" className="text-[10px] px-2 py-1 h-6 flex-1">
                  <Download className="h-2.5 w-2.5 mr-1" />
                  {t("download")}
                </Button>
              </div>
              <div className="flex gap-1">
                <Button variant="outline" size="sm" className="text-[10px] px-2 py-1 h-6 flex-1">
                  <Upload className="h-2.5 w-2.5 mr-1" />
                  {t("upload")}
                </Button>
                <Button variant="outline" size="sm" className="text-[10px] px-2 py-1 h-6 flex-1 text-red-600">
                  <Trash2 className="h-2.5 w-2.5 mr-1" />
                  {t("delete")}
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="flex gap-1">
                <Button size="sm" className="text-[10px] px-2 py-1 h-6 flex-1 bg-blue-600 hover:bg-blue-700">
                  <CheckCircle className="h-2.5 w-2.5 mr-1" />
                  {t("generate")}
                </Button>
                <Button variant="outline" size="sm" className="text-[10px] px-2 py-1 h-6 flex-1">
                  <Upload className="h-2.5 w-2.5 mr-1" />
                  {t("upload")}
                </Button>
              </div>
            </>
          )}
        </div>
      </div>
    )
  }
}
