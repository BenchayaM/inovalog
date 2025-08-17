"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogTrigger, DialogDescription } from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Search, Filter, UserPlus, Edit, Trash2, Eye, EyeOff, Users, Shield, Settings, Headphones, ArrowLeft } from 'lucide-react'
import { useTranslation } from "@/lib/TranslationProvider"

type UserType = "admin" | "support" | "sales"

interface SystemUser {
  id: number
  name: string
  email: string
  userType: UserType
  active: boolean
  lastAccess: string
  createdAt: string
}

export default function SystemUsersPage() {
  const { t, currentLanguage } = useTranslation()
  const [users, setUsers] = useState<SystemUser[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [searchTerm, setSearchTerm] = useState("")
  const [filterType, setFilterType] = useState<string>("all")
  const [isDialogOpen, setIsDialogOpen] = useState(false)
  const [editingUser, setEditingUser] = useState<SystemUser | null>(null)
  const [showPassword, setShowPassword] = useState(false)
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    userType: "support" as UserType,
    password: "",
    confirmPassword: "",
    active: true,
  })

  // Carregar usuários do sistema
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        setLoading(true)
        const response = await fetch('/api/admin/settings/users')
        const result = await response.json()

        if (result.success) {
          setUsers(result.data)
        } else {
          setError(result.error || t('errorLoadingUsers'))
        }
      } catch (error) {
        console.error('Erro ao carregar usuários:', error)
        setError(t('errorLoadingUsers'))
      } finally {
        setLoading(false)
      }
    }

    fetchUsers()
  }, [])

  const getUserTypeIcon = (type: UserType) => {
    switch (type) {
      case "admin":
        return <Shield className="h-4 w-4" />
      case "support":
        return <Headphones className="h-4 w-4" />
      case "sales":
        return <Users className="h-4 w-4" />
    }
  }

  const getUserTypeBadge = (type: UserType) => {
    const variants = {
      admin: "destructive",
      support: "secondary",
      sales: "default",
    } as const

    return (
      <Badge variant={variants[type]} className="gap-1">
        {getUserTypeIcon(type)}
        {t(`userType${type.charAt(0).toUpperCase() + type.slice(1)}`)}
      </Badge>
    )
  }

  const filteredUsers = users.filter((user) => {
    const matchesSearch =
      user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      user.email.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesType = filterType === "all" || user.userType === filterType
    return matchesSearch && matchesType
  })

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (formData.password !== formData.confirmPassword) {
      alert(t("passwordsDoNotMatch"))
      return
    }

    try {
      if (editingUser) {
        // Editar usuário existente
        const response = await fetch('/api/admin/settings/users', {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: editingUser.id,
            name: formData.name,
            email: formData.email,
            userType: formData.userType,
            password: formData.password,
            active: formData.active
          })
        })

        const result = await response.json()
        if (result.success) {
          // Recarregar usuários
          const usersResponse = await fetch('/api/admin/settings/users')
          const usersResult = await usersResponse.json()
          if (usersResult.success) {
            setUsers(usersResult.data)
          }
          alert(t("userUpdatedSuccessfully"))
        } else {
          alert(`Erro: ${result.error}`)
        }
      } else {
        // Criar novo usuário
        const response = await fetch('/api/admin/settings/users', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: formData.name,
            email: formData.email,
            userType: formData.userType,
            password: formData.password,
            active: formData.active
          })
        })

        const result = await response.json()
        if (result.success) {
          // Recarregar usuários
          const usersResponse = await fetch('/api/admin/settings/users')
          const usersResult = await usersResponse.json()
          if (usersResult.success) {
            setUsers(usersResult.data)
          }
          alert(t("userCreatedSuccessfully"))
        } else {
          alert(`Erro: ${result.error}`)
        }
      }

      // Reset form
      setFormData({
        name: "",
        email: "",
        userType: "support",
        password: "",
        confirmPassword: "",
        active: true,
      })
      setEditingUser(null)
      setIsDialogOpen(false)
    } catch (error) {
      console.error('Erro ao salvar usuário:', error)
      alert(t('errorSavingUser'))
    }
  }

  const handleEdit = (user: SystemUser) => {
    setEditingUser(user)
    setFormData({
      name: user.name,
      email: user.email,
      userType: user.userType,
      password: "",
      confirmPassword: "",
      active: user.active,
    })
    setIsDialogOpen(true)
  }

  const handleDelete = async (userId: number) => {
    if (confirm(t("confirmDeleteUser"))) {
      try {
        const response = await fetch(`/api/admin/settings/users?id=${userId}`, {
          method: 'DELETE'
        })

        const result = await response.json()
        if (result.success) {
          // Recarregar usuários
          const usersResponse = await fetch('/api/admin/settings/users')
          const usersResult = await usersResponse.json()
          if (usersResult.success) {
            setUsers(usersResult.data)
          }
          alert(t("userDeletedSuccessfully"))
        } else {
          alert(`Erro: ${result.error}`)
        }
      } catch (error) {
        console.error('Erro ao excluir usuário:', error)
        alert(t('errorDeletingUser'))
      }
    }
  }

  const toggleUserStatus = async (userId: number) => {
    try {
      const user = users.find(u => u.id === userId)
      if (!user) return

      const response = await fetch('/api/admin/settings/users', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: userId,
          name: user.name,
          email: user.email,
          userType: user.userType,
          password: '', // Não alterar senha
          active: !user.active
        })
      })

      const result = await response.json()
      if (result.success) {
        // Recarregar usuários
        const usersResponse = await fetch('/api/admin/settings/users')
        const usersResult = await usersResponse.json()
        if (usersResult.success) {
          setUsers(usersResult.data)
        }
      } else {
        alert(`Erro: ${result.error}`)
      }
    } catch (error) {
      console.error('Erro ao alterar status do usuário:', error)
      alert(t('errorChangingUserStatus'))
    }
  }

  return (
    <div className="container mx-auto py-6 px-4">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-6 gap-4">
        <div className="flex items-center gap-4">
          <Link href="/admin/settings">
            <Button variant="outline" size="sm">
              <ArrowLeft className="w-4 h-4 mr-2" />
              {t("back")}
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">{t("systemUsers")}</h1>
            <p className="text-muted-foreground">{t("manageSystemUsersDescription")}</p>
          </div>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="gap-2">
              <UserPlus className="h-4 w-4" />
              {t("newUser")}
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>{editingUser ? t("editUser") : t("newUser")}</DialogTitle>
              <DialogDescription>
                {editingUser ? t("editUserDescription") : t("createNewUserDescription")}
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit}>
              <div className="grid gap-4 py-4">
                <div className="grid gap-2">
                  <Label htmlFor="name">{t("fullName")}</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder={t("enterFullName")}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="email">{t("email")}</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    placeholder={t("enterEmail")}
                    required
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="userType">{t("userType")}</Label>
                  <Select
                    value={formData.userType}
                    onValueChange={(value: UserType) => setFormData({ ...formData, userType: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">
                        <div className="flex items-center gap-2">
                          <Shield className="h-4 w-4" />
                          {t("userTypeAdmin")}
                        </div>
                      </SelectItem>
                      <SelectItem value="support">
                        <div className="flex items-center gap-2">
                          <Headphones className="h-4 w-4" />
                          {t("userTypeSupport")}
                        </div>
                      </SelectItem>
                      <SelectItem value="sales">
                        <div className="flex items-center gap-2">
                          <Users className="h-4 w-4" />
                          {t("userTypeSales")}
                        </div>
                      </SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="password">{editingUser ? t("newPassword") : t("password")}</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      placeholder={editingUser ? t("leaveBlankToKeepCurrent") : t("enterPassword")}
                      required={!editingUser}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </Button>
                  </div>
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="confirmPassword">{t("confirmPassword")}</Label>
                  <Input
                    id="confirmPassword"
                    type={showPassword ? "text" : "password"}
                    value={formData.confirmPassword}
                    onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                    placeholder={t("confirmPassword")}
                    required={!editingUser || formData.password !== ""}
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    id="active"
                    checked={formData.active}
                    onCheckedChange={(checked) => setFormData({ ...formData, active: checked })}
                  />
                  <Label htmlFor="active">{t("activeUser")}</Label>
                </div>
              </div>
              <DialogFooter>
                <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)}>
                  {t("cancel")}
                </Button>
                <Button type="submit">{editingUser ? t("updateUser") : t("createUser")}</Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Filtros */}
      <Card className="mb-6">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row gap-4">
            <div className="flex-1">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder={t("searchUsers")}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
            </div>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-full md:w-[200px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("allUserTypes")}</SelectItem>
                <SelectItem value="admin">{t("userTypeAdmin")}</SelectItem>
                <SelectItem value="support">{t("userTypeSupport")}</SelectItem>
                <SelectItem value="sales">{t("userTypeSales")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Tabela de usuários */}
      <Card>
        <CardHeader>
          <CardTitle>{t("registeredUsers")}</CardTitle>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8">
              <p className="text-muted-foreground">{t("loadingUsers")}</p>
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <p className="text-red-600">{error}</p>
              <Button 
                variant="outline" 
                className="mt-2"
                onClick={() => window.location.reload()}
              >
                {t("tryAgain")}
              </Button>
            </div>
          ) : (
            <>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("name")}</TableHead>
                    <TableHead>{t("email")}</TableHead>
                    <TableHead>{t("userType")}</TableHead>
                    <TableHead>{t("lastAccess")}</TableHead>
                    <TableHead>{t("status")}</TableHead>
                    <TableHead>{t("actions")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredUsers.map((user) => (
                    <TableRow key={user.id}>
                      <TableCell className="font-medium">{user.name}</TableCell>
                      <TableCell>{user.email}</TableCell>
                      <TableCell>{getUserTypeBadge(user.userType)}</TableCell>
                      <TableCell>{user.lastAccess}</TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Switch checked={user.active} onCheckedChange={() => toggleUserStatus(user.id)} />
                          <span className="text-sm">{user.active ? t("active") : t("inactive")}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center space-x-2">
                          <Button variant="outline" size="sm" onClick={() => handleEdit(user)}>
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => handleDelete(user.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>

              {filteredUsers.length === 0 && (
                <div className="text-center py-8">
                  <p className="text-muted-foreground">{t("noUsersFound")}</p>
                </div>
              )}
            </>
          )}
        </CardContent>
      </Card>

      {/* Estatísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mt-6">
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-blue-900">{users.length}</p>
              <p className="text-sm text-gray-600">{t("totalUsers")}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-red-900">{users.filter((u) => u.userType === "admin").length}</p>
              <p className="text-sm text-gray-600">{t("administrators")}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-purple-900">
                {users.filter((u) => u.userType === "support").length}
              </p>
              <p className="text-sm text-gray-600">{t("supportUsers")}</p>
            </div>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="pt-6">
            <div className="text-center">
              <p className="text-2xl font-bold text-green-900">{users.filter((u) => u.userType === "sales").length}</p>
              <p className="text-sm text-gray-600">{t("salesUsers")}</p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
