import React, { createContext, useCallback, useContext, useState } from 'react';
import type { AuthModalMode } from '../types/auth';

interface AppModalContextValue {
  authOpen: boolean;
  authMode: AuthModalMode;
  resetToken: string;
  assistantOpen: boolean;
  openAuth: (mode: AuthModalMode, token?: string) => void;
  closeAuth: () => void;
  setAuthMode: (mode: AuthModalMode) => void;
  openAssistant: () => void;
  closeAssistant: () => void;
}

const AppModalContext = createContext<AppModalContextValue | null>(null);

export function AppModalProvider({ children }: { children: React.ReactNode }) {
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState<AuthModalMode>('login');
  const [resetToken, setResetToken] = useState('');
  const [assistantOpen, setAssistantOpen] = useState(false);

  const openAuth = useCallback((mode: AuthModalMode, token?: string) => {
    setAuthMode(mode);
    if (token) setResetToken(token);
    setAuthOpen(true);
  }, []);

  const closeAuth = useCallback(() => {
    setAuthOpen(false);
  }, []);

  const openAssistant = useCallback(() => {
    setAssistantOpen(true);
  }, []);

  const closeAssistant = useCallback(() => {
    setAssistantOpen(false);
  }, []);

  return (
    <AppModalContext.Provider
      value={{
        authOpen,
        authMode,
        resetToken,
        assistantOpen,
        openAuth,
        closeAuth,
        setAuthMode,
        openAssistant,
        closeAssistant,
      }}
    >
      {children}
    </AppModalContext.Provider>
  );
}

export function useAppModal(): AppModalContextValue {
  const ctx = useContext(AppModalContext);
  if (!ctx) {
    throw new Error('useAppModal должен использоваться внутри AppModalProvider');
  }
  return ctx;
}
