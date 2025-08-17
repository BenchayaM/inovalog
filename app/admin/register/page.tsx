"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  Building,
  CreditCard,
  Truck,
  Package,
  Clock,
  FileText,
  Anchor,
  DollarSign,
  Settings,
  Factory,
  Users,
  FolderTree,
} from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"
import Link from "next/link"

const CADASTRO_ITEMS = [
  { id: "exporters", icon: Building, rota: "/admin/register/exporters", cor: "bg-blue-500", corTexto: "text-blue-900" },
  { id: "suppliers", icon: Factory, rota: "/admin/register/suppliers", cor: "bg-indigo-500", corTexto: "text-indigo-900" },
  { id: "categories", icon: FolderTree, rota: "/admin/register/categories", cor: "bg-purple-500", corTexto: "text-purple-900" },
  { id: "customers", icon: Users, rota: "/admin/register/customers", cor: "bg-teal-500", corTexto: "text-teal-900" },
  { id: "payment_types", icon: CreditCard, rota: "/admin/register/payment-types", cor: "bg-green-500", corTexto: "text-green-900" },
  { id: "incoterms", icon: Truck, rota: "/admin/register/incoterms", cor: "bg-orange-500", corTexto: "text-orange-900" },
  { id: "ports", icon: Anchor, rota: "/admin/register/ports", cor: "bg-cyan-500", corTexto: "text-cyan-900" },
  { id: "packaging_types", icon: Package, rota: "/admin/register/packaging", cor: "bg-purple-500", corTexto: "text-purple-900" },
  { id: "delivery_conditions", icon: Clock, rota: "/admin/register/delivery-conditions", cor: "bg-yellow-500", corTexto: "text-yellow-900" },
  { id: "currencies", icon: DollarSign, rota: "/admin/register/currencies", cor: "bg-emerald-500", corTexto: "text-emerald-900" },
  { id: "terms_conditions", icon: FileText, rota: "/admin/register/terms-conditions", cor: "bg-red-500", corTexto: "text-red-900" },
]

export default function AdminRegisterPage() {
  const { t } = useTranslation()
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function fetchCounts() {
      setLoading(true)
      const newErrors: Record<string, string> = {}
      try {
        // Buscar todos os dados em paralelo
        const fetches = [
          fetch("/api/exporters"),
          fetch("/api/suppliers"),
          fetch("/api/product-categories"),
          fetch("/api/customers"),
          fetch("/api/payment-types"),
          fetch("/api/incoterms"),
          fetch("/api/shipping-ports"),
          fetch("/api/packaging-types"),
          fetch("/api/delivery-conditions"),
          fetch("/api/currencies"),
          fetch("/api/terms-conditions"),
        ];
        const responses = await Promise.all(fetches);
        const jsons = await Promise.all(responses.map(res => res.json()));
        const [
          exportersData,
          suppliersData,
          categoriesData,
          customersData,
          paymentTypesData,
          incotermsData,
          portsData,
          packagingData,
          deliveryConditionsData,
          currenciesData,
          termsData,
        ] = jsons;
        // Exporters
        if (exportersData.success) {
          setCounts((prev) => ({ ...prev, exporters: exportersData.data.length }))
        } else {
          newErrors.exporters = exportersData.error || "Erro desconhecido"
        }
        // Suppliers
        if (suppliersData.success) {
          setCounts((prev) => ({ ...prev, suppliers: suppliersData.data.length }))
        } else {
          newErrors.suppliers = suppliersData.error || "Erro desconhecido"
        }
        // Categories
        if (categoriesData.success) {
          setCounts((prev) => ({ ...prev, categories: categoriesData.count }))
        } else {
          newErrors.categories = categoriesData.error || categoriesData.details || "Erro desconhecido"
        }
        // Customers
        if (customersData.success) {
          setCounts((prev) => ({ ...prev, customers: customersData.data.length }))
        } else {
          newErrors.customers = customersData.error || "Erro desconhecido"
        }
        // Payment Types
        if (paymentTypesData.success) {
          setCounts((prev) => ({ ...prev, payment_types: paymentTypesData.data.length }))
        } else {
          newErrors.payment_types = paymentTypesData.error || "Erro desconhecido"
        }
        // Incoterms
        if (incotermsData.success) {
          setCounts((prev) => ({ ...prev, incoterms: incotermsData.data.length }))
        } else {
          newErrors.incoterms = incotermsData.error || "Erro desconhecido"
        }
        // Ports
        if (portsData.success) {
          setCounts((prev) => ({ ...prev, ports: portsData.data.length }))
        } else {
          newErrors.ports = portsData.error || "Erro desconhecido"
        }
        // Packaging Types
        if (packagingData.success) {
          setCounts((prev) => ({ ...prev, packaging_types: packagingData.data.length }))
        } else {
          newErrors.packaging_types = packagingData.error || "Erro desconhecido"
        }
        // Delivery Conditions
        if (deliveryConditionsData.success) {
          setCounts((prev) => ({ ...prev, delivery_conditions: deliveryConditionsData.data.length }))
        } else {
          newErrors.delivery_conditions = deliveryConditionsData.error || "Erro desconhecido"
        }
        // Currencies
        if (currenciesData.success) {
          setCounts((prev) => ({ ...prev, currencies: currenciesData.data.length }))
        } else {
          newErrors.currencies = currenciesData.error || "Erro desconhecido"
        }
        // Terms & Conditions
        if (termsData.success) {
          setCounts((prev) => ({ ...prev, terms_conditions: termsData.data.length }))
        } else {
          newErrors.terms_conditions = termsData.error || "Erro desconhecido"
        }
      } catch (error) {
        console.error("Erro geral ao buscar contadores:", error)
        newErrors.general = error instanceof Error ? error.message : "Erro desconhecido"
      } finally {
        setErrors(newErrors)
        setLoading(false)
      }
    }
    fetchCounts()
  }, [])

  const cadastros = CADASTRO_ITEMS.map((item) => {
    const key = item.id.replace(/_(\w)/g, (_, letter) => letter.toUpperCase())
    
    // Mapeamento de títulos usando traduções
    const titulos = {
      'exporters': t('exporters'),
      'suppliers': t('suppliers'),
      'categories': t('categories'),
      'customers': t('customers'),
      'payment_types': t('paymentTypes'),
      'incoterms': t('incoterms'),
      'ports': t('ports'),
      'packaging_types': t('packagingTypes'),
      'delivery_conditions': t('deliveryConditions'),
      'currencies': t('currencies'),
      'terms_conditions': t('termsConditions')
    }
    
    // Mapeamento de descrições usando traduções
    const descricoes = {
      'exporters': t('manageExporters'),
      'suppliers': t('manageSuppliers'),
      'categories': t('manageCategories'),
      'customers': t('manageCustomers'),
      'payment_types': t('managePaymentTypes'),
      'incoterms': t('manageIncoterms'),
      'ports': t('managePorts'),
      'packaging_types': t('managePackagingTypes'),
      'delivery_conditions': t('manageDeliveryConditions'),
      'currencies': t('manageCurrencies'),
      'terms_conditions': t('manageTermsConditions')
    }
    
    return {
      ...item,
      titulo: titulos[item.id] || item.id,
      descricao: descricoes[item.id] || `${t('manage')} ${item.id}`,
      total: counts[item.id] || 0,
      error: errors[item.id],
    }
  })

  return (
    <div className="container mx-auto py-6 px-4">
      {/* Cabeçalho */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">{t("registerAdmin")}</h1>
        </div>
      </div>

      {/* Mostrar erros gerais */}
      {errors.general && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg">
          <p className="text-red-800 font-medium">Erro Geral:</p>
          <p className="text-red-600">{errors.general}</p>
        </div>
      )}

      {/* Resumo da Configuração */}
      <Card className="mb-8">
        <CardHeader>
          <CardTitle>{t("configurationSummary")}</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-5 gap-4">
            {cadastros.slice(0, 5).map((item) => (
              <div key={item.id} className={`${item.cor.replace("bg-", "bg-")} bg-opacity-10 rounded-lg p-4 text-center`}>
                <p className={`text-2xl font-bold ${item.corTexto}`}>
                  {loading ? "..." : item.error ? "Erro" : item.total}
                </p>
                <p className="text-sm text-gray-600">{item.titulo}</p>
                {item.error && (
                  <p className="text-xs text-red-600 mt-1">{item.error}</p>
                )}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Cards de Cadastros */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {cadastros.map((cadastro) => {
          const Icon = cadastro.icon
          return (
            <Card key={cadastro.id} className="hover:shadow-lg transition-shadow flex flex-col">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className={`p-3 rounded-lg ${cadastro.cor} text-white`}>
                    <Icon className="h-6 w-6" />
                  </div>
                  <Badge variant="outline" className="text-xs">
                    {loading ? "..." : cadastro.error ? t("error") : `${cadastro.total} ${cadastro.total === 1 ? t('item') : t('items')}`}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="flex-grow flex flex-col justify-between">
                <div>
                  <CardTitle className="text-lg mb-2">
                    {cadastro.id === 'categories' ? t('productRegistration') : cadastro.titulo}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground mb-4">{cadastro.descricao}</p>
                  {cadastro.error && (
                    <p className="text-xs text-red-600 mb-2">{cadastro.error}</p>
                  )}
                </div>
                <div className="mt-auto flex justify-end items-center">
                  <Link href={cadastro.rota} passHref>
                    <Button variant="outline">{t("manage")}</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

    </div>
  )
}
