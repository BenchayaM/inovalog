import { useState, useEffect } from "react";
import { X, Bell, MessageSquare, HelpCircle, Package, FileText, Eye, Reply, Filter, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useTranslation } from "@/lib/TranslationProvider";

interface Notification {
  id: number;
  type: string;
  message: string;
  created_at: string;
  read: 0 | 1;
  related_id?: number;
}

interface ChatMessage {
  id: number;
  order_id: number;
  sender_type: string;
  message: string;
  created_at: string;
  order_number: string;
  customer_name: string;
}

interface ItemQuestion {
  id: number;
  order_id: number;
  item_id: number;
  question: string;
  sender_type: string;
  created_at: string;
  order_number: string;
  customer_name: string;
  item_description: string;
}

interface NotificationsModalProps {
  isOpen: boolean;
  onClose: () => void;
  debugData?: any;
}

export default function NotificationsModal({ isOpen, onClose, debugData }: NotificationsModalProps) {
  const { t, currentLanguage } = useTranslation();
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [itemQuestions, setItemQuestions] = useState<ItemQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'notifications' | 'chat' | 'questions'>('notifications');
  const [filter, setFilter] = useState<'all' | 'unread' | 'read' | 'responded'>('all');
  const [deleting, setDeleting] = useState(false);

  // Função para traduzir mensagens de notificação
  const translateNotificationMessage = (message: string) => {
    try {
      // Verificar se a mensagem é um JSON com chave de tradução
      const parsed = JSON.parse(message);
      if (parsed.key) {
        // Substituir parâmetros na tradução
        let translatedMessage = t(parsed.key);
        if (parsed.params) {
          Object.entries(parsed.params).forEach(([key, value]) => {
            translatedMessage = translatedMessage.replace(`{${key}}`, String(value));
          });
        }
        return translatedMessage;
      }
    } catch (e) {
      // Se não for JSON válido, retornar a mensagem original
    }
    return message;
  };

  useEffect(() => {
    if (isOpen) {
      fetchAllNotifications();
    }
  }, [isOpen]);

  const fetchAllNotifications = async () => {
    setLoading(true);
    try {
      const response = await fetch('/api/dashboard/notifications-summary');
      const data = await response.json();
      
      if (data.success) {
        setNotifications(data.data.notifications || []);
        setChatMessages(data.data.chatMessages || []);
        setItemQuestions(data.data.itemQuestions || []);
      }
    } catch (error) {
      console.error('Erro ao buscar notificações:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleNotificationClick = async (notification: Notification) => {
    try {
      // Marcar como lida
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: notification.id }),
      });

      // Redirecionar baseado no tipo
      if (notification.related_id) {
        if (notification.type === 'pedido') {
          window.location.href = `/admin/orders/${notification.related_id}`;
        } else if (notification.type === 'cotacao') {
          window.location.href = `/admin/quotes`;
        }
      }
      
      onClose();
    } catch (error) {
      console.error('Erro ao processar notificação:', error);
    }
  };

  const handleChatMessageClick = (message: ChatMessage) => {
    window.location.href = `/admin/orders/${message.order_id}`;
    onClose();
  };

  const handleQuestionClick = (question: ItemQuestion) => {
    window.location.href = `/admin/orders/${question.order_id}`;
    onClose();
  };

  const handleDeleteReadNotifications = async () => {
    if (!confirm('Tem certeza que deseja apagar todas as notificações lidas?')) return;
    
    setDeleting(true);
    try {
      const response = await fetch('/api/notifications/delete-read', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });
      
      if (response.ok) {
        // Recarregar notificações
        await fetchAllNotifications();
      }
    } catch (error) {
      console.error('Erro ao apagar notificações:', error);
    } finally {
      setDeleting(false);
    }
  };

  const handleDeleteRespondedNotifications = async () => {
    if (!confirm('Tem certeza que deseja apagar todas as notificações respondidas?')) return;
    
    setDeleting(true);
    try {
      const response = await fetch('/api/notifications/delete-responded', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
      });
      
      if (response.ok) {
        // Recarregar notificações
        await fetchAllNotifications();
      }
    } catch (error) {
      console.error('Erro ao apagar notificações:', error);
    } finally {
      setDeleting(false);
    }
  };

  // Filtrar notificações baseado no filtro selecionado
  const getFilteredNotifications = () => {
    switch (filter) {
      case 'unread':
        return notifications.filter(n => !n.read);
      case 'read':
        return notifications.filter(n => n.read);
      case 'responded':
        return notifications.filter(n => n.read && n.type !== 'pedido'); // Assumindo que respondidas são as lidas que não são pedidos
      default:
        return notifications;
    }
  };

  const filteredNotifications = getFilteredNotifications();

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'pedido':
        return <Package className="h-4 w-4 text-green-600" />;
      case 'cotacao':
        return <FileText className="h-4 w-4 text-orange-600" />;
      case 'proforma':
        return <FileText className="h-4 w-4 text-purple-600" />;
      default:
        return <Bell className="h-4 w-4 text-blue-600" />;
    }
  };

     const getNotificationTypeLabel = (type: string) => {
     switch (type) {
       case 'pedido':
         return t('newOrder');
       case 'cotacao':
         return t('newQuote');
       case 'proforma':
         return t('proformaGenerated');
       default:
         return type;
     }
   };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl max-h-[80vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-6 border-b">
          <div>
                         <h2 className="text-xl font-semibold">{t('allNotifications')}</h2>
            <p className="text-sm text-muted-foreground">
                             {notifications.length + chatMessages.length + itemQuestions.length} {t('activitiesFound')}
              {debugData?.counts?.totalNotifications && (
                <span className="ml-2 text-xs text-blue-600">
                                     ({t('totalInDatabase')}: {debugData.counts.totalNotifications})
                </span>
              )}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Filtros e Ações */}
        {activeTab === 'notifications' && (
          <div className="border-b bg-gray-50 p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                  <Filter className="h-4 w-4 text-muted-foreground" />
                  <span className="text-sm font-medium">{t('filter')}:</span>
                  <Select value={filter} onValueChange={(value: any) => setFilter(value)}>
                    <SelectTrigger className="w-40">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">{t('all')}</SelectItem>
                      <SelectItem value="unread">{t('unread')}</SelectItem>
                      <SelectItem value="read">{t('read')}</SelectItem>
                      <SelectItem value="responded">{t('responded')}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <span className="text-sm text-muted-foreground">
                                     {filteredNotifications.length} {t('of')} {notifications.length} {t('notifications')}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleDeleteReadNotifications}
                  disabled={deleting}
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  {t('deleteRead')}
                </Button>
                <Button 
                  variant="outline" 
                  size="sm" 
                  onClick={handleDeleteRespondedNotifications}
                  disabled={deleting}
                >
                  <Trash2 className="h-4 w-4 mr-1" />
                  {t('deleteResponded')}
                </Button>
              </div>
            </div>
          </div>
        )}

        {/* Tabs */}
        <div className="border-b">
          <div className="flex">
            <button
              onClick={() => setActiveTab('notifications')}
              className={`px-6 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'notifications'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-muted-foreground hover:text-gray-700'
              }`}
            >
              <Bell className="h-4 w-4 inline mr-2" />
              {t('notifications')} ({notifications.length})
            </button>
            <button
              onClick={() => setActiveTab('chat')}
              className={`px-6 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'chat'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-muted-foreground hover:text-gray-700'
              }`}
            >
              <MessageSquare className="h-4 w-4 inline mr-2" />
              {t('chat')} ({chatMessages.length})
            </button>
            <button
              onClick={() => setActiveTab('questions')}
              className={`px-6 py-3 text-sm font-medium border-b-2 ${
                activeTab === 'questions'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-muted-foreground hover:text-gray-700'
              }`}
            >
              <HelpCircle className="h-4 w-4 inline mr-2" />
              {t('questions')} ({itemQuestions.length})
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="overflow-y-auto max-h-[60vh]">
          {loading ? (
            <div className="p-8 text-center">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
                             <p className="mt-2 text-muted-foreground">{t('loadingNotifications')}</p>
            </div>
          ) : (
            <div className="p-6">
                             {activeTab === 'notifications' && (
                 <div className="space-y-3">
                   {filteredNotifications.length === 0 ? (
                     <div className="text-center py-8 text-muted-foreground">
                       <Bell className="h-12 w-12 mx-auto mb-2 opacity-50" />
                                               <p>{t('noNotificationsFoundForFilter')}</p>
                     </div>
                   ) : (
                     filteredNotifications.map((notification) => (
                      <div
                        key={notification.id}
                        className={`p-4 rounded-lg border cursor-pointer hover:bg-gray-50 transition-colors ${
                          !notification.read ? 'bg-blue-50 border-blue-200' : 'bg-white border-gray-200'
                        }`}
                        onClick={() => handleNotificationClick(notification)}
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0 mt-1">
                            {getNotificationIcon(notification.type)}
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-medium text-sm">
                                {getNotificationTypeLabel(notification.type)}
                              </span>
                              {!notification.read && (
                                                                 <Badge variant="secondary" className="text-xs">
                                   {t('unread')}
                                 </Badge>
                              )}
                            </div>
                            <p className="text-sm text-gray-600 mb-2">{translateNotificationMessage(notification.message)}</p>
                                                         <p className="text-xs text-gray-400">
                               {new Date(notification.created_at).toLocaleString(currentLanguage === 'pt-BR' ? 'pt-BR' : 'en-US')}
                             </p>
                          </div>
                          <div className="flex-shrink-0">
                            <Button variant="ghost" size="sm">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'chat' && (
                <div className="space-y-3">
                  {chatMessages.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <MessageSquare className="h-12 w-12 mx-auto mb-2 opacity-50" />
                                             <p>{t('noChatMessagesFound')}</p>
                    </div>
                  ) : (
                    chatMessages.map((message) => (
                      <div
                        key={message.id}
                        className="p-4 rounded-lg border bg-green-50 border-green-200 cursor-pointer hover:bg-green-100 transition-colors"
                        onClick={() => handleChatMessageClick(message)}
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0 mt-1">
                            <MessageSquare className="h-4 w-4 text-green-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-medium text-sm">
                                {message.customer_name}
                              </span>
                              <span className="text-xs text-gray-500">
                                                                 {t('orders')}: {message.order_number}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 mb-2">
                              {message.message.length > 100 
                                ? message.message.substring(0, 100) + '...' 
                                : message.message
                              }
                            </p>
                                                         <p className="text-xs text-gray-400">
                               {new Date(message.created_at).toLocaleString(currentLanguage === 'pt-BR' ? 'pt-BR' : 'en-US')}
                             </p>
                          </div>
                          <div className="flex-shrink-0">
                            <Button variant="ghost" size="sm">
                              <Reply className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'questions' && (
                <div className="space-y-3">
                  {itemQuestions.length === 0 ? (
                    <div className="text-center py-8 text-muted-foreground">
                      <HelpCircle className="h-12 w-12 mx-auto mb-2 opacity-50" />
                                             <p>{t('noQuestionsFound')}</p>
                    </div>
                  ) : (
                    itemQuestions.map((question) => (
                      <div
                        key={question.id}
                        className="p-4 rounded-lg border bg-orange-50 border-orange-200 cursor-pointer hover:bg-orange-100 transition-colors"
                        onClick={() => handleQuestionClick(question)}
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0 mt-1">
                            <HelpCircle className="h-4 w-4 text-orange-600" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-medium text-sm">
                                {question.customer_name}
                              </span>
                              <span className="text-xs text-gray-500">
                                                                 {t('orders')}: {question.order_number}
                              </span>
                            </div>
                            <p className="text-sm text-gray-600 mb-1">
                                                             <strong>{t('item')}:</strong> {question.item_description}
                            </p>
                            <p className="text-sm text-gray-600 mb-2">
                                                             <strong>{t('question')}:</strong> {question.question.length > 80 
                                ? question.question.substring(0, 80) + '...' 
                                : question.question
                              }
                            </p>
                                                         <p className="text-xs text-gray-400">
                               {new Date(question.created_at).toLocaleString(currentLanguage === 'pt-BR' ? 'pt-BR' : 'en-US')}
                             </p>
                          </div>
                          <div className="flex-shrink-0">
                            <Button variant="ghost" size="sm">
                              <Reply className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t p-4 bg-gray-50">
          <div className="flex justify-between items-center">
            <div className="text-sm text-muted-foreground">
                             {t('clickAnyItemToViewDetails')}
            </div>
            <Button variant="outline" onClick={onClose}>
                             {t('close')}
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
} 