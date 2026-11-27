// Vercel serverless function: принимает задачу и шлёт в Telegram
function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return `${d}-${m}-${y}`;   // любимый формат: день-месяц-год
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Только POST' });
  }

  const { secret, title, description, deadline, priority } = req.body || {};

  // защита от левых запросов
  if (!process.env.API_SECRET || secret !== process.env.API_SECRET) {
    return res.status(403).json({ error: 'Неверный секретный ключ' });
  }
  if (!title || !title.trim()) {
    return res.status(400).json({ error: 'Поле «Что сделать» пустое' });
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;
  if (!token || !chatId) {
    return res.status(500).json({ error: 'На сервере не задан токен или chat_id' });
  }

  const lines = [`🆕 <b>Новая задача</b>: ${title}`];
  if (description && description.trim()) lines.push(`📝 ${description.trim()}`);
  if (deadline) lines.push(`📅 Дедлайн: ${formatDate(deadline)}`);
  if (priority) lines.push(`⚡ Приоритет: ${priority}`);
  lines.push(`🕒 ${new Date().toLocaleString('ru-RU', { timeZone: 'Europe/Moscow' })}`);

  try {
    const resp = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ chat_id: chatId, text: lines.join('\n'), parse_mode: 'HTML' }),
    });
    const data = await resp.json();
    if (!data.ok) {
      return res.status(502).json({ error: 'Telegram отклонил', details: data.description });
    }
    return res.status(200).json({ ok: true });
  } catch (e) {
    return res.status(500).json({ error: e.message });
  }
}
