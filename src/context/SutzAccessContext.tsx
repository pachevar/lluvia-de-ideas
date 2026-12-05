import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useAuth } from './AuthContext';
import type { SutzAccessCode, SutzAccountGrant, SutzModuleItem } from '../types';
import {
  doesGrantCoverModule,
  isCodeCurrentlyValid,
  normalizeAccessCode,
  revalidateStoredCode,
  subscribeTelegramBotSettings,
  subscribeUserAccountGrant,
  validateAndRedeemAccessCode,
} from '../services/sutzAccessService';

const STORAGE_KEY = 'sutz_active_access_codes_v1';

export interface ModuleAccessResult {
  allowed: boolean;
  reason?: 'disabled' | 'code_required' | 'account_required' | 'code_or_account_required' | 'teacher_only';
  grantedBy?: 'admin' | 'public' | 'code' | 'account';
  matchedCode?: SutzAccessCode;
}

interface SutzAccessContextValue {
  activeCodes: SutzAccessCode[];
  accountGrant: SutzAccountGrant | null;
  telegramBotUsername: string;
  autoUnlockBanner: string | null;
  clearAutoUnlockBanner: () => void;
  activateCode: (rawCode: string) => Promise<{ ok: boolean; error?: string; codeDoc?: SutzAccessCode }>;
  removeActiveCode: (codeId: string) => void;
  canAccessModule: (module: SutzModuleItem | undefined) => ModuleAccessResult;
}

const SutzAccessContext = createContext<SutzAccessContextValue | undefined>(undefined);

function readStoredCodes(): SutzAccessCode[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeStoredCodes(codes: SutzAccessCode[]) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(codes));
  } catch {
    // Ignorar cuota
  }
}

export const SutzAccessProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, userProfile, isAdmin } = useAuth();
  const [activeCodes, setActiveCodes] = useState<SutzAccessCode[]>(() => readStoredCodes());
  const [accountGrant, setAccountGrant] = useState<SutzAccountGrant | null>(null);
  const [telegramBotUsername, setTelegramBotUsername] = useState<string>(
    import.meta.env.VITE_TELEGRAM_BOT_USERNAME || ''
  );
  const [autoUnlockBanner, setAutoUnlockBanner] = useState<string | null>(null);

  // Escuchar configuración del bot de Telegram
  useEffect(() => {
    return subscribeTelegramBotSettings(({ botUsername }) => {
      setTelegramBotUsername(botUsername);
    });
  }, []);

  // Escuchar permisos explícitos por correo cuando el usuario tiene sesión
  useEffect(() => {
    return subscribeUserAccountGrant(user?.email, (grant) => {
      setAccountGrant(grant);
    });
  }, [user?.email]);

  // Revalidar códigos guardados localmente contra Firestore al abrir la app
  useEffect(() => {
    const stored = readStoredCodes();
    if (stored.length === 0) return;

    let cancelled = false;
    Promise.all(stored.map((c) => revalidateStoredCode(c.id))).then((results) => {
      if (cancelled) return;
      const validOnes = results.filter((r): r is SutzAccessCode => r !== null);
      setActiveCodes(validOnes);
      writeStoredCodes(validOnes);
    });

    return () => {
      cancelled = true;
    };
  }, []);

  const activateCode = useCallback(async (rawCode: string) => {
    const clean = normalizeAccessCode(rawCode);
    const alreadyStored = readStoredCodes().some((c) => c.id === clean);
    const res = await validateAndRedeemAccessCode(clean, !alreadyStored);
    if (!res.valid || !res.codeDoc) {
      return { ok: false, error: res.error || 'Código no válido.' };
    }

    setActiveCodes((prev) => {
      const filtered = prev.filter((c) => c.id !== res.codeDoc!.id);
      const next = [res.codeDoc!, ...filtered];
      writeStoredCodes(next);
      return next;
    });

    return { ok: true, codeDoc: res.codeDoc };
  }, []);

  // Auto-activación en 1 toque cuando el usuario llega desde Telegram (?sutz_code=XXXX)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    const incomingCode = params.get('sutz_code') || params.get('codigo');
    if (!incomingCode) return;

    void activateCode(incomingCode).then((result) => {
      if (result.ok && result.codeDoc) {
        setAutoUnlockBanner(
          `🔓 Acceso activado vía Telegram: "${result.codeDoc.label}" (${result.codeDoc.code})`
        );
        setTimeout(() => setAutoUnlockBanner(null), 6500);
      }
      // Limpiar parámetro de la URL sin recargar
      const url = new URL(window.location.href);
      url.searchParams.delete('sutz_code');
      url.searchParams.delete('codigo');
      window.history.replaceState({}, '', url.toString());
    });
  }, [activateCode]);

  const removeActiveCode = useCallback((codeId: string) => {
    setActiveCodes((prev) => {
      const next = prev.filter((c) => c.id !== codeId);
      writeStoredCodes(next);
      return next;
    });
  }, []);

  const canAccessModule = useCallback(
    (module: SutzModuleItem | undefined): ModuleAccessResult => {
      if (!module) return { allowed: true, grantedBy: 'public' };
      if (isAdmin) return { allowed: true, grantedBy: 'admin' };
      if (!module.enabled) return { allowed: false, reason: 'disabled' };

      const mode = module.accessMode || 'public';
      if (mode === 'public') return { allowed: true, grantedBy: 'public' };

      const validActiveCodes = activeCodes.filter((c) => isCodeCurrentlyValid(c).valid);
      const matchingCode = validActiveCodes.find((c) => doesGrantCoverModule(c, module));
      const matchingTeacherCode = validActiveCodes.find(
        (c) => c.grantedRole === 'teacher' && doesGrantCoverModule(c, module)
      );

      const hasAccountAccess =
        Boolean(user) &&
        (Boolean(accountGrant && doesGrantCoverModule(accountGrant, module)) ||
          mode === 'account' ||
          mode === 'code_or_account');

      const isTeacherAccount =
        Boolean(user) &&
        (userProfile?.role === 'teacher' || accountGrant?.grantedRole === 'teacher');

      if (mode === 'code') {
        if (matchingCode) return { allowed: true, grantedBy: 'code', matchedCode: matchingCode };
        return { allowed: false, reason: 'code_required' };
      }

      if (mode === 'account') {
        if (hasAccountAccess) return { allowed: true, grantedBy: 'account' };
        return { allowed: false, reason: 'account_required' };
      }

      if (mode === 'code_or_account') {
        if (matchingCode) return { allowed: true, grantedBy: 'code', matchedCode: matchingCode };
        if (hasAccountAccess) return { allowed: true, grantedBy: 'account' };
        return { allowed: false, reason: 'code_or_account_required' };
      }

      if (mode === 'teacher_only') {
        if (matchingTeacherCode) {
          return { allowed: true, grantedBy: 'code', matchedCode: matchingTeacherCode };
        }
        if (isTeacherAccount) return { allowed: true, grantedBy: 'account' };
        return { allowed: false, reason: 'teacher_only' };
      }

      return { allowed: true, grantedBy: 'public' };
    },
    [activeCodes, accountGrant, isAdmin, user, userProfile]
  );

  return (
    <SutzAccessContext.Provider
      value={{
        activeCodes,
        accountGrant,
        telegramBotUsername,
        autoUnlockBanner,
        clearAutoUnlockBanner: () => setAutoUnlockBanner(null),
        activateCode,
        removeActiveCode,
        canAccessModule,
      }}
    >
      {children}
    </SutzAccessContext.Provider>
  );
};

export const useSutzAccess = (): SutzAccessContextValue => {
  const ctx = useContext(SutzAccessContext);
  if (!ctx) {
    throw new Error('useSutzAccess debe usarse dentro de SutzAccessProvider');
  }
  return ctx;
};
