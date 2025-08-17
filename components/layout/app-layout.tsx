"use client"

import React, { useState, useEffect } from "react"
import { usePathname } from "next/navigation"
import Link from "next/link"
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu"
import { Button } from "@/components/ui/button"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { LanguageSwitcher } from "@/components/language-switcher"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet"
import { useTranslation } from "@/lib/TranslationProvider"
import {
  LayoutDashboard,
  Package,
  FileText,
  ShoppingCart,
  FileCheck,
  Truck,
  CreditCard,
  Users,
  Settings,
  LogOut,
  Menu,
  ChevronDown,
  Bell,
} from "lucide-react"
import { CartIndicator } from "@/components/cart-indicator"
import { NotificationsDropdown } from "@/components/notifications-dropdown"

interface AppLayoutProps {
  children: React.ReactNode
  userType?: "admin" | "client"
}

export function AppLayout({ children, userType: propUserType }: AppLayoutProps) {
  const pathname = usePathname()
  const { t } = useTranslation()
  const [isMobile, setIsMobile] = useState(false)
  const [currentUser, setCurrentUser] = useState<any>(null)
  const [loadingUser, setLoadingUser] = useState(true)

  const isAdminArea = pathname?.startsWith("/admin") ?? false
  const userType = isAdminArea ? "admin" : propUserType || "client"

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 1024)
    }

    if (typeof window !== "undefined") {
      checkMobile()
      window.addEventListener("resize", checkMobile)
      return () => window.removeEventListener("resize", checkMobile)
    }
  }, [])

  // Buscar dados do usuário logado
  useEffect(() => {
    const fetchCurrentUser = async () => {
      try {
        setLoadingUser(true)
        
        // Primeiro verificar o tipo de usuário
        const authResponse = await fetch("/api/check-current-auth", { credentials: "include" })
        const authData = await authResponse.json()
        
        if (authData.success && authData.authenticated) {
          if (authData.user.type === "admin") {
            // Buscar dados do admin
            const response = await fetch("/api/user/profile", { credentials: "include" })
            const data = await response.json()
            
            if (data.success && data.authenticated) {
              setCurrentUser(data.user)
            }
          } else if (authData.user.type === "cliente") {
            // Buscar dados do cliente
            const customerResponse = await fetch("/api/customer/profile", { credentials: "include" })
            const customerData = await customerResponse.json()
            
            if (customerData.success && customerData.authenticated) {
              setCurrentUser({
                id: customerData.customer.id,
                name: customerData.customer.contactName || customerData.customer.companyName, // Nome do contato ou empresa
                companyName: customerData.customer.companyName, // Nome da empresa para o dropdown
                email: customerData.customer.email,
                photoUrl: customerData.customer.photoUrl,
                type: "cliente"
              })
            }
          }
        }
      } catch (error) {
        console.error("Erro ao buscar dados do usuário:", error)
      } finally {
        setLoadingUser(false)
      }
    }

    fetchCurrentUser()
  }, [])

  if (pathname === "/login" || pathname?.startsWith("/login")) {
    return <>{children}</>
  }

  const menuItems = React.useMemo(() => 
    userType === "admin"
      ? [
          { href: "/admin/dashboard", icon: LayoutDashboard, label: t("dashboard") },
          { href: "/admin/quotes", icon: FileText, label: t("quotes") },
          { href: "/admin/orders", icon: ShoppingCart, label: t("orders") },
          { href: "/admin/payments", icon: CreditCard, label: t("payments") },
          { href: "/admin/register", icon: Users, label: t("register") },
        ]
      : [
          { href: "/dashboard", icon: LayoutDashboard, label: t("dashboard") },
          { href: "/products", icon: Package, label: t("newOrder") },
          { href: "/quotes", icon: FileText, label: t("quotes") },
          { href: "/orders", icon: ShoppingCart, label: t("orders") },
          { href: "/payments", icon: CreditCard, label: t("payments") },
        ],
    [userType, t]
  )

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-40 w-full border-b bg-background">
        <div className="container flex h-16 items-center justify-between px-4 md:px-6">
          <div className="flex items-center gap-4">
            {isMobile && (
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="lg:hidden">
                    <Menu className="h-5 w-5" />
                    <span className="sr-only">Menu</span>
                  </Button>
                </SheetTrigger>
                <SheetContent side="left" className="w-[300px] sm:w-[400px]">
                  <div className="flex flex-col gap-6 py-6">
                    <Link href="/" className="flex items-center gap-2">
                      {/* Nas imagens, voltar para: */}
                      <img 
                        src="/inova-log-logo.png" 
                        alt="Inova-Log" 
                        className="h-36 w-auto" 
                        style={{ height: '144px', width: 'auto', marginTop: '16px' }}
                      />
                    </Link>
                    <nav className="flex flex-col gap-2">
                      {menuItems.map((item) => (
                        <Link
                          key={item.href}
                          href={item.href}
                          className={`flex items-center gap-2 rounded-md px-3 py-2 text-sm font-medium ${
                            pathname === item.href ? "bg-primary text-primary-foreground" : "hover:bg-muted"
                          }`}
                        >
                          <item.icon className="h-4 w-4" />
                          {item.label}
                        </Link>
                      ))}
                    </nav>
                  </div>
                </SheetContent>
              </Sheet>
            )}

            <Link href={userType === "admin" ? "/admin/dashboard" : "/dashboard"} className="flex items-center gap-2">
              {/* Nas imagens, voltar para: */}
              <img 
                src="/inova-log-logo.png" 
                alt="Inova-Log" 
                className="h-36 w-auto" 
                style={{ height: '144px', width: 'auto', marginTop: '16px' }}
              />
            </Link>
          </div>

          {!isMobile && (
            <NavigationMenu className="hidden lg:flex">
              <NavigationMenuList className="flex-wrap">
                {menuItems.map((item) => (
                  <NavigationMenuItem key={item.href}>
                    <Link href={item.href} legacyBehavior passHref>
                      <NavigationMenuLink
                        className={
                          `${navigationMenuTriggerStyle()} ${
                            pathname === item.href
                              ? 'bg-blue-600 text-white !opacity-100 !bg-blue-600 !text-white shadow-md'
                              : 'hover:bg-blue-50 hover:text-blue-700'
                          }`
                        }
                        data-active={pathname === item.href}
                      >
                        {item.label}
                      </NavigationMenuLink>
                    </Link>
                  </NavigationMenuItem>
                ))}
              </NavigationMenuList>
            </NavigationMenu>
          )}

          <div className="flex items-center gap-4">
            {/* Mostrar carrinho apenas para clientes, não para admin */}
            {userType === "client" && (
              <CartIndicator hasOpenCarts={false} />
            )}

            <LanguageSwitcher />

            {/* Caixa de notificações */}
            <NotificationsDropdown userType={userType} />

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-8 flex items-center gap-2 pl-2 pr-0">
                  <Avatar className="h-8 w-8">
                    <AvatarImage src={currentUser?.photoUrl || "/placeholder-user.jpg"} />
                    <AvatarFallback>
                      {loadingUser ? "..." : currentUser ? 
                        (currentUser.name ? currentUser.name.split(" ").map((n: string) => n[0]).join("").toUpperCase() : "UN") : 
                        "UN"
                      }
                    </AvatarFallback>
                  </Avatar>
                  <span className="hidden md:inline-block text-sm font-medium">
                    {loadingUser ? (
                      t("loading")
                    ) : currentUser ? (
                      currentUser.name
                    ) : (
                      userType === "admin" ? t("administrator") : t("client")
                    )}
                  </span>
                  <ChevronDown className="h-4 w-4 opacity-50" />
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuLabel>
                  {loadingUser ? (
                    <div className="flex items-center gap-2">
                      <div className="animate-spin h-4 w-4 border-2 border-current border-t-transparent rounded-full"></div>
                      <span className="text-sm">{t("loading")}</span>
                    </div>
                  ) : currentUser ? (
                    <div className="flex flex-col">
                      <span className="font-medium">
                        {currentUser.type === "cliente" && currentUser.companyName 
                          ? currentUser.companyName 
                          : currentUser.name
                        }
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {currentUser.type === "cliente" 
                          ? (currentUser.contactName ? currentUser.contactName : t("customer"))
                          : currentUser.email
                        }
                      </span>
                    </div>
                  ) : (
                    t("my_account")
                  )}
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href={userType === "admin" ? "/admin/profile" : "/profile"} className="cursor-pointer">
                    <Users className="mr-2 h-4 w-4" />
                    <span>{t("profile")}</span>
                  </Link>
                </DropdownMenuItem>
                {userType === "admin" && (
                  <DropdownMenuItem asChild>
                    <Link href="/admin/settings" className="cursor-pointer">
                      <Settings className="mr-2 h-4 w-4" />
                      <span>{t("settings")}</span>
                    </Link>
                  </DropdownMenuItem>
                )}
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/login" className="cursor-pointer">
                    <LogOut className="mr-2 h-4 w-4" />
                    <span>{t("logout")}</span>
                  </Link>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      <main className="flex-1">{children}</main>

      <footer className="border-t bg-background py-6">
        <div className="container flex flex-col items-center justify-between gap-4 px-4 md:flex-row md:px-6">
          <p className="text-center text-sm text-muted-foreground md:text-left">
            {/* No footer, voltar para: */}
            &copy; {new Date().getFullYear()} Inova-Log. {t("all_rights_reserved")}
          </p>
          <div className="flex items-center gap-4">
            <span className="text-sm text-muted-foreground">
              {t("terms_of_use")}
            </span>
            <span className="text-sm text-muted-foreground">
              {t("privacy_policy")}
            </span>
            <span className="text-sm text-muted-foreground">
              {t("contact")}
            </span>
          </div>
        </div>
      </footer>
    </div>
  )
}
