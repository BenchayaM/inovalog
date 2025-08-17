import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Bell, MessageSquare, Package, FileText } from "lucide-react";
import { useTranslation } from "@/lib/TranslationProvider";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { Badge } from "@/components/ui/badge";
import QuoteChatModal from "@/components/QuoteChatModal";

interface Notification {
  id: number;
  type: string;
  message: string;
  created_at: string;
  read: 0 | 1;
  related_id?: number;
}

export function NotificationsDropdown({ userType }: { userType: string }) {
  const router = useRouter();
  const { t, currentLanguage } = useTranslation();
  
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
          'produto': 'product',
          'Nova cotação do cliente': 'New quote from customer',
          'Nova mensagem de chat do cliente': 'New chat message from customer',
          'Nova dúvida sobre produto': 'New question about product',
          'ID': 'ID'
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
  
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [hasInitialized, setHasInitialized] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [userId, setUserId] = useState<number | null>(null);

  // Determinar user_id baseado no userType
  useEffect(() => {
    if (userType === "admin") {
      setUserId(1); // Admin sempre tem ID 1
    } else {
      // Para clientes, tentar buscar do localStorage ou usar um ID padrão
      const storedUserId = localStorage.getItem('user_id');
      if (storedUserId) {
        setUserId(parseInt(storedUserId));
      } else {
        // Se não encontrar, usar um ID padrão para clientes (pode ser ajustado)
        setUserId(17); // ID do cliente de teste
      }
    }
  }, [userType]);
  
  // Estado para o modal de chat
  const [chatModal, setChatModal] = useState<{
    open: boolean;
    quoteId: number | null;
    quoteNumber: string | null;
  }>({
    open: false,
    quoteId: null,
    quoteNumber: null,
  });



  // Buscar notificações
  const fetchNotifications = async () => {
    if (!userId) {
      console.log("Debug: User ID não disponível, não buscando notificações");
      return;
    }

    try {
      console.log("Debug: Buscando notificações para user_id:", userId)
      const response = await fetch(`/api/notifications?user_id=${userId}`)
      const data = await response.json()
      
      console.log("Debug: Resposta da API de notificações:", data)
      
      if (data.success) {
        setNotifications(data.data || [])
        setUnreadCount(data.data?.filter((n: any) => !n.read).length || 0)
        console.log("Debug: Notificações carregadas:", data.data?.length || 0)
        console.log("Debug: Não lidas:", data.data?.filter((n: any) => !n.read).length || 0)
      }
    } catch (error) {
      console.error("Erro ao buscar notificações:", error)
    }
  }



  // Buscar notificações quando userId estiver disponível
  useEffect(() => {
    if (userId) {
      console.log("Debug: User ID disponível, buscando notificações iniciais");
      fetchNotifications();
    }
  }, [userId]);

  // Buscar notificações apenas ao abrir o sininho
  useEffect(() => {
    if (open && userId) {
      console.log("Debug: Dropdown aberto, buscando notificações");
      fetchNotifications();
    }
  }, [open, userId]);

  // Buscar notificações quando mudar de página
  useEffect(() => {
    if (userId) {
      console.log("Debug: Página mudou, buscando notificações");
      fetchNotifications();
    }
  }, [typeof window !== 'undefined' ? window.location.pathname : '', userId]);

  // Buscar notificações quando o usuário fizer alguma ação (focus na janela)
  useEffect(() => {
    const handleWindowFocus = () => {
      if (userId) {
        console.log("Debug: Janela focada, buscando notificações");
        fetchNotifications();
      }
    };

    window.addEventListener('focus', handleWindowFocus);
    return () => window.removeEventListener('focus', handleWindowFocus);
  }, [userId]);

  // Expor função global para buscar notificações (pode ser chamada de outros componentes)
  useEffect(() => {
    (window as any).refreshNotifications = fetchNotifications;
    return () => {
      delete (window as any).refreshNotifications;
    };
  }, [userId]);

  const handleNotificationClick = async (notification: any) => {
    try {
      // Marcar como lida
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: notification.id }),
      });

      // Redirecionar baseado no tipo
      if (notification.type === "chat_message") {
        // Para mensagens de chat, abrir o modal diretamente
        if (notification.related_id) {
          // Verificar se é uma cotação ou pedido baseado na mensagem
          if (notification.message.includes("cotação")) {
            // Abrir chat da cotação
            setChatModal({
              open: true,
              quoteId: notification.related_id,
              quoteNumber: `COT-${new Date().getFullYear()}-${notification.related_id.toString().padStart(5, '0')}`
            });
          } else if (notification.message.includes("pedido")) {
            // Para pedidos, redirecionar para a página do pedido
            if (userType === "admin") {
              router.push(`/admin/orders/${notification.related_id}`);
            } else {
              router.push(`/orders/${notification.related_id}`);
            }
          }
        }
      } else if (notification.type === "pedido") {
        if (userType === "admin") {
          router.push(`/admin/orders/${notification.related_id}`);
        } else {
          router.push(`/orders/${notification.related_id}`);
        }
      } else if (notification.type === "cotacao") {
        if (userType === "admin") {
          router.push(`/admin/quotes`);
        } else {
          router.push(`/quotes`);
        }
      } else if (notification.type === "proforma") {
        router.push(`/orders/${notification.related_id}`);
      }

      // Fechar dropdown
      setOpen(false);
      
      // Recarregar notificações (removido para evitar polling)
      // fetchNotifications();
    } catch (error) {
      console.error("Erro ao processar notificação:", error);
    }
  };

  return (
    <>
      <DropdownMenu open={open} onOpenChange={(newOpen) => {
        console.log("Debug: onOpenChange chamado, newOpen:", newOpen);
        setOpen(newOpen);
      }}>
        <DropdownMenuTrigger asChild>
          <button className="relative p-2 rounded-full hover:bg-muted focus:outline-none">
            <Bell className="h-6 w-6" />
            {unreadCount > 0 && (
              <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full px-1.5 py-0.5">
                {unreadCount}
              </span>
            )}
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80 max-h-96 overflow-y-auto">
          <DropdownMenuLabel>{t('notifications')}</DropdownMenuLabel>
          <DropdownMenuSeparator />
          {loading ? (
            <div className="p-4 text-center text-muted-foreground text-sm">{t('loading')}</div>
          ) : notifications.length === 0 ? (
            <div className="p-4 text-center text-muted-foreground text-sm">{t('noUnreadNotifications')}</div>
          ) : (
            notifications.map((notification: any) => (
                      <div
                        key={notification.id}
                        className={`p-3 border-b last:border-b-0 cursor-pointer hover:bg-gray-50 ${
                          !notification.read ? 'bg-blue-50' : ''
                        }`}
                        onClick={() => handleNotificationClick(notification)}
                      >
                        <div className="flex items-start gap-3">
                          <div className="flex-shrink-0">
                            {notification.type === 'chat_message' ? (
                              <MessageSquare className="h-5 w-5 text-blue-600" />
                            ) : notification.type === 'pedido' ? (
                              <Package className="h-5 w-5 text-green-600" />
                            ) : notification.type === 'cotacao' ? (
                              <FileText className="h-5 w-5 text-orange-600" />
                            ) : notification.type === 'proforma' ? (
                              <FileText className="h-5 w-5 text-purple-600" />
                            ) : (
                              <Bell className="h-5 w-5 text-gray-600" />
                            )}
                          </div>
                          <div className="flex-1 min-w-0">
                            <p className="text-sm font-medium text-gray-900">
                                                             {notification.type === 'pedido' ? t('newOrder') :
                               notification.type === 'cotacao' ? t('newQuote') :
                               notification.type === 'proforma' ? t('proformaGenerated') :
                               notification.type === 'chat_message' ? t('newMessage') :
                               notification.type}
                            </p>
                            <p className="text-sm text-gray-600 mt-1">
                              {translateNotificationMessage(notification.message)}
                            </p>
                            <p className="text-xs text-gray-400 mt-1">
                              {new Date(notification.created_at).toLocaleString(currentLanguage === 'pt-BR' ? 'pt-BR' : 'en-US')}
                            </p>
                          </div>
                          {!notification.read && (
                            <div className="flex-shrink-0">
                              <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                            </div>
                          )}
                        </div>
                      </div>
                    ))
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Modal de Chat */}
      {chatModal.open && chatModal.quoteId && (
        <QuoteChatModal
          isOpen={chatModal.open}
          onClose={() => setChatModal({ open: false, quoteId: null, quoteNumber: null })}
          quoteId={chatModal.quoteId}
          quoteNumber={chatModal.quoteNumber}
        />
      )}
    </>
  );
} 