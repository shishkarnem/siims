import { Sparkles, UserRound } from 'lucide-react';
import { useAssets } from '../../context/AssetsContext';
import type { AssistantMessage } from '../../types/studio';

interface AssistantMessageListProps {
  messages: AssistantMessage[];
  busy: boolean;
}

export function AssistantMessageList({ messages, busy }: AssistantMessageListProps) {
  const { assets } = useAssets();

  return (
    <div className="flex flex-col gap-3.5 pr-1">
      {messages.map((msg) => {
        const isUser = msg.role === 'user';
        return (
          <div
            key={msg.id}
            className={`flex items-start gap-2.5 ${isUser ? 'flex-row-reverse' : 'flex-row'}`}
          >
            <div className="w-10 h-10 rounded-none border border-amber-200/70 bg-transparent flex items-center justify-center shrink-0 p-1">
              {isUser ? (
                <UserRound className="w-5 h-5 text-white" aria-hidden="true" />
              ) : assets.logo ? (
                <img
                  src={assets.logo}
                  alt="Siims"
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-contain bg-transparent"
                />
              ) : (
                <Sparkles className="w-5 h-5 text-amber-200" aria-hidden="true" />
              )}
            </div>
            <div
              className={`max-w-[82%] rounded-none px-4 py-3 text-[15px] leading-relaxed text-white break-words ${
                isUser ? 'liquid-glass-white' : 'gold-border-frame'
              }`}
            >
              <p className="whitespace-pre-line">{msg.text}</p>
            </div>
          </div>
        );
      })}

      {busy && (
        <div className="flex items-start gap-2.5">
          <div className="w-10 h-10 rounded-none border border-amber-200/70 bg-transparent flex items-center justify-center shrink-0 p-1">
            {assets.logo ? (
              <img
                src={assets.logo}
                alt="Siims"
                referrerPolicy="no-referrer"
                className="w-full h-full object-contain bg-transparent"
              />
            ) : (
              <Sparkles className="w-5 h-5 text-amber-200" aria-hidden="true" />
            )}
          </div>
          <div className="gold-border-frame rounded-none px-4 py-3 text-[15px] text-white">
            Подбираю ответ...
          </div>
        </div>
      )}
    </div>
  );
}
