import { History } from 'lucide-react';
import type { IirkiTransaction, TransactionType } from '../../types/auth';
import { formatRussianDate } from '../../utils/helpers';
import { GlassCard } from '../ui/GlassCard';

interface TransactionsSectionProps {
  transactions: IirkiTransaction[];
}

const TX_TYPE_LABELS: Record<TransactionType, string> = {
  signup_bonus: 'Бонус за регистрацию',
  referral_bonus: 'Реферальный бонус',
  purchase: 'Покупка ИИрок',
  generation_charge: 'Генерация образа',
  generation_refund: 'Возврат за генерацию',
  stylist_message: 'Сообщение ИИ-стилисту',
  collage_selection: 'Подбор коллажа',
  wardrobe_recognition: 'Распознавание вещи',
  wardrobe_refund: 'Возврат за распознавание',
  admin_adjust: 'Корректировка баланса',
};

export function TransactionsSection({ transactions }: TransactionsSectionProps) {
  return (
    <GlassCard variant="gold" className="flat-on-mobile flex flex-col gap-4">
      <div className="flex items-center gap-2.5">
        <History className="w-5 h-5 text-amber-200 shrink-0" aria-hidden="true" />
        <h2 className="font-display text-[20px] font-bold text-gold-gradient">
          История операций с ИИрками
        </h2>
      </div>

      {transactions.length === 0 ? (
        <p className="text-[14px] text-white/90 py-3">
          Операций пока нет. Здесь будут отображаться все начисления, покупки, реферальные бонусы, списания и возвраты.
        </p>
      ) : (
        <div className="flex flex-col gap-2.5 max-h-[420px] overflow-y-auto pr-1">
          {transactions.map((tx) => {
            const isPlus = tx.amount >= 0;
            return (
              <div
                key={tx.id}
                className="border border-white/40 rounded-none p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-[15px] font-semibold text-white break-words">
                    {TX_TYPE_LABELS[tx.txType] || tx.txType}
                  </p>
                  <p className="text-[14px] text-white/90 break-words">
                    {tx.description}
                  </p>
                  <p className="text-[14px] text-white/80 tabular-nums mt-0.5">
                    {formatRussianDate(tx.createdAt)} · Остаток: {tx.balanceAfter} ИИрок
                  </p>
                </div>
                <span
                  className={`text-[16px] font-bold tabular-nums shrink-0 ${
                    isPlus ? 'text-amber-200' : 'text-white'
                  }`}
                >
                  {isPlus ? `+${tx.amount}` : tx.amount} ИИрок
                </span>
              </div>
            );
          })}
        </div>
      )}
    </GlassCard>
  );
}
