import { useState } from 'react';
import { Coins, ExternalLink, Shield, UserRound } from 'lucide-react';
import { Link } from 'react-router-dom';
import { adminApi, type AdminUserRow } from '../../services/adminApi';
import { getRoleLabel } from '../../types/auth';
import { formatRussianDate } from '../../utils/helpers';
import { GlassCard } from '../ui/GlassCard';
import { GlassDropdown } from '../ui/GlassDropdown';
import { GoldButton } from '../ui/GoldButton';

interface AdminUsersTabProps {
  users: AdminUserRow[];
  onReload: () => Promise<void>;
}

const TX_OPTIONS = [
  { value: 'purchase', label: 'Покупка / пополнение (+TG уведомление)' },
  { value: 'admin_adjust', label: 'Ручная корректировка' },
];

export function AdminUsersTab({ users, onReload }: AdminUsersTabProps) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [amount, setAmount] = useState('300');
  const [txType, setTxType] = useState<'purchase' | 'admin_adjust'>('purchase');
  const [description, setDescription] = useState('');
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const handleAdjust = async (userId: string) => {
    setBusy(true);
    setNotice('');
    setError('');
    try {
      const numeric = Number(amount);
      if (!Number.isFinite(numeric) || Math.trunc(numeric) === 0) {
        throw new Error('Введите ненулевое количество ИИрок.');
      }
      const res = await adminApi.adjustUserBalance(userId, {
        amount: Math.trunc(numeric),
        txType,
        description:
          description.trim() ||
          (txType === 'purchase' ? 'Покупка ИИрок через администратора' : 'Корректировка баланса'),
      });
      setNotice(`Баланс обновлен: ${res.balanceIirki} ИИрок.`);
      setEditingId(null);
      setDescription('');
      await onReload();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось обновить баланс.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <h2 className="font-display text-[20px] font-bold text-gold-gradient">
        Пользователи, ИИрки и рефералы ({users.length})
      </h2>

      {notice && (
        <GlassCard variant="white" className="p-3.5 text-[14px] text-white">
          {notice}
        </GlassCard>
      )}
      {error && (
        <GlassCard variant="gold" className="p-3.5 text-[14px] text-white">
          {error}
        </GlassCard>
      )}

      {users.length === 0 ? (
        <GlassCard variant="white" className="py-10 text-center">
          <p className="text-[15px] text-white">Зарегистрированных пользователей пока нет.</p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {users.map((u) => {
            const isSuper = u.role === 'super_admin';
            const isEditing = editingId === u.id;
            return (
              <GlassCard key={u.id} variant={isSuper ? 'gold' : 'white'} className="flex flex-col gap-3">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="w-12 h-12 rounded-none border border-amber-200 flex items-center justify-center shrink-0 overflow-hidden bg-transparent">
                    {u.avatarUrl ? (
                      <img
                        src={u.avatarUrl}
                        alt={u.displayName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <UserRound className="w-6 h-6 text-white" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display text-[16px] font-semibold text-gold-gradient break-words">
                      {u.displayName}
                    </p>
                    <p className="text-[14px] text-white break-all">{u.email}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-amber-200/35 text-[14px]">
                  <span className="text-amber-200 font-semibold inline-flex items-center gap-1.5">
                    {isSuper && <Shield className="w-4 h-4 shrink-0" aria-hidden="true" />}
                    <span>{getRoleLabel(u.role)}</span>
                  </span>
                  <span className="text-white tabular-nums">UID: {u.uid}</span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-[14px]">
                  <div className="border border-amber-200/60 p-2 text-center">
                    <p className="font-bold text-amber-200 tabular-nums">{u.balanceIirki ?? 0}</p>
                    <p className="text-white">ИИрок</p>
                  </div>
                  <div className="border border-white/40 p-2 text-center">
                    <p className="font-bold text-white tabular-nums">{u.invitedCount ?? 0}</p>
                    <p className="text-white">Пригласил(а)</p>
                  </div>
                </div>

                <div className="text-[14px] text-white/90">
                  Регистрация: {formatRussianDate(u.createdAt)}
                  {u.referredByUid ? ` · от UID ${u.referredByUid}` : ''}
                </div>

                {isEditing ? (
                  <div className="border-t border-white/30 pt-3 flex flex-col gap-2.5">
                    <GlassDropdown
                      label="Тип операции"
                      value={txType}
                      options={TX_OPTIONS}
                      onChange={(val) => setTxType(val as 'purchase' | 'admin_adjust')}
                    />
                    <input
                      type="number"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      placeholder="Сумма (+300 или -10)"
                      className="w-full min-h-[42px] px-3 rounded-none input-glass text-[14px]"
                    />
                    <input
                      type="text"
                      value={description}
                      onChange={(e) => setDescription(e.target.value)}
                      placeholder="Комментарий операции"
                      className="w-full min-h-[42px] px-3 rounded-none input-glass text-[14px]"
                    />
                    <div className="flex gap-2">
                      <GoldButton
                        variant="solid"
                        disabled={busy}
                        onClick={() => void handleAdjust(u.id)}
                        className="flex-1"
                      >
                        Сохранить
                      </GoldButton>
                      <GoldButton
                        variant="white-outline"
                        disabled={busy}
                        onClick={() => setEditingId(null)}
                      >
                        Отмена
                      </GoldButton>
                    </div>
                  </div>
                ) : (
                  <GoldButton
                    variant="gold-outline"
                    onClick={() => {
                      setEditingId(u.id);
                      setNotice('');
                      setError('');
                    }}
                  >
                    <Coins className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>Начислить / изменить ИИрки</span>
                  </GoldButton>
                )}

                <Link
                  to={`/profile${u.uid}`}
                  className="min-h-[42px] px-4 rounded-none btn-glass-outline text-[14px] font-medium text-white flex items-center justify-center gap-2"
                >
                  <span>Открыть /profile{u.uid}</span>
                  <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
                </Link>
              </GlassCard>
            );
          })}
        </div>
      )}
    </div>
  );
}
