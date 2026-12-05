import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../firebase';
import type {
  SutzAccessCode,
  SutzAccountGrant,
  SutzModuleItem,
  TelegramChatRecord,
  TelegramOutboxItem,
} from '../types';

export const normalizeAccessCode = (raw: string): string =>
  (raw || '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-')
    .replace(/[^A-Z0-9_-]/g, '');

export const normalizePhoneLast8 = (phone: string): string =>
  (phone || '').replace(/\D/g, '').slice(-8);

export const normalizeEmailKey = (email: string): string =>
  (email || '').trim().toLowerCase();

export const generateRandomSutzCode = (prefix = 'SUTZ'): string => {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += alphabet.charAt(Math.floor(Math.random() * alphabet.length));
  }
  return `${normalizeAccessCode(prefix)}-${suffix}`;
};

export const isCodeCurrentlyValid = (codeDoc: SutzAccessCode): { valid: boolean; reason?: string } => {
  if (codeDoc.status === 'revoked') {
    return { valid: false, reason: 'Este código fue revocado por Gerencia.' };
  }
  if (codeDoc.status === 'expired') {
    return { valid: false, reason: 'Este código ya expiró.' };
  }
  if (codeDoc.expiresAt) {
    const expTime = new Date(codeDoc.expiresAt).getTime();
    if (!Number.isNaN(expTime) && Date.now() > expTime) {
      return { valid: false, reason: 'La vigencia de este código ha finalizado.' };
    }
  }
  if (codeDoc.maxUses > 0 && codeDoc.usedCount >= codeDoc.maxUses) {
    return { valid: false, reason: 'Este código alcanzó su límite máximo de activaciones.' };
  }
  return { valid: true };
};

export const doesGrantCoverModule = (
  grant: Pick<SutzAccessCode | SutzAccountGrant, 'scopeType' | 'allowedCategories' | 'allowedModuleIds'>,
  module: Pick<SutzModuleItem, 'id' | 'category'>
): boolean => {
  if (grant.scopeType === 'all') return true;
  if (grant.scopeType === 'categories') {
    return Array.isArray(grant.allowedCategories) && grant.allowedCategories.includes(module.category);
  }
  return Array.isArray(grant.allowedModuleIds) && grant.allowedModuleIds.includes(module.id);
};

/**
 * Valida un código exacto en `sutz_access_codes/{code}` y, si es válido,
 * registra la activación incrementando `usedCount`.
 */
export async function validateAndRedeemAccessCode(
  rawCode: string,
  incrementUsage = true
): Promise<{ valid: boolean; codeDoc?: SutzAccessCode; error?: string }> {
  const cleanCode = normalizeAccessCode(rawCode);
  if (!cleanCode || cleanCode.length < 4) {
    return { valid: false, error: 'Ingresa un código de acceso válido.' };
  }

  try {
    const ref = doc(db, 'sutz_access_codes', cleanCode);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      return { valid: false, error: `El código "${cleanCode}" no existe. Verifica con tu docente o en Telegram.` };
    }

    const codeDoc = snap.data() as SutzAccessCode;
    const validity = isCodeCurrentlyValid(codeDoc);
    if (!validity.valid) {
      return { valid: false, error: validity.reason };
    }

    if (incrementUsage) {
      const nextCount = (codeDoc.usedCount || 0) + 1;
      const nowIso = new Date().toISOString();
      updateDoc(ref, { usedCount: nextCount, lastUsedAt: nowIso }).catch((err) => {
        console.warn('[sutzAccessService] No se pudo incrementar usedCount:', err);
      });
      return {
        valid: true,
        codeDoc: { ...codeDoc, usedCount: nextCount, lastUsedAt: nowIso },
      };
    }

    return { valid: true, codeDoc };
  } catch (err) {
    console.error('[sutzAccessService] Error validando código:', err);
    return { valid: false, error: 'No se pudo verificar el código en este momento. Intenta de nuevo.' };
  }
}

export async function revalidateStoredCode(codeId: string): Promise<SutzAccessCode | null> {
  const clean = normalizeAccessCode(codeId);
  if (!clean) return null;
  try {
    const snap = await getDoc(doc(db, 'sutz_access_codes', clean));
    if (!snap.exists()) return null;
    const data = snap.data() as SutzAccessCode;
    if (data.status !== 'active') return null;
    if (data.expiresAt) {
      const exp = new Date(data.expiresAt).getTime();
      if (!Number.isNaN(exp) && Date.now() > exp) return null;
    }
    return data;
  } catch {
    return null;
  }
}

export async function saveAccessCode(codeDoc: SutzAccessCode): Promise<void> {
  const cleanId = normalizeAccessCode(codeDoc.code || codeDoc.id);
  const payload: SutzAccessCode = {
    ...codeDoc,
    id: cleanId,
    code: cleanId,
  };
  await setDoc(doc(db, 'sutz_access_codes', cleanId), payload, { merge: true });
}

export async function updateAccessCodeStatus(
  codeId: string,
  status: 'active' | 'revoked' | 'expired'
): Promise<void> {
  await updateDoc(doc(db, 'sutz_access_codes', normalizeAccessCode(codeId)), { status });
}

export async function deleteAccessCode(codeId: string): Promise<void> {
  await deleteDoc(doc(db, 'sutz_access_codes', normalizeAccessCode(codeId)));
}

export function subscribeAccessCodes(callback: (codes: SutzAccessCode[]) => void): () => void {
  const q = query(collection(db, 'sutz_access_codes'), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => d.data() as SutzAccessCode));
    },
    (err) => {
      console.warn('[sutzAccessService] Error escuchando sutz_access_codes:', err);
    }
  );
}

// =========================================================================
// CUENTAS AUTORIZADAS (`sutz_account_grants`)
// =========================================================================

export async function saveAccountGrant(grant: SutzAccountGrant): Promise<void> {
  const emailKey = normalizeEmailKey(grant.email || grant.id);
  const payload: SutzAccountGrant = {
    ...grant,
    id: emailKey,
    email: emailKey,
    updatedAt: new Date().toISOString(),
  };
  await setDoc(doc(db, 'sutz_account_grants', emailKey), payload, { merge: true });
}

export async function deleteAccountGrant(email: string): Promise<void> {
  await deleteDoc(doc(db, 'sutz_account_grants', normalizeEmailKey(email)));
}

export function subscribeAccountGrants(callback: (grants: SutzAccountGrant[]) => void): () => void {
  const q = query(collection(db, 'sutz_account_grants'), orderBy('updatedAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => d.data() as SutzAccountGrant));
    },
    (err) => {
      console.warn('[sutzAccessService] Error escuchando sutz_account_grants:', err);
    }
  );
}

export function subscribeUserAccountGrant(
  email: string | null | undefined,
  callback: (grant: SutzAccountGrant | null) => void
): () => void {
  if (!email) {
    callback(null);
    return () => {};
  }
  const emailKey = normalizeEmailKey(email);
  return onSnapshot(
    doc(db, 'sutz_account_grants', emailKey),
    (snap) => {
      if (!snap.exists()) {
        callback(null);
        return;
      }
      const data = snap.data() as SutzAccountGrant;
      if (data.status !== 'active') {
        callback(null);
        return;
      }
      if (data.expiresAt && Date.now() > new Date(data.expiresAt).getTime()) {
        callback(null);
        return;
      }
      callback(data);
    },
    () => callback(null)
  );
}

// =========================================================================
// INTEGRACIÓN TELEGRAM (OUTBOX + CHATS — REGLAS CRÍTICAS DE SKILL)
// - NUNCA arrays anidados en Firestore -> serializar en `replyMarkupJson`
// - SIEMPRE `parse_mode: 'HTML'`
// =========================================================================

export async function findTelegramChatByPhone(phone: string): Promise<TelegramChatRecord | null> {
  const last8 = normalizePhoneLast8(phone);
  if (last8.length < 8) return null;
  try {
    const snap = await getDocs(collection(db, 'telegram_chats'));
    for (const d of snap.docs) {
      const rec = d.data() as TelegramChatRecord;
      if (normalizePhoneLast8(rec.phone || '') === last8) {
        return rec;
      }
    }
    return null;
  } catch (err) {
    console.warn('[sutzAccessService] Error buscando chat por teléfono:', err);
    return null;
  }
}

export async function enqueueTelegramAccessCode(params: {
  codeDoc: SutzAccessCode;
  phone?: string;
  chatId?: number | string | null;
  recipientName?: string;
  targetPath?: string;
}): Promise<{ queued: boolean; outboxId: string; resolvedChatId?: number | string | null }> {
  const origin =
    typeof window !== 'undefined' ? window.location.origin : 'https://lluviadeideas-educativo.web.app';
  const path = params.targetPath || '/sutz';
  const oneTapUrl = `${origin}${path}${path.includes('?') ? '&' : '?'}sutz_code=${encodeURIComponent(params.codeDoc.code)}`;

  let resolvedChatId: number | string | null = params.chatId ?? params.codeDoc.recipientTelegramChatId ?? null;
  const cleanPhone = params.phone || params.codeDoc.recipientPhone || '';
  if (!resolvedChatId && cleanPhone) {
    const found = await findTelegramChatByPhone(cleanPhone);
    if (found) resolvedChatId = found.chatId;
  }

  const scopeSummary =
    params.codeDoc.scopeType === 'all'
      ? 'Todo el Ecosistema Sutz (Creatika, 100tek y LAB)'
      : params.codeDoc.scopeType === 'categories'
        ? `Categorías: ${params.codeDoc.allowedCategories.map((c) => c.toUpperCase()).join(', ')}`
        : `${params.codeDoc.allowedModuleIds.length} módulo(s) asignado(s)`;

  const name = params.recipientName || params.codeDoc.recipientName || 'Explorador';
  const text =
    `🔐 <b>Código de Acceso Oficial · Sutz</b>\n\n` +
    `¡Hola <b>${name}</b>! Aquí tienes tu llave digital para ingresar a <b>${params.codeDoc.label}</b>:\n\n` +
    `🔑 <b>Código:</b> <code>${params.codeDoc.code}</code>\n` +
    `📦 <b>Alcance:</b> ${scopeSummary}\n` +
    `🎓 <b>Rol:</b> ${params.codeDoc.grantedRole === 'teacher' ? 'Docente' : 'Estudiante'}\n\n` +
    `🚀 <i>Toca el botón de abajo para desbloquear tu acceso en 1 toque, o copia el código e ingrésalo en el portal:</i>`;

  // Regla 1: serializar reply_markup como string JSON (nunca arrays anidados en Firestore)
  const replyMarkupJson = JSON.stringify({
    inline_keyboard: [[{ text: '🚀 Activar Acceso en 1 Toque', url: oneTapUrl }]],
  });

  const outboxId = `tg-sutz-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;
  const item: TelegramOutboxItem = {
    id: outboxId,
    chatId: resolvedChatId,
    phone: cleanPhone || undefined,
    parse_mode: 'HTML',
    text,
    replyMarkupJson,
    status: 'pending',
    createdAt: new Date().toISOString(),
    codeId: params.codeDoc.code,
  };

  await setDoc(doc(db, 'telegram_outbox', outboxId), item);

  // Actualizar marca de envío en el código si es admin
  updateDoc(doc(db, 'sutz_access_codes', params.codeDoc.id), {
    sentViaTelegramAt: new Date().toISOString(),
    ...(resolvedChatId ? { recipientTelegramChatId: resolvedChatId } : {}),
  }).catch(() => {});

  return { queued: true, outboxId, resolvedChatId };
}

export async function enqueueTelegramCodeRequest(params: {
  phone: string;
  moduleTitle: string;
  moduleCode: string;
}): Promise<{ queued: boolean; hasLinkedChat: boolean }> {
  const last8 = normalizePhoneLast8(params.phone);
  const foundChat = await findTelegramChatByPhone(last8);

  const outboxId = `tg-req-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;
  const item: TelegramOutboxItem = {
    id: outboxId,
    chatId: foundChat ? foundChat.chatId : null,
    phone: last8,
    parse_mode: 'HTML',
    text:
      `🔑 <b>Solicitud de Código Sutz</b>\n\n` +
      `Recibimos tu solicitud de acceso para <b>${params.moduleTitle}</b> (<code>${params.moduleCode}</code>).\n\n` +
      `Responde con <code>/codigo</code> en este chat para consultar tus códigos activos o solicita tu clave a tu docente / administración.`,
    status: 'pending',
    createdAt: new Date().toISOString(),
  };

  await setDoc(doc(db, 'telegram_outbox', outboxId), item);
  return { queued: true, hasLinkedChat: Boolean(foundChat) };
}

export function subscribeTelegramOutbox(callback: (items: TelegramOutboxItem[]) => void): () => void {
  const q = query(collection(db, 'telegram_outbox'), orderBy('createdAt', 'desc'), limit(50));
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => d.data() as TelegramOutboxItem));
    },
    (err) => {
      console.warn('[sutzAccessService] Error escuchando telegram_outbox:', err);
    }
  );
}

export function subscribeTelegramChats(callback: (chats: TelegramChatRecord[]) => void): () => void {
  const q = query(collection(db, 'telegram_chats'), orderBy('updatedAt', 'desc'), limit(100));
  return onSnapshot(
    q,
    (snap) => {
      callback(snap.docs.map((d) => d.data() as TelegramChatRecord));
    },
    (err) => {
      console.warn('[sutzAccessService] Error escuchando telegram_chats:', err);
    }
  );
}

export async function saveTelegramBotSettings(settings: { botUsername: string }): Promise<void> {
  const cleanUsername = (settings.botUsername || '').trim().replace(/^@/, '');
  await setDoc(
    doc(db, 'config', 'sutz_telegram'),
    { botUsername: cleanUsername, updatedAt: new Date().toISOString() },
    { merge: true }
  );
}

export function subscribeTelegramBotSettings(
  callback: (settings: { botUsername: string }) => void
): () => void {
  return onSnapshot(
    doc(db, 'config', 'sutz_telegram'),
    (snap) => {
      if (snap.exists()) {
        const data = snap.data() as { botUsername?: string };
        callback({ botUsername: data.botUsername || '' });
      } else {
        callback({ botUsername: import.meta.env.VITE_TELEGRAM_BOT_USERNAME || '' });
      }
    },
    () => callback({ botUsername: import.meta.env.VITE_TELEGRAM_BOT_USERNAME || '' })
  );
}
