import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";

interface OrderChatProps {
  orderId: string | number;
  userType: string;
}

interface ChatMessage {
  id?: number;
  sender_type: string;
  message: string;
  created_at?: string;
}

export default function OrderChat({ orderId, userType }: OrderChatProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const chatContainerRef = useRef<HTMLDivElement | null>(null);

  // Função para buscar mensagens
  async function fetchMessages() {
    const res = await fetch(`/api/orders/${orderId}/chat`);
    const data = await res.json();
    setMessages(data.data || []);
  }

  // Buscar mensagens ao carregar o componente
  useEffect(() => {
    fetchMessages();
  }, [orderId]);

  function handleChatClick() {
    // Atualizar mensagens ao clicar no chat
    fetchMessages();
  }

  useEffect(() => {
    if (messagesEndRef.current) {
      messagesEndRef.current.scrollIntoView({ behavior: "auto" });
    }
  }, [messages]);

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!input.trim()) return;
    setLoading(true);
    
    // Normalizar o tipo de usuário para envio
    const normalizedSenderType = userType === 'client' ? 'cliente' : userType;
    
    await fetch(`/api/orders/${orderId}/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ message: input, sender_type: normalizedSenderType }),
    });
    setInput("");
    setLoading(false);
    
    // Atualiza mensagens imediatamente
    await fetchMessages();
    
    setTimeout(() => {
      if (messagesEndRef.current) {
        messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
      }
    }, 100);
  }

  // Função para lidar com teclas pressionadas no input
  function handleKeyPress(e: React.KeyboardEvent) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!input.trim()) return;
      sendMessage(e as any);
    }
  }

  return (
    <div className="border rounded-lg p-4 bg-white w-full">
      <div
        ref={chatContainerRef}
        className="h-64 overflow-y-auto bg-gray-50 p-2 rounded mb-2 cursor-pointer"
        onClick={handleChatClick}
        title="Clique para atualizar mensagens"
      >
        {messages.length === 0 && <div className="text-gray-400 text-center mt-8">Nenhuma mensagem ainda.</div>}
        {messages.map((msg, idx) => {
          // Normalizar os tipos para comparação
          const normalizedUserType = userType === 'client' ? 'cliente' : userType;
          const isOwnMessage = msg.sender_type === normalizedUserType;
          
          return (
            <div key={msg.id || idx} className={`mb-2 flex ${isOwnMessage ? 'justify-end' : 'justify-start'}`} >
              <div className={`px-3 py-2 rounded-lg max-w-xs ${isOwnMessage ? 'bg-blue-100 text-blue-900' : 'bg-gray-200 text-gray-800'}`}>
                <div className="text-xs font-semibold mb-1">{msg.sender_type === 'admin' ? 'Administrador' : 'Cliente'}</div>
                <div>{msg.message}</div>
                <div className="text-[10px] text-gray-500 mt-1">{msg.created_at ? new Date(msg.created_at).toLocaleString() : ''}</div>
              </div>
            </div>
          );
        })}
        <div ref={messagesEndRef} />
      </div>
      <form className="flex gap-2" onSubmit={sendMessage}>
        <input
          className="flex-1 border rounded px-2 py-1"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyPress={handleKeyPress}
          placeholder="Digite sua mensagem... (Enter para enviar)"
          disabled={loading}
        />
        <Button type="submit" disabled={loading || !input.trim()}>
          Enviar
        </Button>
      </form>
    </div>
  );
} 