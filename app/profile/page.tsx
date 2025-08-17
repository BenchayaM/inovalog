"use client"

import { Badge } from "@/components/ui/badge"
import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { User, Mail, Phone, Building, Globe, Lock, Bell, CreditCard, Upload, Save, Trash2 } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"

export default function ProfilePage() {
  const [activeTab, setActiveTab] = useState("personal")
  const [loading, setLoading] = useState(false)
  const [uploadingPhoto, setUploadingPhoto] = useState(false)
  const [userType, setUserType] = useState<string>("")
  const [userData, setUserData] = useState<any>(null)
  const { t } = useTranslation()

  // Detectar tipo de usuário logado
  useEffect(() => {
    const checkUserType = async () => {
      try {
        const response = await fetch("/api/check-current-auth", { credentials: "include" })
        const data = await response.json()
        
        if (data.success && data.authenticated) {
          setUserType(data.user.type)
          
          // Dados baseados no tipo de usuário
          if (data.user.type === "admin") {
            setUserData({
              name: "Administrador",
              email: "admin@inova-log.com",
              phone: "(11) 99999-9999",
              company: "Inova-Log",
              position: "Administrador do Sistema",
              language: "pt-BR",
              avatar: "/placeholder-user.jpg",
              notifications: {
                email: true,
                system: true,
                quotes: true,
                orders: true,
                documents: true,
              },
              address: {
                street: "Rua da Administração, 100",
                complement: "Sala 1",
                city: "São Paulo",
                state: "SP",
                zipCode: "00000-000",
                country: "Brasil",
              },
            })
          } else {
            // Buscar dados reais do cliente
            try {
              const customerResponse = await fetch("/api/customer/profile", { credentials: "include" })
              const customerData = await customerResponse.json()
              
              if (customerData.success && customerData.authenticated) {
                setUserData({
                  name: customerData.customer.name,
                  email: customerData.customer.email,
                  phone: customerData.customer.phone || "(11) 98765-4321",
                  company: customerData.customer.contactName ? `${customerData.customer.name}` : "Empresa",
                  position: customerData.customer.contactPosition || "Cliente",
                  language: "pt-BR",
                  avatar: customerData.customer.photoUrl || "/placeholder-user.jpg",
                  notifications: {
                    email: true,
                    system: true,
                    quotes: true,
                    orders: true,
                    documents: true,
                  },
                  address: {
                    street: customerData.customer.address || "Endereço não informado",
                    complement: "",
                    city: customerData.customer.city || "Cidade não informada",
                    state: customerData.customer.state || "Estado não informado",
                    zipCode: customerData.customer.zipCode || "CEP não informado",
                    country: customerData.customer.country || "Brasil",
                  },
                })
              } else {
                // Fallback para dados básicos
                setUserData({
                  name: data.user.name || "Cliente",
                  email: data.user.email,
                  phone: "(11) 98765-4321",
                  company: "Empresa",
                  position: "Cliente",
                  language: "pt-BR",
                  avatar: "/placeholder-user.jpg",
                  notifications: {
                    email: true,
                    system: true,
                    quotes: true,
                    orders: true,
                    documents: true,
                  },
                  address: {
                    street: "Endereço não informado",
                    complement: "",
                    city: "Cidade não informada",
                    state: "Estado não informado",
                    zipCode: "CEP não informado",
                    country: "Brasil",
                  },
                })
              }
            } catch (customerError) {
              console.error("Erro ao buscar dados do cliente:", customerError)
              // Fallback para dados básicos
              setUserData({
                name: data.user.name || "Cliente",
                email: data.user.email,
                phone: "(11) 98765-4321",
                company: "Empresa",
                position: "Cliente",
                language: "pt-BR",
                avatar: "/placeholder-user.jpg",
                notifications: {
                  email: true,
                  system: true,
                  quotes: true,
                  orders: true,
                  documents: true,
                },
                address: {
                  street: "Endereço não informado",
                  complement: "",
                  city: "Cidade não informada",
                  state: "Estado não informado",
                  zipCode: "CEP não informado",
                  country: "Brasil",
                },
              })
            }
          }
        }
      } catch (error) {
        console.error("Erro ao verificar tipo de usuário:", error)
      }
    }

    checkUserType()
  }, [])

  // Dados simulados do usuário (fallback)
  const user = userData || {
    name: "Usuário",
    email: "usuario@exemplo.com",
    phone: "(11) 00000-0000",
    company: "Empresa",
    position: "Cargo",
    language: "pt-BR",
    avatar: "/placeholder-user.jpg",
    notifications: {
      email: true,
      system: true,
      quotes: true,
      orders: true,
      documents: true,
    },
    address: {
      street: "Rua Exemplo, 123",
      complement: "Sala 1",
      city: "São Paulo",
      state: "SP",
      zipCode: "00000-000",
      country: "Brasil",
    },
  }

  // Função para salvar alterações (desabilitada para clientes)
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    // Clientes não podem alterar informações - apenas visualização
    alert("As informações de cadastro não podem ser alteradas. Entre em contato com o administrador para solicitar alterações.")
  }

  // Função para fazer upload da foto
  const handlePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      setUploadingPhoto(true)
      const formData = new FormData()
      formData.append("file", file)

      const response = await fetch("/api/customer/upload-photo", {
        method: "POST",
        body: formData,
        credentials: "include"
      })

      const result = await response.json()

      if (result.success) {
        // Atualizar os dados do usuário com a nova foto
        setUserData(prev => ({
          ...prev,
          avatar: result.photoUrl
        }))
        alert(t("photoUpdatedSuccessfully"))
        
        // Recarregar os dados do usuário para sincronizar com o layout
        window.location.reload()
      } else {
        alert(`Erro ao atualizar foto: ${result.error}`)
      }
    } catch (error) {
      console.error("Erro ao fazer upload:", error)
      alert(t("errorUpdatingPhoto"))
    } finally {
      setUploadingPhoto(false)
    }
  }

  // Função para remover foto
  const handleRemovePhoto = async () => {
    if (!confirm(t("confirmRemovePhoto"))) return

    try {
      setUploadingPhoto(true)
      const response = await fetch("/api/customer/upload-photo", {
        method: "DELETE",
        credentials: "include"
      })

      const result = await response.json()

      if (result.success) {
        setUserData(prev => ({
          ...prev,
          avatar: "/placeholder-user.jpg"
        }))
        alert(t("photoRemovedSuccessfully"))
        
        // Recarregar os dados do usuário para sincronizar com o layout
        window.location.reload()
      } else {
        alert(`Erro ao remover foto: ${result.error}`)
      }
    } catch (error) {
      console.error("Erro ao remover foto:", error)
      alert(t("errorRemovingPhoto"))
    } finally {
      setUploadingPhoto(false)
    }
  }

  // Mostrar loading enquanto carrega os dados do usuário
  if (!userData) {
    return (
      <div className="container mx-auto p-4 md:p-6 space-y-6">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando perfil...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">{t("myProfile")}</h1>
          <p className="text-muted-foreground">{t("managePersonalInfoPreferences")}</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-6">
        <div className="md:w-64 space-y-6">
          <Card>
            <CardContent className="p-6 flex flex-col items-center text-center">
              <Avatar className="h-24 w-24 mb-4">
                <AvatarImage src={user.avatar || "/placeholder-user.jpg"} />
                <AvatarFallback>
                  {user.name ? 
                    user.name
                      .split(" ")
                      .map((n) => n[0])
                      .join("") : 
                    "CL"
                  }
                </AvatarFallback>
              </Avatar>
              <h2 className="font-bold text-xl">{user.name}</h2>
              <p className="text-sm text-muted-foreground">{user.company}</p>
              <p className="text-sm text-muted-foreground">{user.position}</p>
              {userType && (
                <Badge variant={userType === "admin" ? "default" : "secondary"} className="mt-2">
                  {userType === "admin" ? "Administrador" : "Cliente"}
                </Badge>
              )}
              <div className="mt-4 space-y-2">
                <input
                  type="file"
                  id="photo-upload"
                  accept="image/*"
                  onChange={handlePhotoUpload}
                  className="hidden"
                  disabled={uploadingPhoto}
                />
                <label htmlFor="photo-upload">
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="gap-2 cursor-pointer"
                    disabled={uploadingPhoto}
                    asChild
                  >
                    <span>
                      {uploadingPhoto ? (
                        <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                      ) : (
                        <Upload className="h-4 w-4" />
                      )}
                      <span>{uploadingPhoto ? t("uploadingPhoto") : t("changePhoto")}</span>
                    </span>
                  </Button>
                </label>
                
                {userData.avatar && userData.avatar !== "/placeholder-user.jpg" && (
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="gap-2 text-red-600 hover:text-red-700"
                    onClick={handleRemovePhoto}
                    disabled={uploadingPhoto}
                  >
                    <Trash2 className="h-4 w-4" />
                    <span>{t("removePhoto")}</span>
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          <Tabs
            defaultValue="personal"
            value={activeTab}
            onValueChange={setActiveTab}
            orientation="vertical"
            className="w-full"
          >
            <TabsList className="flex flex-col h-auto w-full bg-transparent space-y-1">
              <TabsTrigger
                value="personal"
                className="justify-start gap-2 px-3 py-2 h-auto data-[state=active]:bg-muted"
              >
                <User className="h-4 w-4" />
                <span>{t("personalInformation")}</span>
              </TabsTrigger>
              <TabsTrigger
                value="address"
                className="justify-start gap-2 px-3 py-2 h-auto data-[state=active]:bg-muted"
              >
                <Building className="h-4 w-4" />
                <span>{t("address")}</span>
              </TabsTrigger>

            </TabsList>
          </Tabs>
        </div>

        <div className="flex-1">
          {/* Importante: Envolver todos os TabsContent em um componente Tabs */}
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsContent value="personal" className="mt-0">
              <Card>
                <form onSubmit={handleSave}>
                  <CardHeader>
                    <CardTitle>{t("personalInformation")}</CardTitle>
                    <CardDescription>{t("updatePersonalContactInfo")}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">{t("fullName")}</Label>
                        <div className="relative">
                          <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input id="name" defaultValue={user.name} className="pl-9" disabled />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">E-mail</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input id="email" type="email" defaultValue={user.email} className="pl-9" disabled />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="phone">{t("phone")}</Label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input id="phone" defaultValue={user.phone} className="pl-9" disabled />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="position">{t("position")}</Label>
                                                  <Input id="position" defaultValue={user.position} disabled />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="company">{t("company")}</Label>
                        <div className="relative">
                          <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input id="company" defaultValue={user.company} className="pl-9" disabled />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="language">{t("preferredLanguage")}</Label>
                        <div className="relative">
                          <Globe className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                          <Select defaultValue={user.language} disabled>
                            <SelectTrigger className="pl-9">
                              <SelectValue placeholder={t("selectLanguage")} />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pt-BR">{t("portugueseBrazil")}</SelectItem>
                              <SelectItem value="en-US">{t("englishUs")}</SelectItem>
                              <SelectItem value="es">{t("spanish")}</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </form>
              </Card>
            </TabsContent>

            <TabsContent value="address" className="mt-0">
              <Card>
                <form onSubmit={handleSave}>
                  <CardHeader>
                    <CardTitle>{t("address")}</CardTitle>
                    <CardDescription>{t("updateCommercialAddress")}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="street">{t("streetAddress")}</Label>
                      <Input id="street" defaultValue={user.address.street} disabled />
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="complement">{t("complement")}</Label>
                        <Input id="complement" defaultValue={user.address.complement} disabled />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="zipCode">{t("zipCode")}</Label>
                        <Input id="zipCode" defaultValue={user.address.zipCode} disabled />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="city">{t("city")}</Label>
                        <Input id="city" defaultValue={user.address.city} disabled />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="state">{t("state")}</Label>
                        <Input id="state" defaultValue={user.address.state} disabled />
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="country">{t("country")}</Label>
                      <Select defaultValue={user.address.country} disabled>
                        <SelectTrigger>
                          <SelectValue placeholder={t("selectCountry")} />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Brasil">{t("brazil")}</SelectItem>
                          <SelectItem value="Estados Unidos">{t("unitedStates")}</SelectItem>
                          <SelectItem value="Portugal">{t("portugal")}</SelectItem>
                          <SelectItem value="Espanha">{t("spain")}</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button type="submit" className="gap-2" disabled={loading}>
                      <Save className="h-4 w-4" />
                      {t("contactAdministrator")}
                    </Button>
                  </CardFooter>
                </form>
              </Card>
            </TabsContent>
          </Tabs>
        </div>
      </div>
    </div>
  )
}
