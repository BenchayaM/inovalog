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
import { User, Mail, Phone, Building, Globe, Upload, Save, Shield, Settings, Trash2 } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"

export default function AdminProfilePage() {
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
          
          // Buscar dados completos do usuário incluindo foto
          try {
            const profileResponse = await fetch("/api/user/profile", { credentials: "include" })
            const profileData = await profileResponse.json()
            
            if (profileData.success && profileData.authenticated) {
              // Dados específicos para administrador com foto real
              setUserData({
                name: profileData.user.name,
                email: profileData.user.email,
                phone: "(11) 99999-9999",
                company: "Inova-Log",
                position: t("systemAdministrator"),
                language: "pt-BR",
                                avatar: profileData.user.photoUrl || "/placeholder-user.jpg",
                notifications: {
                  email: true,
                  system: true,
                  quotes: true,
                  orders: true,
                  documents: true,
                  admin_alerts: true,
                },
                address: {
                  street: "Rua da Administração, 100",
                  complement: "Sala 1",
                  city: "São Paulo",
                  state: "SP",
                  zipCode: "00000-000",
                  country: "Brasil",
                },
                admin_settings: {
                  system_access: true,
                  user_management: true,
                  database_backup: true,
                  system_logs: true,
                  security_settings: true,
                }
              })
            }
          } catch (profileError) {
            console.error("Erro ao buscar dados do perfil:", profileError)
            // Fallback para dados básicos se não conseguir buscar o perfil
            setUserData({
              name: data.user.name,
              email: data.user.email,
              phone: "(11) 99999-9999",
              company: "Inova-Log",
              position: t("systemAdministrator"),
              language: "pt-BR",
              avatar: data.user.photoUrl || "/placeholder-user.jpg",
              notifications: {
                email: true,
                system: true,
                quotes: true,
                orders: true,
                documents: true,
                admin_alerts: true,
              },
              address: {
                street: "Rua da Administração, 100",
                complement: "Sala 1",
                city: "São Paulo",
                state: "SP",
                zipCode: "00000-000",
                country: "Brasil",
              },
              admin_settings: {
                system_access: true,
                user_management: true,
                database_backup: true,
                system_logs: true,
                security_settings: true,
              }
            })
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
    name: "Administrador",
    email: "admin@inova-log.com",
    phone: "(11) 99999-9999",
    company: "Inova-Log",
    position: t("systemAdministrator"),
    language: "pt-BR",
    avatar: "/placeholder-user.jpg",
    notifications: {
      email: true,
      system: true,
      quotes: true,
      orders: true,
      documents: true,
      admin_alerts: true,
    },
    address: {
      street: "Rua da Administração, 100",
      complement: "Sala 1",
      city: "São Paulo",
      state: "SP",
      zipCode: "00000-000",
      country: "Brasil",
    },
    admin_settings: {
      system_access: true,
      user_management: true,
      database_backup: true,
      system_logs: true,
      security_settings: true,
    }
  }

  // Função para salvar alterações
  const handleSave = (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)

    // Simulação de salvamento
    setTimeout(() => {
      setLoading(false)
      alert(t("saveChanges"))
    }, 1500)
  }

  // Função para fazer upload da foto
  const handlePhotoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return

    try {
      setUploadingPhoto(true)
      const formData = new FormData()
      formData.append("file", file)

      const response = await fetch("/api/user/upload-photo", {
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
              alert(t("error"))
    } finally {
      setUploadingPhoto(false)
    }
  }

  // Função para remover foto
  const handleRemovePhoto = async () => {
    if (!confirm(t("confirmRemovePhoto"))) return

    try {
      setUploadingPhoto(true)
      const response = await fetch("/api/user/upload-photo", {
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
              alert(t("error"))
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
            <p className="text-muted-foreground">{t("loadingAdminProfile")}</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-6">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold">{t("adminProfile")}</h1>
          <p className="text-muted-foreground">{t("adminProfileDescription")}</p>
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
                                "AD"
                              }
                            </AvatarFallback>
                          </Avatar>
              <h2 className="font-bold text-xl">{user.name}</h2>
              <p className="text-sm text-muted-foreground">{user.company}</p>
              <p className="text-sm text-muted-foreground">{user.position}</p>
              <Badge variant="default" className="mt-2">
                <Shield className="h-3 w-3 mr-1" />
                {t("administrator")}
              </Badge>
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
                value="admin"
                className="justify-start gap-2 px-3 py-2 h-auto data-[state=active]:bg-muted"
              >
                <Settings className="h-4 w-4" />
                <span>{t("adminSettings")}</span>
              </TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        <div className="flex-1">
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
                          <Input id="name" defaultValue={user.name} className="pl-9" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="email">{t("email")}</Label>
                        <div className="relative">
                          <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input id="email" type="email" defaultValue={user.email} className="pl-9" />
                        </div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="phone">{t("phone")}</Label>
                        <div className="relative">
                          <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input id="phone" defaultValue={user.phone} className="pl-9" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="position">{t("position")}</Label>
                        <Input id="position" defaultValue={user.position} />
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label htmlFor="company">{t("company")}</Label>
                        <div className="relative">
                          <Building className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <Input id="company" defaultValue={user.company} className="pl-9" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="language">{t("preferredLanguage")}</Label>
                        <div className="relative">
                          <Globe className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                          <Select defaultValue={user.language}>
                            <SelectTrigger className="pl-9">
                              <SelectValue placeholder={t("selectLanguage")} />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="pt-BR">{t("portugueseBrazil")}</SelectItem>
                              <SelectItem value="en-US">{t("englishUSA")}</SelectItem>
                              <SelectItem value="es">{t("spanish")}</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button type="submit" className="gap-2" disabled={loading}>
                      {loading ? (
                        <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      {loading ? "Salvando..." : "Salvar Alterações"}
                    </Button>
                  </CardFooter>
                </form>
              </Card>
            </TabsContent>

            <TabsContent value="admin" className="mt-0">
              <Card>
                <form onSubmit={handleSave}>
                  <CardHeader>
                    <CardTitle>{t("adminSettingsTitle")}</CardTitle>
                    <CardDescription>{t("adminSettingsDescription")}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div>
                      <h3 className="font-medium mb-2">{t("systemPermissions")}</h3>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">{t("systemAccess")}</p>
                            <p className="text-sm text-muted-foreground">{t("systemAccessDescription")}</p>
                          </div>
                          <Switch defaultChecked={user.admin_settings.system_access} />
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">{t("userManagement")}</p>
                            <p className="text-sm text-muted-foreground">{t("userManagementDescription")}</p>
                          </div>
                          <Switch defaultChecked={user.admin_settings.user_management} />
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">{t("databaseBackup")}</p>
                            <p className="text-sm text-muted-foreground">{t("databaseBackupDescription")}</p>
                          </div>
                          <Switch defaultChecked={user.admin_settings.database_backup} />
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">{t("systemLogs")}</p>
                            <p className="text-sm text-muted-foreground">{t("systemLogsDescription")}</p>
                          </div>
                          <Switch defaultChecked={user.admin_settings.system_logs} />
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">{t("securitySettings")}</p>
                            <p className="text-sm text-muted-foreground">{t("securitySettingsDescription")}</p>
                          </div>
                          <Switch defaultChecked={user.admin_settings.security_settings} />
                        </div>
                      </div>
                    </div>

                    <div>
                      <h3 className="font-medium mb-2">{t("adminAlerts")}</h3>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="font-medium">{t("criticalAlerts")}</p>
                            <p className="text-sm text-muted-foreground">{t("criticalAlertsDescription")}</p>
                          </div>
                          <Switch defaultChecked={user.notifications.admin_alerts} />
                        </div>
                      </div>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button type="submit" className="gap-2" disabled={loading}>
                      {loading ? (
                        <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full" />
                      ) : (
                        <Save className="h-4 w-4" />
                      )}
                      {loading ? "Salvando..." : "Salvar Alterações"}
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
