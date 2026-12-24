import { useRef, useState } from 'react';
import { Send } from 'lucide-react';
import { useAppModal } from '../../context/AppModalContext';
import { useAuth } from '../../context/AuthContext';
import { workspaceApi } from '../../services/workspaceApi';
import type { AssistantMessage } from '../../types/studio';
import { GlassModal } from '../ui/GlassModal';
import { GoldButton } from '../ui/GoldButton';
import { AssistantMessageList } from './AssistantMessageList';

const QUICK_PROMPTS = [
  'Собери вечерний образ',
  'Подскажи макияж и прическу',
  'Как составить деловую капсулу',
];

function createClientGuestChatId(): string {
  const num = Math.floor(1000 + Math.random() * 9000);
  return `siims${num}`;
}

export function AssistantModal() {
  const { assistantOpen, closeAssistant } = useAppModal();
  const { user, syncEconomy } = useAuth();
  const guestChatIdRef = useRef<string>(createClientGuestChatId());
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [messages, setMessages] = useState<AssistantMessage[]>([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Здравствуйте! Я ваш персональный ИИ-стилист Siims. Подскажу сочетание вещей, макияж и укладку под любой повод — доступно сразу и без регистрации.',
    },
  ]);

  const sendPrompt = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || busy) return;

    const userMsg: AssistantMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: trimmed,
    };
    setMessages((prev) => [...prev, userMsg]);
    setInput('');
    setBusy(true);
    try {
      const res = await workspaceApi.askAssistant(trimmed, user ? undefined : guestChatIdRef.current);
      if (!user && res.chatId) {
        guestChatIdRef.current = res.chatId;
      }
      if (user && typeof res.balanceIirki === 'number') {
        syncEconomy(res.balanceIirki);
      }
      setMessages((prev) => [
        ...prev,
        {
          id: `a-${Date.now()}`,
          role: 'assistant',
          text: res.reply,
          source: res.source,
        },
      ]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Не удалось связаться со стилистом.',
        },
      ]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <GlassModal
      open={assistantOpen}
      onClose={closeAssistant}
      title="ИИ-Ассистент Siims"
      subtitle={
        user
          ? `1 ИИрка за сообщение · Баланс: ${user.balanceIirki ?? 0} ИИрок`
          : `Гостевая сессия · чат ${guestChatIdRef.current}`
      }
      maxWidthClass="max-w-xl"
    >
      <div className="flex flex-col gap-4">
        <div className="max-h-[46vh] overflow-y-auto min-w-0">
          <AssistantMessageList messages={messages} busy={busy} />
        </div>

        <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
          {QUICK_PROMPTS.map((prompt) => (
            <button
              key={prompt}
              type="button"
              onClick={() => void sendPrompt(prompt)}
              className="px-3.5 py-2 min-h-[40px] rounded-none btn-glass-outline text-[14px] text-white cursor-pointer text-left"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void sendPrompt(input);
          }}
          className="flex flex-col sm:flex-row gap-2.5 pt-1"
        >
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Спросите про образ, цвет или макияж..."
            className="flex-1 min-h-[46px] px-4 rounded-none input-glass text-[15px]"
          />
          <GoldButton type="submit" variant="solid" disabled={busy || !input.trim()}>
            <Send className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>Отправить</span>
          </GoldButton>
        </form>
      </div>
    </GlassModal>
  );
}
