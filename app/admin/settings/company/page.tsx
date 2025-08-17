"use client"

import { useState, useEffect } from "react"
import { useTranslation } from "@/lib/TranslationProvider"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Save, Building, Settings, ArrowLeft } from "lucide-react"
import Link from "next/link"

export default function CompanySettingsPage() {
  const { t } = useTranslation()
  const [formData, setFormData] = useState({
    companyName: "Inova-Log",
    cnpj: "",
    phone: "",
    email: "",
    website: "",
    address: "",
    city: "",
    state: "",
    country: "Brasil",
    systemName: "Inova-Log",
    systemDescription: "Sistema de vendas e contabilidade internacional",
  })

  // Carregar configurações da empresa
  useEffect(() => {
    const loadCompanySettings = async () => {
      try {
        const response = await fetch('/api/admin/settings/company');
        const result = await response.json();

        if (result.success && result.data) {
          console.log('📋 Dados carregados:', result.data);
          console.log('🔍 Debug info:', result.debug);
          
          setFormData({
            companyName: result.data.company_name || result.data.name || "Inova-Log",
            cnpj: result.data.company_cnpj || result.data.cnpj || "",
            phone: result.data.company_phone || result.data.phone || "",
            email: result.data.company_email || result.data.email || "",
            website: result.data.company_website || result.data.website || "",
            address: result.data.company_address || result.data.address || "",
            city: result.data.company_city || result.data.city || "",
            state: result.data.company_state || result.data.state || "",
            country: result.data.company_country || result.data.country || "Brasil",
            systemName: result.data.system_name || result.data.systemName || "Inova-Log",
            systemDescription: result.data.system_description || result.data.systemDescription || "Sistema de vendas e contabilidade internacional",
          });
          
          // Mostrar alerta se CNPJ não foi encontrado
          if (result.debug && !result.debug.cnpjFound) {
            console.warn('⚠️ CNPJ não encontrado no banco de dados');
          }
        }
      } catch (error) {
        console.error('Erro ao carregar configurações:', error);
      }
    };

    loadCompanySettings();
  }, []);

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleSave = async () => {
    try {
      const response = await fetch('/api/admin/settings/company', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const result = await response.json();

      if (result.success) {
        alert(t("settingsSaved"));
      } else {
        alert(`Erro: ${result.error}`);
      }
    } catch (error) {
      console.error('Erro ao salvar configurações:', error);
      alert('Erro ao salvar configurações');
    }
  }

  return (
    <div className="container mx-auto py-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/admin/settings">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Voltar
            </Button>
          </Link>
          <div>
            <h1 className="text-3xl font-bold">{t("companyInformation")}</h1>
            <p className="text-muted-foreground">{t("manageCompanyDetails")}</p>
          </div>
        </div>
        <Button onClick={handleSave}>
          <Save className="mr-2 h-4 w-4" />
          {t("saveChanges")}
        </Button>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Configurações do Sistema */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              {t("systemSettings")}
            </CardTitle>
            <CardDescription>{t("configureSystemNameDescription")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="systemName">{t("systemName")}</Label>
              <Input
                id="systemName"
                value={formData.systemName}
                onChange={(e) => handleInputChange("systemName", e.target.value)}
                placeholder={t("systemName")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="systemDescription">{t("systemDescription")}</Label>
              <Textarea
                id="systemDescription"
                value={formData.systemDescription}
                onChange={(e) => handleInputChange("systemDescription", e.target.value)}
                placeholder={t("systemDescription")}
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Informações da Empresa */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Building className="h-5 w-5" />
              {t("companyInformation")}
            </CardTitle>
            <CardDescription>{t("mainCompanyData")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="companyName">{t("companyName")}</Label>
              <Input
                id="companyName"
                value={formData.companyName}
                onChange={(e) => handleInputChange("companyName", e.target.value)}
                placeholder={t("companyName")}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="cnpj">{t("cnpj")}</Label>
              <Input
                id="cnpj"
                value={formData.cnpj}
                onChange={(e) => handleInputChange("cnpj", e.target.value)}
                placeholder="00.000.000/0000-00"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="phone">{t("phone")}</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => handleInputChange("phone", e.target.value)}
                  placeholder="(00) 00000-0000"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="email">{t("email")}</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => handleInputChange("email", e.target.value)}
                  placeholder="contato@empresa.com"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="website">Website</Label>
              <Input
                id="website"
                value={formData.website}
                onChange={(e) => handleInputChange("website", e.target.value)}
                placeholder="https://www.empresa.com"
              />
            </div>
          </CardContent>
        </Card>

        {/* Endereço */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t("address")}</CardTitle>
            <CardDescription>{t("completeCompanyAddress")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="md:col-span-2 space-y-2">
                <Label htmlFor="address">{t("streetAddress")}</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => handleInputChange("address", e.target.value)}
                  placeholder={t("streetAddress")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="city">{t("city")}</Label>
                <Input
                  id="city"
                  value={formData.city}
                  onChange={(e) => handleInputChange("city", e.target.value)}
                  placeholder={t("city")}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="state">{t("state")}</Label>
                <Input
                  id="state"
                  value={formData.state}
                  onChange={(e) => handleInputChange("state", e.target.value)}
                  placeholder={t("state")}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="country">{t("country")}</Label>
                <Input
                  id="country"
                  value={formData.country}
                  onChange={(e) => handleInputChange("country", e.target.value)}
                  placeholder={t("country")}
                />
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
