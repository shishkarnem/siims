import { useEffect, useState } from 'react';

const MSK_OFFSET_MS = 3 * 60 * 60 * 1000;
const RESET_HOUR_MSK = 1;

function getFallbackNextResetMs(): number {
  const nowMsk = new Date(Date.now() + MSK_OFFSET_MS);
  const year = nowMsk.getUTCFullYear();
  const month = nowMsk.getUTCMonth();
  const day = nowMsk.getUTCDate();
  const hour = nowMsk.getUTCHours();
  const targetDay = hour >= RESET_HOUR_MSK ? day + 1 : day;
  return Date.UTC(year, month, targetDay, RESET_HOUR_MSK, 0, 0, 0) - MSK_OFFSET_MS;
}

function formatRemaining(targetMs: number): string {
  const diffSec = Math.max(0, Math.floor((targetMs - Date.now()) / 1000));
  const hours = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${pad(hours)}:${pad(mins)}:${pad(secs)}`;
}

/**
 * Live countdown string (HH:MM:SS) until the next 01:00 Europe/Moscow quota reset.
 */
export function useResetCountdown(nextResetAt?: string): string {
  const parseTarget = () => {
    if (nextResetAt) {
      const parsed = Date.parse(nextResetAt);
      if (Number.isFinite(parsed) && parsed > Date.now()) return parsed;
    }
    return getFallbackNextResetMs();
  };

  const [label, setLabel] = useState(() => formatRemaining(parseTarget()));

  useEffect(() => {
    const update = () => setLabel(formatRemaining(parseTarget()));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [nextResetAt]);

  return label;
}
