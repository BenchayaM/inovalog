"use client"

import type React from "react"
import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ArrowUpRight, ArrowDownRight, Package, ShoppingCart, TrendingUp, Users, AlertCircle, Bell, MessageSquare, HelpCircle } from "lucide-react"
import { useTranslation } from "@/lib/TranslationProvider"
import NotificationsModal from "@/components/NotificationsModal"
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, Legend } from "recharts"
import { PedidoStatusBadge } from "@/components/PedidoStatusBadge"

interface MetricCardProps {
  title: string
  value: string
  change: string
  trend: "up" | "down" | "neutral"
  icon: React.ElementType
  description?: string
}

export default function DashboardPage() {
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
          'Documentos do pedido': 'Order Documents',
          'na aba': 'in the',
          'do pedido': 'of the order',
          'Novo pedido do cliente': 'New order from customer',
          'ID do cliente': 'Customer ID',
          'Novo pedido': 'New order',
          'cliente': 'customer',
          'pedido': 'order',
          'cotação': 'quote',
          'proforma': 'proforma',
          'mensagem': 'message',
          'dúvida': 'question',
          'pergunta': 'question',
          'sobre o produto': 'about the product',
          'produto': 'product'
        };
        
        let translatedMessage = message;
        Object.entries(messageMappings).forEach(([portuguese, english]) => {
          translatedMessage = translatedMessage.replace(new RegExp(portuguese, 'gi'), english);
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

  // Lista de todos os status que devem aparecer no gráfico (sem Entregue, Enviado, Cancelado)
  const allOrderStatuses = [
    { key: 'aguardando_analise', label: t('aguardando_analise') },
    { key: 'aguardando_proforma', label: t('aguardando_proforma') },
    { key: 'proforma_disponivel', label: t('proforma_disponivel') },
    { key: 'em_producao', label: t('inProduction') },
    { key: 'em_carregamento', label: t('emCarregamento') },
    { key: 'viajando', label: t('viajando') },
    { key: 'processo_finalizado', label: t('processoFinalizado') },
  ]

  // Buscar dados do dashboard
  useEffect(() => {
    fetchDashboardData()
  }, [period])

  const fetchDashboardData = async () => {
    setLoading(true)
    setError(null)
    try {
      // Buscar dados principais do dashboard com período
      const dashboardRes = await fetch(`/api/dashboard/admin?period=${period}`)
      if (!dashboardRes.ok) {
        throw new Error(t('errorLoadingDashboard'))
      }
      const dashboardData = await dashboardRes.json()
      if (dashboardData.success) {
        setDashboardData(dashboardData.data)
      } else {
        throw new Error(dashboardData.error || t('errorLoadingData'))
      }

      // Buscar dados de resumo de notificações e chat
      const notificationsSummaryRes = await fetch("/api/dashboard/notifications-summary")
      if (notificationsSummaryRes.ok) {
        const notificationsSummaryData = await notificationsSummaryRes.json()
        if (notificationsSummaryData.success) {
          setNotificationsSummaryData(notificationsSummaryData.data)
        }
      }
    } catch (err: any) {
      setError(err.message || t('errorLoadingDashboard'))
      console.error("Erro ao buscar dados do dashboard:", err)
    } finally {
      setLoading(false)
    }
  }

  // Função para formatar valor monetário
  const formatCurrency = (value: number) => {
    if (!value) return "R$ 0,00"
    return new Intl.NumberFormat('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    }).format(value)
  }

  // Função para formatar data
  const formatDate = (dateString: string) => {
    if (!dateString) return "-"
    const date = new Date(dateString)
    return date.toLocaleDateString('pt-BR')
  }

  // Função para navegar para notificação
  const handleNotificationClick = (notification: any) => {
    if (notification.related_id) {
      if (notification.type === 'pedido') {
        window.location.href = `/admin/orders/${notification.related_id}`
      } else if (notification.type === 'cotacao') {
        window.location.href = `/admin/quotes`
      } else if (notification.type === 'chat_message') {
        window.location.href = `/admin/orders/${notification.related_id}`
      }
    }
  }

  // Função para navegar para mensagem de chat
  const handleChatMessageClick = (message: any) => {
    window.location.href = `/admin/orders/${message.order_id}`
  }

  // Função para navegar para dúvida de item
  const handleQuestionClick = (question: any) => {
    window.location.href = `/admin/orders/${question.order_id}`
  }

  // Função para renderizar badge de status usando o componente Padrão
  const renderStatusBadge = (status: string) => {
    return <PedidoStatusBadge status={status as any} statusFinalizado={undefined} />
  }

  if (loading) {
    return (
      <div className="container mx-auto p-4 md:p-6 space-y-8">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">{t('loadingDashboard')}</p>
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
            <button 
              onClick={fetchDashboardData} 
              className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-md hover:bg-primary/90"
            >
              {t('tryAgain')}
            </button>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 md:p-6 space-y-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <h1 className="text-2xl md:text-3xl font-bold">{t('dashboard')}</h1>

        <Tabs defaultValue="month" value={period} onValueChange={setPeriod}>
          <TabsList>
            <TabsTrigger value="week">{t('week')}</TabsTrigger>
            <TabsTrigger value="month">{t('month')}</TabsTrigger>
            <TabsTrigger value="quarter">{t('quarter')}</TabsTrigger>
            <TabsTrigger value="year">{t('year')}</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Cards de métricas principais */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <MetricCard 
          title={t('registeredProducts')} 
          value={dashboardData?.metrics?.totalProducts?.toString() || "0"} 
          change="+0%" 
          trend="neutral" 
          icon={Package} 
        />
        <MetricCard 
          title={t('orders')} 
          value={dashboardData?.metrics?.orders?.toString() || "0"} 
          change={`${dashboardData?.metrics?.ordersChange || 0}%`} 
          trend={dashboardData?.metrics?.ordersChange > 0 ? "up" : dashboardData?.metrics?.ordersChange < 0 ? "down" : "neutral"} 
          icon={ShoppingCart} 
        />
        <MetricCard 
          title={t('pendingQuotes')} 
          value={dashboardData?.metrics?.pendingQuotes?.toString() || "0"} 
          change={`${dashboardData?.metrics?.quotesChange || 0}%`} 
          trend={dashboardData?.metrics?.quotesChange > 0 ? "up" : dashboardData?.metrics?.quotesChange < 0 ? "down" : "neutral"} 
          icon={TrendingUp} 
        />
        <MetricCard 
          title={t('newClients')} 
          value={dashboardData?.metrics?.newClients?.toString() || "0"} 
          change="+0%" 
          trend="neutral" 
          icon={Users} 
        />
      </div>

      {/* Gráficos */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card>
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
                          {message.customer_name}: {message.message.substring(0, 30)}...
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
                          {question.customer_name}: {question.question.substring(0, 30)}...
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

        <Card>
          <CardHeader className="pb-0">
            <CardTitle>{t('orderStatus')}</CardTitle>
            <CardDescription>{t('orderStatusDistribution')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="flex flex-row items-center justify-between h-[320px]">
              {/* Legendas alinhadas à esquerda */}
              <div className="flex flex-col justify-center items-start min-w-[260px] gap-2">
                {allOrderStatuses.map((statusObj, index) => {
                  const found = dashboardData.orderStatusStats.find((s: any) => s.status_pedido === statusObj.key)
                  const count = found ? found.count : 0
                  const percentage = dashboardData.metrics.orders > 0 ? (count / dashboardData.metrics.orders) * 100 : 0
                  const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#F472B6']
                  const color = colors[index % colors.length]
                  return (
                    <div key={statusObj.key} className="flex items-center gap-2 w-full">
                      <div className="w-3 h-3 rounded-full" style={{ backgroundColor: color }} />
                      <span className="text-sm font-medium min-w-[140px]">{statusObj.label}</span>
                      <span className="text-sm text-muted-foreground min-w-[60px] text-right">
                        {count} ({percentage.toFixed(1)}%)
                      </span>
                    </div>
                  )
                })}
              </div>
              {/* Gráfico de pizza à direita */}
              <div className="flex flex-col items-center justify-center flex-1">
                <div className="relative w-48 h-48">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={allOrderStatuses.map((statusObj, index) => {
                    const found = dashboardData.orderStatusStats.find((s: any) => s.status_pedido === statusObj.key)
                    const count = found ? found.count : 0
                          const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#F472B6']
                          const color = colors[index % colors.length]
                          return {
                            name: statusObj.label,
                            value: count,
                            color: color
                          }
                        })}
                        cx="50%"
                        cy="50%"
                        innerRadius={30}
                        outerRadius={80}
                        paddingAngle={2}
                        dataKey="value"
                      >
                        {allOrderStatuses.map((statusObj, index) => {
                          const colors = ['#3B82F6', '#10B981', '#F59E0B', '#EF4444', '#8B5CF6', '#06B6D4', '#F472B6']
                          const color = colors[index % colors.length]
                          return <Cell key={`cell-${index}`} fill={color} />
                        })}
                      </Pie>
                      <Tooltip 
                        formatter={(value: any, name: any) => [
                          `${value} (${((value / dashboardData.metrics.orders) * 100).toFixed(1)}%)`,
                          name
                        ]}
                        labelStyle={{ color: '#374151' }}
                        contentStyle={{
                          backgroundColor: '#ffffff',
                          border: '1px solid #e5e7eb',
                          borderRadius: '8px',
                          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)'
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  {/* Total no centro */}
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <div className="text-center">
                      <p className="text-2xl font-bold">{dashboardData.metrics.orders}</p>
                      <p className="text-sm text-muted-foreground">{t('total')}</p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabelas */}
      <div className="grid grid-cols-1 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>{t('recentOrders')}</CardTitle>
            <CardDescription>{t('mostRecentOrders')}</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b">
                    <th className="text-left py-3 px-4 font-medium">{t('number')}</th>
                    <th className="text-left py-3 px-4 font-medium">{t('client')}</th>
                    <th className="text-left py-3 px-4 font-medium">{t('date')}</th>
                    <th className="text-left py-3 px-4 font-medium">{t('value')}</th>
                    <th className="text-left py-3 px-4 font-medium">{t('status')}</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboardData?.recentOrders?.map((order: any) => (
                    <tr key={order.id} className="border-b hover:bg-muted/50 cursor-pointer">
                      <td className="py-3 px-4">{order.numero}</td>
                      <td className="py-3 px-4">{order.cliente_nome || t('client')}</td>
                      <td className="py-3 px-4">{formatDate(order.data_pedido)}</td>
                      <td className="py-3 px-4">{formatCurrency(order.valor_total)}</td>
                      <td className="py-3 px-4">
                        {renderStatusBadge(order.status_pedido)}
                      </td>
                    </tr>
                  ))}
                  {(!dashboardData?.recentOrders || dashboardData.recentOrders.length === 0) && (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-muted-foreground">
                        {t('noOrdersFound')}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Modal de Notificações */}
      <NotificationsModal 
        isOpen={notificationsModalOpen}
        onClose={() => setNotificationsModalOpen(false)}
        debugData={notificationsSummaryData}
      />
    </div>
  )
}

// Componente de card de métrica
function MetricCard({ title, value, change, trend, icon: Icon, description }: MetricCardProps) {
  return (
    <Card>
      <CardContent className="p-6">
        <div className="flex items-center justify-between">
          <div className="flex flex-col gap-1">
            <p className="text-sm font-medium text-muted-foreground">{title}</p>
            <div className="flex items-baseline gap-2">
              <p className="text-2xl font-bold">{value}</p>
              <div
                className={`flex items-center text-xs font-medium ${
                  trend === "up" ? "text-emerald-500" : trend === "down" ? "text-rose-500" : "text-muted-foreground"
                }`}
              >
                {trend === "up" ? (
                  <ArrowUpRight className="h-3 w-3 mr-1 rotate-0" />
                ) : trend === "down" ? (
                  <ArrowDownRight className="h-3 w-3 mr-1" />
                ) : null}
                {change}
              </div>
            </div>
            {description && <p className="text-xs text-muted-foreground">{description}</p>}
          </div>
          <div className="rounded-full bg-primary/10 p-3">
            <Icon className="h-5 w-5 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  )
}


