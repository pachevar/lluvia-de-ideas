export const CONTACT = {
  email: import.meta.env.VITE_CONTACT_EMAIL || 'contacto@bingotenango.com',
  whatsappPhone: import.meta.env.VITE_SUPPORT_WHATSAPP || '50246741239',
  telegramBotUsername: import.meta.env.VITE_TELEGRAM_BOT_USERNAME || 'Bingotenangobot',
};

export const PUBLIC_APP_URL = (
  import.meta.env.VITE_PUBLIC_APP_URL ||
  (typeof window !== 'undefined' ? window.location.origin : 'https://bingotenango.web.app')
).replace(/\/+$/, '');
