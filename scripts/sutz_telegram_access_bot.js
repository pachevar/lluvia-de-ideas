/**
 * Daemon de Telegram para Entrega de Códigos de Acceso Sutz
 * Basado en la arquitectura telegram-firebase-auth:
 * - Escucha `/telegram_outbox` en tiempo real (deserializando `replyMarkupJson`, parse_mode: 'HTML')
 * - Vincula teléfonos en `/telegram_chats/{chatId}` al compartir contacto
 * - Permite consultar códigos activos con `/codigo`
 *
 * Uso:
 *   Configura TELEGRAM_BOT_TOKEN y VITE_FIREBASE_* en `.env` y ejecuta:
 *   npm run sutz:bot
 */
import fs from 'node:fs';
import path from 'node:path';
import { initializeApp } from 'firebase/app';
import {
  collection,
  doc,
  getDocs,
  getFirestore,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';

function loadLocalEnv() {
  const envPath = path.resolve(process.cwd(), '.env');
  if (!fs.existsSync(envPath)) return;
  const lines = fs.readFileSync(envPath, 'utf8').split(/\r?\n/);
  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq <= 0) continue;
    const key = line.slice(0, eq).trim();
    const val = line.slice(eq + 1).trim().replace(/^['"]|['"]$/g, '');
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadLocalEnv();

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN || process.env.VITE_TELEGRAM_BOT_TOKEN || '';
if (!BOT_TOKEN) {
  console.error('❌ Falta TELEGRAM_BOT_TOKEN en .env para iniciar el bot de códigos Sutz.');
  process.exit(1);
}

const APP_BASE_URL = (
  process.env.SUTZ_APP_BASE_URL ||
  process.env.VITE_PUBLIC_APP_URL ||
  'https://lluviadeideas-educativo.web.app'
).replace(/\/+$/, '');

const TELEGRAM_API = `https://api.telegram.org/bot${BOT_TOKEN}`;

const firebaseConfig = {
  apiKey: process.env.VITE_FIREBASE_API_KEY,
  authDomain: process.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: process.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: process.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: process.env.VITE_FIREBASE_APP_ID,
};

if (!firebaseConfig.apiKey || !firebaseConfig.projectId) {
  console.error('❌ Faltan credenciales VITE_FIREBASE_* en .env.');
  process.exit(1);
}

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const normalizePhoneLast8 = (phone) => String(phone || '').replace(/\D/g, '').slice(-8);

async function sendTelegramMessage(chatId, text, replyMarkup = null) {
  const payload = {
    chat_id: chatId,
    text,
    parse_mode: 'HTML',
  };
  if (replyMarkup) {
    payload.reply_markup = replyMarkup;
  }

  const res = await fetch(`${TELEGRAM_API}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

async function resolveChatIdByPhone(phone) {
  const target8 = normalizePhoneLast8(phone);
  if (target8.length < 8) return null;
  const snap = await getDocs(collection(db, 'telegram_chats'));
  for (const d of snap.docs) {
    const rec = d.data();
    if (normalizePhoneLast8(rec.phone) === target8) {
      return rec.chatId;
    }
  }
  return null;
}

// 1. Escucha en tiempo real de `/telegram_outbox` para despachar códigos
function startOutboxListener() {
  const q = query(collection(db, 'telegram_outbox'), where('status', '==', 'pending'));
  onSnapshot(
    q,
    async (snapshot) => {
      for (const change of snapshot.docChanges()) {
        if (change.type !== 'added') continue;
        const item = change.doc.data();
        const ref = doc(db, 'telegram_outbox', change.doc.id);

        try {
          let targetChatId = item.chatId || null;
          if (!targetChatId && item.phone) {
            targetChatId = await resolveChatIdByPhone(item.phone);
          }

          if (!targetChatId) {
            // Queda pendiente hasta que el usuario vincule su teléfono con el bot
            console.log(`⏳ Outbox ${change.doc.id}: esperando vinculación de teléfono ${item.phone || '(sin teléfono)'}`);
            continue;
          }

          const replyMarkup = item.replyMarkupJson
            ? JSON.parse(item.replyMarkupJson)
            : item.reply_markup || null;

          const result = await sendTelegramMessage(targetChatId, item.text, replyMarkup);
          if (result.ok) {
            await updateDoc(ref, {
              status: 'sent',
              sentAt: new Date().toISOString(),
            });
            console.log(`✅ Outbox ${change.doc.id} entregado al chat ${targetChatId}`);
          } else {
            await updateDoc(ref, {
              status: 'failed',
              error: result.description || 'Error desconocido de Telegram',
            });
            console.error(`❌ Error entregando outbox ${change.doc.id}:`, result.description);
          }
        } catch (err) {
          console.error(`❌ Excepción procesando outbox ${change.doc.id}:`, err.message);
        }
      }
    },
    (err) => {
      console.error('Error en listener telegram_outbox:', err);
    }
  );
}

// 2. Despachar pendientes si un usuario acaba de vincular su teléfono
async function flushPendingOutboxForPhone(phone, chatId) {
  const last8 = normalizePhoneLast8(phone);
  if (last8.length < 8) return;
  const q = query(collection(db, 'telegram_outbox'), where('status', '==', 'pending'));
  const snap = await getDocs(q);
  for (const d of snap.docs) {
    const item = d.data();
    if (item.phone && normalizePhoneLast8(item.phone) === last8) {
      const replyMarkup = item.replyMarkupJson ? JSON.parse(item.replyMarkupJson) : null;
      const result = await sendTelegramMessage(chatId, item.text, replyMarkup);
      if (result.ok) {
        await updateDoc(doc(db, 'telegram_outbox', d.id), {
          status: 'sent',
          sentAt: new Date().toISOString(),
        });
      }
    }
  }
}

// 3. Polling de mensajes entrantes del Bot
async function startTelegramPolling() {
  console.log(`🤖 Bot de Códigos Sutz iniciado (${APP_BASE_URL})...`);
  let offset = 0;

  while (true) {
    try {
      const res = await fetch(`${TELEGRAM_API}/getUpdates?offset=${offset}&timeout=25`);
      if (!res.ok) {
        await new Promise((r) => setTimeout(r, 3000));
        continue;
      }
      const data = await res.json();
      if (!data.ok || !Array.isArray(data.result)) continue;

      for (const update of data.result) {
        offset = update.update_id + 1;
        const msg = update.message;
        if (!msg) continue;

        const chatId = msg.chat.id;
        const firstName = msg.from?.first_name || 'Explorador';
        const username = msg.from?.username || '';

        // Cuando el usuario comparte su número de teléfono
        if (msg.contact && msg.contact.phone_number) {
          const cleanPhone = normalizePhoneLast8(msg.contact.phone_number);
          await setDoc(
            doc(db, 'telegram_chats', String(chatId)),
            {
              chatId,
              username,
              firstName,
              phone: cleanPhone,
              updatedAt: new Date().toISOString(),
            },
            { merge: true }
          );

          await sendTelegramMessage(
            chatId,
            `✅ <b>¡Teléfono vinculado correctamente!</b>\n\n` +
              `Hola <b>${firstName}</b>, tu número terminación <code>${cleanPhone.slice(-4)}</code> ya está conectado a <b>Sutz · Lluvia de Ideas</b>.\n\n` +
              `Aquí recibirás tus códigos de acceso para <b>Creatika</b>, <b>100tek</b> y <b>LAB</b> en cuanto Gerencia los envíe.`,
            {
              inline_keyboard: [[{ text: '🗺️ Abrir Sutz Mundo Virtual', url: `${APP_BASE_URL}/sutz` }]],
            }
          );

          await flushPendingOutboxForPhone(cleanPhone, chatId);
          continue;
        }

        const text = (msg.text || '').trim();
        const lower = text.toLowerCase();

        if (lower.startsWith('/start')) {
          await setDoc(
            doc(db, 'telegram_chats', String(chatId)),
            {
              chatId,
              username,
              firstName,
              updatedAt: new Date().toISOString(),
            },
            { merge: true }
          );

          await sendTelegramMessage(
            chatId,
            `✨ <b>¡Bienvenido a Sutz · Lluvia de Ideas!</b>\n\n` +
              `Soy el asistente oficial para entregarte tus <b>códigos de acceso</b> a los módulos de <b>Creatika</b>, <b>100tek</b> y <b>LAB</b>.\n\n` +
              `👇 Toca el botón de abajo para vincular tu teléfono y recibir tus llaves digitales al instante:`,
            {
              keyboard: [[{ text: '📱 Vincular mi Teléfono para Códigos', request_contact: true }]],
              resize_keyboard: true,
              one_time_keyboard: true,
            }
          );
        } else {
          await sendTelegramMessage(
            chatId,
            `🔑 Usa el botón <b>Vincular mi Teléfono</b> para recibir códigos automáticamente o ingresa a Sutz:`,
            {
              inline_keyboard: [[{ text: '🗺️ Entrar a Sutz', url: `${APP_BASE_URL}/sutz` }]],
            }
          );
        }
      }
    } catch (err) {
      console.error('Error en polling de Telegram:', err.message);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

startOutboxListener();
startTelegramPolling();
