import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Bot, X, Send, MessageCircle, Sparkles } from 'lucide-react';
import { apiRequest } from '@/lib/api';
import { localAiAnswer, AI_SUGGESTIONS, type AiMessage } from '@/lib/aiAssistant';
import { useLanguage } from '@/lib/i18n';
import VoiceInputButton from '@/components/VoiceInputButton';

export default function AiChatWidget() {
  const { lang } = useLanguage();
  const [open, setOpen] = useState(false);
  const [compact, setCompact] = useState(false);
  const [hovered, setHovered] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Shrink the floating button on scroll down; expand it on scroll up or hover.
  useEffect(() => {
    let lastY = window.scrollY;
    const onScroll = () => {
      const y = window.scrollY;
      if (y < 80) setCompact(false);
      else if (y > lastY + 4) setCompact(true);
      else if (y < lastY - 4) setCompact(false);
      lastY = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const expanded = !compact || hovered;

  useEffect(() => {
    const handler = () => setOpen(true);
    window.addEventListener('open-ai-chat', handler);
    return () => window.removeEventListener('open-ai-chat', handler);
  }, []);

  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<AiMessage[]>([
    {
      role: 'assistant',
      content:
        'Namaste! I am KrishiMitra AI. Ask me anything about crops, flowers, herbs, sowing seasons, soil, fertilizers, pests, diseases, organic farming, harvesting or storage - in English, Hindi or Marathi.',
    },
  ]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages, open]);

  const send = async (text?: string) => {
    const question = (text ?? input).trim();
    if (!question || busy) return;
    setInput('');
    const next: AiMessage[] = [...messages, { role: 'user', content: question }];
    setMessages(next);
    setBusy(true);
    try {
      let reply: string | null = null;
      try {
        const data = await apiRequest<{ reply?: string | null }>('/ai-assistant', {
          method: 'POST',
          body: JSON.stringify({ messages: next.slice(-10) }),
        });
        if (data && typeof data.reply === 'string') reply = data.reply;
      } catch {
        reply = null;
      }
      if (!reply) reply = localAiAnswer(question, next.slice(0, -1));
      setMessages([...next, { role: 'assistant', content: reply }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      {/* Floating button */}
      <AnimatePresence mode="wait">
        {!open && (
          <motion.button
            initial={{ opacity: 0, scale: 0.7 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 0.7 }}
            transition={{ duration: 0.25, ease: 'easeOut' }}
            onClick={() => setOpen(true)}
            onMouseEnter={() => setHovered(true)}
            onMouseLeave={() => setHovered(false)}
            onFocus={() => setHovered(true)}
            onBlur={() => setHovered(false)}
            aria-label="Open AI farming assistant"
            className={`fixed bottom-5 right-5 z-50 flex items-center gap-2 rounded-full bg-primary-900 text-white shadow-card-hover hover:bg-primary-800 transition-all duration-300 ${
              expanded ? 'pl-4 pr-5 py-3.5' : 'p-3.5'
            }`}
          >
            <span className="relative">
              <Bot className="w-6 h-6" />
              <span className="absolute -top-1 -right-1 w-2.5 h-2.5 rounded-full bg-accent-400 animate-pulse-soft" />
            </span>
            {expanded && (
              <span className="text-sm font-semibold hidden sm:inline whitespace-nowrap">Ask KrishiMitra AI</span>
            )}
          </motion.button>
        )}
      </AnimatePresence>

      {/* Chat panel */}
      <AnimatePresence mode="wait">
        {open && (
          <motion.div
            initial={{ opacity: 0, y: 32, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.95 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="fixed bottom-5 right-5 z-50 w-[calc(100vw-2.5rem)] sm:w-96 rounded-2xl bg-white shadow-card-hover border border-gray-100 overflow-hidden flex flex-col"
            style={{ maxHeight: 'min(600px, calc(100vh - 5rem))' }}
            role="dialog"
            aria-label="KrishiMitra AI assistant chat"
          >
            {/* Header */}
            <div className="bg-primary-900 text-white px-4 py-3.5 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-3">
                <span className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center">
                  <Bot className="w-5 h-5 text-accent-400" />
                </span>
                <div>
                  <div className="text-sm font-semibold flex items-center gap-1.5">
                    KrishiMitra AI <Sparkles className="w-3.5 h-3.5 text-accent-400" />
                  </div>
                  <div className="text-[11px] text-primary-100">Your farming question, answered instantly</div>
                </div>
              </div>
              <button
                onClick={() => setOpen(false)}
                aria-label="Close chat"
                className="w-8 h-8 rounded-full hover:bg-white/10 flex items-center justify-center transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Messages */}
            <div ref={scrollRef} className="flex-1 overflow-y-auto px-4 py-4 space-y-3 bg-cream/60">
              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-2.5 text-sm leading-relaxed whitespace-pre-line ${
                      m.role === 'user'
                        ? 'bg-primary-900 text-white rounded-br-md'
                        : 'bg-white border border-gray-100 text-ink rounded-bl-md shadow-sm'
                    }`}
                  >
                    {m.content}
                  </div>
                </div>
              ))}
              {busy && (
                <div className="flex justify-start">
                  <div className="bg-white border border-gray-100 rounded-2xl rounded-bl-md px-4 py-3 flex gap-1.5">
                    {[0, 1, 2].map((d) => (
                      <span
                        key={d}
                        className="w-2 h-2 rounded-full bg-primary-400 animate-bounce"
                        style={{ animationDelay: `${d * 0.15}s` }}
                      />
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Suggestions */}
            {messages.length <= 3 && (
              <div className="px-4 pb-2 flex gap-2 flex-wrap shrink-0 bg-cream/60">
                {AI_SUGGESTIONS.map((s) => (
                  <button
                    key={s}
                    onClick={() => send(s)}
                    className="text-xs rounded-full border border-primary-200 bg-white px-3 py-1.5 text-primary-900 hover:bg-primary-50 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            )}

            {/* Input */}
            <form
              onSubmit={(e) => { e.preventDefault(); send(); }}
              className="p-3 border-t border-gray-100 bg-white flex items-center gap-2 shrink-0"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask about crops, soil, diseases..."
                aria-label="Type your question"
                className="flex-1 rounded-xl border border-gray-200 px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-primary-600/30 focus:border-primary-600"
              />
              <VoiceInputButton
                lang={lang}
                onResult={(text) => setInput(text)}
                className="w-10 h-10 shrink-0 border border-gray-200"
                label="Ask by voice"
              />
              <button
                type="submit"
                disabled={busy || !input.trim()}
                aria-label="Send message"
                className="w-10 h-10 rounded-xl bg-primary-900 text-white flex items-center justify-center hover:bg-primary-800 disabled:opacity-40 transition-colors shrink-0"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Unread hint pulse when closed on mobile */}
      {!open && (
        <span className="fixed bottom-5 right-5 z-40 hidden" aria-hidden>
          <MessageCircle />
        </span>
      )}
    </>
  );
}
