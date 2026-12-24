import { useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, Copy, ExternalLink, UserRound, Users } from 'lucide-react';
import type { ReferralOverview } from '../../types/auth';
import { formatRussianDate } from '../../utils/helpers';
import { GlassCard } from '../ui/GlassCard';
import { GoldButton } from '../ui/GoldButton';

interface ReferralSectionProps {
  uid: string;
  referrals: ReferralOverview;
}

export function ReferralSection({ uid, referrals }: ReferralSectionProps) {
  const [copied, setCopied] = useState(false);

  // Dynamically uses the current domain (siims.ru, siims.online, or any custom domain)
  const origin = typeof window !== 'undefined' ? window.location.origin : '';
  const referralUrl = `${origin}/?ref=${uid}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(referralUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      setCopied(false);
    }
  };

  return (
    <GlassCard variant="white" className="flat-on-mobile flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <Users className="w-5 h-5 text-amber-200 shrink-0" aria-hidden="true" />
          <h2 className="font-display text-[20px] font-bold text-gold-gradient">
            Реферальная программа
          </h2>
        </div>
        <span className="border border-amber-200/70 px-3 py-1 text-[14px] font-semibold text-amber-200 tabular-nums">
          Заработано: +{referrals.totalEarned} ИИрок
        </span>
      </div>

      <p className="text-[14px] text-white leading-relaxed">
        Приглашайте друзей по вашей персональной ссылке. За каждого нового участника, зарегистрировавшегося по ссылке, вы получаете <strong className="text-amber-200">+300 ИИрок</strong> на счет.
      </p>

      <div className="border border-amber-200/60 rounded-none p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[14px] text-amber-200 font-medium">Ваша ссылка для приглашений</p>
          <p className="text-[14px] text-white break-all">{referralUrl}</p>
        </div>
        <GoldButton variant="solid" onClick={() => void handleCopy()} className="shrink-0">
          {copied ? (
            <>
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Скопировано</span>
            </>
          ) : (
            <>
              <Copy className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>Копировать</span>
            </>
          )}
        </GoldButton>
      </div>

      {/* Referrer profile card — shown ONLY if user registered via a referral link */}
      {referrals.referrer && (
        <div className="border border-amber-200/80 rounded-none p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-12 h-12 rounded-none border border-white shrink-0 overflow-hidden flex items-center justify-center bg-transparent">
              {referrals.referrer.avatarUrl ? (
                <img
                  src={referrals.referrer.avatarUrl}
                  alt={referrals.referrer.displayName}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <UserRound className="w-6 h-6 text-amber-200" aria-hidden="true" />
              )}
            </div>
            <div className="min-w-0">
              <p className="text-[14px] text-amber-200 font-semibold">Вас пригласил(а)</p>
              <p className="text-[15px] font-semibold text-white truncate">{referrals.referrer.displayName}</p>
              <p className="text-[14px] text-white/90 tabular-nums">UID: {referrals.referrer.uid}</p>
            </div>
          </div>
          <Link
            to={`/profile${referrals.referrer.uid}`}
            className="min-h-[42px] px-4 rounded-none btn-glass-gold-outline text-[14px] font-medium text-white inline-flex items-center justify-center gap-2 shrink-0"
          >
            <span>Профиль</span>
            <ExternalLink className="w-4 h-4 shrink-0" aria-hidden="true" />
          </Link>
        </div>
      )}

      <div className="flex flex-col gap-3 border-t border-white/30 pt-4">
        <h3 className="font-display text-[17px] font-semibold text-white tabular-nums">
          Приглашенные пользователи ({referrals.invited.length})
        </h3>
        {referrals.invited.length === 0 ? (
          <p className="text-[14px] text-white/90">
            Пока никто не зарегистрировался по вашей ссылке. Поделитесь ею с друзьями!
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {referrals.invited.map((inv) => (
              <div
                key={inv.uid}
                className="border border-white/40 rounded-none p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-none border border-white/80 shrink-0 overflow-hidden flex items-center justify-center">
                    {inv.avatarUrl ? (
                      <img
                        src={inv.avatarUrl}
                        alt={inv.displayName}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover object-top"
                      />
                    ) : (
                      <UserRound className="w-5 h-5 text-amber-200" aria-hidden="true" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-[15px] font-semibold text-white truncate">{inv.displayName}</p>
                    <p className="text-[14px] text-white/90 tabular-nums">
                      UID: {inv.uid} · {formatRussianDate(inv.createdAt)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2.5 shrink-0">
                  {inv.bonusGranted && (
                    <span className="text-[14px] font-semibold text-amber-200 tabular-nums">
                      +300 ИИрок
                    </span>
                  )}
                  <Link
                    to={`/profile${inv.uid}`}
                    className="min-h-[38px] px-3 rounded-none btn-glass-outline text-[14px] text-white inline-flex items-center gap-1.5"
                  >
                    <span>Профиль</span>
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </GlassCard>
  );
}
