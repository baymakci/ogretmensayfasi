import React, { useEffect, useRef, useState } from 'react';
import {
  Bot,
  Loader2,
  MessageSquare,
  RotateCcw,
  Send,
  X,
} from 'lucide-react';

const N8N_CHAT_WEBHOOK_URL =
  'https://baymakci.app.n8n.cloud/webhook/96318c96-a0b6-47be-800a-a8fac5502347/chat';

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  isError?: boolean;
}

function createSessionId(): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `session-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
}

const INITIAL_MESSAGES: ChatMessage[] = [
  {
    id: 'init-1',
    role: 'assistant',
    text: 'Merhaba! Ben ajanım.',
  },
];

function extractAgentReply(payload: unknown): string {
  if (typeof payload === 'string') return payload;
  if (Array.isArray(payload) && payload.length > 0) {
    return extractAgentReply(payload[0]);
  }
  if (payload && typeof payload === 'object') {
    const obj = payload as Record<string, unknown>;
    const candidate =
      obj.output ?? obj.text ?? obj.response ?? obj.message ?? obj.answer;
    if (typeof candidate === 'string' && candidate.trim()) {
      return candidate;
    }
    if (obj.data) {
      return extractAgentReply(obj.data);
    }
  }
  return 'Yanıt alındı ancak metin çözümlenemedi.';
}

export const ChatbotWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [sessionId, setSessionId] = useState<string>(() => createSessionId());
  const [messages, setMessages] = useState<ChatMessage[]>(INITIAL_MESSAGES);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      inputRef.current?.focus();
    }
  }, [isOpen, messages, isSending]);

  const handleResetChat = () => {
    if (isSending) return;
    setSessionId(createSessionId());
    setMessages(INITIAL_MESSAGES);
    setInput('');
  };

  const sendMessage = async (textToSend?: string) => {
    const trimmed = (textToSend ?? input).trim();
    if (!trimmed || isSending) return;

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };

    setMessages((prev) => [...prev, userMsg]);
    if (!textToSend) {
      setInput('');
    }
    setIsSending(true);

    try {
      const response = await fetch(N8N_CHAT_WEBHOOK_URL, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          action: 'sendMessage',
          sessionId,
          chatInput: trimmed,
        }),
      });

      if (!response.ok) {
        throw new Error(`Sunucu yanıt hatası (${response.status})`);
      }

      const contentType = response.headers.get('content-type') ?? '';
      const data: unknown = contentType.includes('application/json')
        ? await response.json()
        : await response.text();

      const replyText = extractAgentReply(data);
      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          role: 'assistant',
          text: replyText,
        },
      ]);
    } catch (error) {
      const errMsg =
        error instanceof Error
          ? error.message
          : 'Ajan ile bağlantı kurulurken bir hata oluştu.';
      setMessages((prev) => [
        ...prev,
        {
          id: `err-${Date.now()}`,
          role: 'assistant',
          text: `Bağlantı hatası: ${errMsg}. Lütfen tekrar deneyin.`,
          isError: true,
        },
      ]);
    } finally {
      setIsSending(false);
    }
  };

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void sendMessage();
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      void sendMessage();
    }
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 flex flex-col items-end gap-3">
      {isOpen && (
        <section
          aria-label="Sohbet Asistanı"
          className="w-[calc(100vw-2.5rem)] sm:w-[380px] h-[500px] max-h-[calc(100vh-6rem)] bg-white border border-slate-200 rounded-xl shadow-xl flex flex-col overflow-hidden"
        >
          {/* Chat Header */}
          <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 text-white" />
              </div>
              <div className="min-w-0">
                <h2 className="text-sm font-semibold leading-tight truncate">
                  Ders Ajanı
                </h2>
                <p className="text-[11px] text-slate-300 truncate">
                  Çevrimiçi yardımcı
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={handleResetChat}
                disabled={isSending}
                title="Yeni sohbet başlat"
                aria-label="Yeni sohbet başlat"
                className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors disabled:opacity-50"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Sohbeti kapat"
                aria-label="Sohbeti kapat"
                className="p-1.5 text-slate-300 hover:text-white hover:bg-slate-800 rounded-lg transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Messages List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <div
                  key={msg.id}
                  className={`flex ${isUser ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[85%] px-3.5 py-2.5 rounded-xl text-sm leading-relaxed whitespace-pre-wrap break-words ${
                      isUser
                        ? 'bg-blue-700 text-white rounded-br-xs'
                        : msg.isError
                        ? 'bg-red-50 border border-red-200 text-red-800 rounded-bl-xs'
                        : 'bg-white border border-slate-200 text-slate-800 rounded-bl-xs'
                    }`}
                  >
                    {msg.text}
                  </div>
                </div>
              );
            })}

            {isSending && (
              <div className="flex justify-start">
                <div className="px-3.5 py-2.5 rounded-xl rounded-bl-xs bg-white border border-slate-200 text-xs text-slate-500 inline-flex items-center gap-2">
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-blue-700" />
                  <span>Yanıt hazırlanıyor...</span>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <form
            onSubmit={handleFormSubmit}
            className="p-3 border-t border-slate-200 bg-white flex items-end gap-2 shrink-0"
          >
            <textarea
              ref={inputRef}
              rows={1}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Mesajınızı yazın..."
              aria-label="Mesajınızı yazın"
              disabled={isSending}
              className="flex-1 min-h-[38px] max-h-24 px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 placeholder:text-slate-400 resize-none focus:outline-none focus:ring-2 focus:ring-blue-600 focus:bg-white disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isSending || !input.trim()}
              aria-label="Mesaj gönder"
              className="h-[38px] w-[38px] inline-flex items-center justify-center rounded-lg bg-blue-700 hover:bg-blue-800 text-white transition-colors shrink-0 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </section>
      )}

      {/* Floating Bottom-Right Launcher Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? 'Sohbeti kapat' : 'Sohbet asistanını aç'}
        className="h-12 px-4 rounded-xl bg-blue-700 hover:bg-blue-800 text-white shadow-lg border border-blue-800/20 inline-flex items-center gap-2.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-blue-700"
      >
        {isOpen ? (
          <>
            <X className="w-5 h-5 shrink-0" />
            <span>Kapat</span>
          </>
        ) : (
          <>
            <MessageSquare className="w-5 h-5 shrink-0" />
            <span>Sohbet</span>
          </>
        )}
      </button>
    </div>
  );
};
