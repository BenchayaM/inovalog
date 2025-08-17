"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import {
  ArrowUpRight,
  FileText,
  ShoppingCart,
  TrendingUp,
  Clock,
  CheckCircle,
  AlertCircle,
  ChevronRight,
  Package,
  Truck,
  Bell,
  MessageSquare,
  HelpCircle,
} from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"
import NotificationsModal from "@/components/NotificationsModal"
import BannerCarousel from "@/components/BannerCarousel"

export default function ClientDashboardPage() {
  const { t, currentLanguage } = useTranslation()
  
  // Função para traduzir mensagens de notificação
  const translateNotificationMessage = (message: string) => {
    try {
      // Tentar parsear como JSON primeiro
      const parsed = JSON.parse(message);
              if (parsed.key) {
          let translatedMessage = t(parsed.key);
          
          // Se a tradução retornou a chave original, tentar buscar diretamente
          if (translatedMessage === parsed.key) {
            if (currentLanguage === 'en-US') {
              translatedMessage = "New order from customer {customer_name} ({numero})";
            } else {
              translatedMessage = "Novo pedido do cliente {customer_name} ({numero})";
            }
          }
          
          if (parsed.params) {
            Object.entries(parsed.params).forEach(([key, value]) => {
              translatedMessage = translatedMessage.replace(new RegExp(`{${key}}`, 'g'), String(value));
            });
          }
          return translatedMessage;
        }
    } catch (e) {
      // Se não for JSON válido, verificar se é uma mensagem em português que precisa ser traduzida
      if (currentLanguage === 'en-US') {
        // Mapear mensagens comuns em português para suas traduções em inglês
        const messageMappings: { [key: string]: string } = {
          'Sua proforma do pedido': 'Your proforma for order',
          'está disponível na aba Documentos do pedido': 'is available in the Order Documents tab',
          'Seu pedido': 'Your order',
          'foi analisado e está aguardando geração da proforma': 'has been analyzed and is awaiting proforma generation',
          'está disponível': 'is available',
          'foi analisado': 'has been analyzed',
          'está aguardando': 'is awaiting',
          'geração da proforma': 'proforma generation',
          'Documentos do pedido': 'Order Documents'
        };
        
        let translatedMessage = message;
        Object.entries(messageMappings).forEach(([portuguese, english]) => {
          translatedMessage = translatedMessage.replace(portuguese, english);
        });
        
        return translatedMessage;
      }
    }
    return message;
  };
  
  const [period, setPeriod] = useState("month")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [dashboardData, setDashboardData] = useState<any>(null)
  const [notificationsSummaryData, setNotificationsSummaryData] = useState<any>(null)
  const [notificationsModalOpen, setNotificationsModalOpen] = useState(false)

  // Buscar dados do dashboard
  useEffect(() => {
    async function fetchDashboardData() {
      setLoading(true)
      setError(null)
      try {
        // Buscar dados principais do dashboard e notificações em paralelo
        const [dashboardRes, notificationsRes] = await Promise.all([
          fetch(`/api/dashboard/client?period=${period}`),
          fetch("/api/dashboard/client-notifications")
        ])

        // Processar dados do dashboard
        if (!dashboardRes.ok) {
          throw new Error("Erro ao buscar dados do dashboard")
        }
        const dashboardData = await dashboardRes.json()
        if (dashboardData.success) {
          setDashboardData(dashboardData.data)
        } else {
          throw new Error(dashboardData.error || "Erro ao buscar dados")
        }

        // Processar dados de notificações
        if (notificationsRes.ok) {
          const notificationsData = await notificationsRes.json()
          if (notificationsData.success) {
            setNotificationsSummaryData(notificationsData.data)
          }
        }
      } catch (err: any) {
        setError(err.message || "Erro ao carregar dashboard")
        console.error("Erro ao buscar dados do dashboard:", err)
      } finally {
        setLoading(false)
      }
    }

    fetchDashboardData()
  }, [period])

  // Função para renderizar o badge de status
  const renderStatusBadge = (status: string) => {
    const statusConfig = {
      analysis: { variant: "secondary", icon: Clock },
      analyzed: { variant: "default", icon: TrendingUp },
      confirmed: { variant: "success", icon: CheckCircle },
      converted: { variant: "success", icon: CheckCircle },
      modification: { variant: "warning", icon: AlertCircle },
      frozen: { variant: "outline", icon: AlertCircle },
      expired: { variant: "destructive", icon: AlertCircle },
      pending: { variant: "secondary", icon: Clock },
      approved: { variant: "default", icon: CheckCircle },
      in_production: { variant: "default", icon: Package },
      shipped: { variant: "success", icon: Truck },
      delivered: { variant: "success", icon: CheckCircle },
      canceled: { variant: "destructive", icon: AlertCircle },
      // Status de cotações
      pendente: { variant: "secondary", icon: Clock },
      em_analise: { variant: "default", icon: TrendingUp },
      respondida: { variant: "default", icon: CheckCircle },
      aprovada: { variant: "success", icon: CheckCircle },
      rejeitada: { variant: "destructive", icon: AlertCircle },
      expirada: { variant: "destructive", icon: AlertCircle },
    }

    const config = statusConfig[status] || { variant: "outline", icon: AlertCircle }
    const Icon = config.icon

    return (
      <Badge variant={config.variant as any} className="flex items-center gap-1">
        <Icon className="h-3 w-3" />
        <span>{t(status)}</span>
      </Badge>
    )
  }

  // Função para formatar data
  const formatDate = (dateString: string) => {
    if (!dateString) return "-"
    const date = new Date(dateString)
    return date.toLocaleDateString('pt-BR')
  }

  // Função para formatar valor monetário
  const formatCurrency = (value: number, currency: string = "USD") => {
    if (!value) return "-"
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: currency || 'USD'
    }).format(value)
  }

  // Função para navegar para notificação
  const handleNotificationClick = (notification: any) => {
    if (notification.related_id) {
      if (notification.type === 'pedido') {
        window.location.href = `/orders/${notification.related_id}`
      } else if (notification.type === 'cotacao') {
        window.location.href = `/quotes`
      } else if (notification.type === 'proforma') {
        window.location.href = `/orders/${notification.related_id}`
      }
    }
  }

  // Função para navegar para mensagem de chat
  const handleChatMessageClick = (message: any) => {
    window.location.href = `/orders/${message.order_id}`
  }

  // Função para navegar para dúvida de item
  const handleQuestionClick = (question: any) => {
    window.location.href = `/orders/${question.order_id}`
  }

  if (loading) {
    return (
      <div className="container mx-auto p-4 md:p-6 space-y-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Carregando dashboard...</p>
          </div>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="container mx-auto p-4 md:p-6 space-y-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <AlertCircle className="h-8 w-8 text-destructive mx-auto mb-4" />
            <p className="text-destructive">{error}</p>
            <Button 
              onClick={() => window.location.reload()} 
              className="mt-4"
              variant="outline"
            >
              Tentar Novamente
            </Button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-2xl md:text-3xl font-bold">{t("dashboard")}</h1>

        <Tabs defaultValue="month" value={period} onValueChange={setPeriod}>
          <TabsList>
            <TabsTrigger value="week">{t("week")}</TabsTrigger>
            <TabsTrigger value="month">{t("month")}</TabsTrigger>
            <TabsTrigger value="quarter">{t("quarter")}</TabsTrigger>
            <TabsTrigger value="year">{t("year")}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Cards de métricas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard
          title={t("activeQuotes")}
          value={dashboardData?.metrics?.activeQuotes?.toString() || "0"}
          change={dashboardData?.metrics?.quotesChange ? `${dashboardData.metrics.quotesChange}%` : "0%"}
          trend={dashboardData?.metrics?.quotesChange > 0 ? "up" : dashboardData?.metrics?.quotesChange < 0 ? "down" : "neutral"}
          icon={FileText}
          description={t("quotesInProgress")}
        />
        <MetricCard
          title={t("activeOrders")}
          value={dashboardData?.metrics?.activeOrders?.toString() || "0"}
          change={dashboardData?.metrics?.ordersChange ? `${dashboardData.metrics.ordersChange}%` : "0%"}
          trend={dashboardData?.metrics?.ordersChange > 0 ? "up" : dashboardData?.metrics?.ordersChange < 0 ? "down" : "neutral"}
          icon={ShoppingCart}
          description={t("ordersInProcessing")}
        />
        <MetricCard
          title={t("approvedQuotes")}
          value={dashboardData?.metrics?.approvedQuotes?.toString() || "0"}
          change="+0%"
          trend="neutral"
          icon={CheckCircle}
          description={t("last30Days")}
        />
        <MetricCard
          title={t("pendingDeliveries")}
          value={dashboardData?.metrics?.pendingDeliveries?.toString() || "0"}
          change="-0%"
          trend="neutral"
          icon={Truck}
          description={t("awaitingDelivery")}
        />
      </div>

      {/* Card de Notificações e Ações Rápidas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Card de Notificações */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>{t('notificationsAndChat')}</CardTitle>
            <CardDescription>{t('recentActivitiesSummary')}</CardDescription>
          </CardHeader>
          <CardContent className="h-[300px]">
            {notificationsSummaryData ? (
              <div className="space-y-4">
                {/* Contadores */}
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div className="bg-blue-50 p-3 rounded-lg">
                    <p className="text-sm text-blue-600 font-medium">{t('unread')}</p>
                    <p className="text-lg font-bold text-blue-700">
                      {notificationsSummaryData.counts.unreadNotifications}
                    </p>
                  </div>
                  <div className="bg-green-50 p-3 rounded-lg">
                    <p className="text-sm text-green-600 font-medium">{t('chat')}</p>
                    <p className="text-lg font-bold text-green-700">
                      {notificationsSummaryData.counts.recentChatMessages}
                    </p>
                  </div>
                  <div className="bg-orange-50 p-3 rounded-lg">
                    <p className="text-sm text-orange-600 font-medium">{t('questions')}</p>
                    <p className="text-lg font-bold text-orange-700">
                      {notificationsSummaryData.counts.pendingQuestions}
                    </p>
                  </div>
                </div>
                
                {/* Lista de atividades recentes */}
                <div className="space-y-2 max-h-48 overflow-y-auto">
                  <h4 className="text-sm font-medium text-muted-foreground">{t('recentActivities')}</h4>
                  {notificationsSummaryData.notifications.slice(0, 3).map((notification: any) => (
                    <div 
                      key={notification.id} 
                      className={`p-2 rounded text-xs cursor-pointer hover:bg-blue-100 transition-colors ${!notification.read ? 'bg-blue-50 border-l-2 border-blue-500' : 'bg-gray-50'}`}
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <div className="flex items-center gap-2">
                        <Bell className="h-3 w-3 text-blue-600" />
                        <span className="flex-1 truncate">{translateNotificationMessage(notification.message)}</span>
                        <span className="text-gray-400">{new Date(notification.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  ))}
                  {notificationsSummaryData.chatMessages.slice(0, 2).map((message: any) => (
                    <div 
                      key={message.id} 
                      className="p-2 rounded text-xs bg-green-50 cursor-pointer hover:bg-green-100 transition-colors"
                      onClick={() => handleChatMessageClick(message)}
                    >
                      <div className="flex items-center gap-2">
                        <MessageSquare className="h-3 w-3 text-green-600" />
                        <span className="flex-1 truncate">
                          {t('admin')}: {message.message.substring(0, 30)}...
                        </span>
                        <span className="text-gray-400">{new Date(message.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  ))}
                  {notificationsSummaryData.itemQuestions.slice(0, 2).map((question: any) => (
                    <div 
                      key={question.id} 
                      className="p-2 rounded text-xs bg-orange-50 cursor-pointer hover:bg-orange-100 transition-colors"
                      onClick={() => handleQuestionClick(question)}
                    >
                      <div className="flex items-center gap-2">
                        <HelpCircle className="h-3 w-3 text-orange-600" />
                        <span className="flex-1 truncate">
                          {t('question')}: {question.question.substring(0, 30)}...
                        </span>
                        <span className="text-gray-400">{new Date(question.created_at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>
                      </div>
                    </div>
                  ))}
                  {notificationsSummaryData.notifications.length === 0 && 
                   notificationsSummaryData.chatMessages.length === 0 && 
                   notificationsSummaryData.itemQuestions.length === 0 && (
                    <div className="text-center text-muted-foreground text-xs py-4">
                      {t('noRecentActivities')}
                    </div>
                  )}
                  
                  {/* Botão Ver Todas */}
                  <div className="pt-2 border-t">
                    <button 
                      onClick={() => setNotificationsModalOpen(true)}
                      className="w-full text-xs text-blue-600 hover:text-blue-800 font-medium py-1"
                    >
                      {t('viewAllNotifications')} →
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-center h-full">
                <p className="text-muted-foreground">{t('loadingNotifications')}</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Ações Rápidas */}
        <div className="space-y-4">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">{t("newQuote")}</CardTitle>
            <CardDescription>{t("requestCustomQuote")}</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{t("selectCatalogProducts")}</p>
          </CardContent>
          <CardFooter>
            <Link href="/quotes?action=new" className="w-full">
              <Button className="w-full">{t("requestQuote")}</Button>
            </Link>
          </CardFooter>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">{t("newOrder")}</CardTitle>
            <CardDescription>{t("makeDirectOrder")}</CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-muted-foreground">{t("selectPricedProducts")}</p>
          </CardContent>
          <CardFooter>
            <Link href="/products?action=order" className="w-full">
              <Button className="w-full" variant="outline">
                {t("makeOrder")}
              </Button>
            </Link>
          </CardFooter>
        </Card>
        </div>
      </div>



      {/* Cotações e Pedidos Recentes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle>{t("recentQuotes")}</CardTitle>
              <Link href="/quotes">
                <Button variant="ghost" size="sm" className="gap-1">
                  {t("viewAll")}
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {dashboardData?.recentQuotes?.map((quote: any) => (
                <Link href={`/quotes/${quote.id}`} key={quote.id}>
                  <div className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-full bg-primary/10">
                        <FileText className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{quote.numero}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatDate(quote.data_solicitacao)} • {quote.total_items} {t("items")}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {renderStatusBadge(quote.status)}
                      <ChevronRight className="h-4 w-4 text-muted-foreground" />
                    </div>
                  </div>
                </Link>
              ))}

              {(!dashboardData?.recentQuotes || dashboardData.recentQuotes.length === 0) && (
                <div className="text-center py-6">
                  <p className="text-muted-foreground">{t("noQuotesFound")}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <div className="flex justify-between items-center">
              <CardTitle>{t("recentOrders")}</CardTitle>
              <Link href="/orders">
                <Button variant="ghost" size="sm" className="gap-1">
                  {t("viewAll")}
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </Link>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {dashboardData?.recentOrders?.map((order: any) => (
                <Link href={`/orders/${order.id}`} key={order.id}>
                  <div className="flex items-center justify-between p-3 rounded-lg border hover:bg-muted/50 transition-colors">
                    <div className="flex items-center gap-3">
                      <div className="p-2 rounded-full bg-primary/10">
                        <ShoppingCart className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <p className="font-medium">{order.numero}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatDate(order.data_pedido)} • {order.total_items} {t("items")}
                        </p>
                      </div>
                    </div>
                    <div className="flex flex-col items-end gap-1">
                      <p className="font-medium">{formatCurrency(order.valor_total, order.moeda)}</p>
                      <div className="flex items-center gap-2">
                        {renderStatusBadge(order.status)}
                        <ChevronRight className="h-4 w-4 text-muted-foreground" />
                      </div>
                    </div>
                  </div>
                </Link>
              ))}

              {(!dashboardData?.recentOrders || dashboardData.recentOrders.length === 0) && (
                <div className="text-center py-6">
                  <p className="text-muted-foreground">{t("noOrdersFound")}</p>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      </div>



      {/* Modal de Notificações */}
      <NotificationsModal 
        isOpen={notificationsModalOpen}
        onClose={() => setNotificationsModalOpen(false)}
      />
    </div>
  )
}

function MetricCard({ title, value, change, trend, icon: Icon, description }) {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
        <CardTitle className="text-sm font-medium">{title}</CardTitle>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-bold">{value}</div>
        <p className="text-xs text-muted-foreground">{description}</p>
        <div className="flex items-center space-x-1 text-xs text-muted-foreground mt-1">
          {trend === "up" && <ArrowUpRight className="h-3 w-3 text-green-600" />}
          {trend === "down" && <ArrowUpRight className="h-3 w-3 text-red-600 rotate-90" />}
          <span className={trend === "up" ? "text-green-600" : trend === "down" ? "text-red-600" : ""}>
            {change}
          </span>
        </div>
      </CardContent>
    </Card>
  )
}
