const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const CHAT_ID = process.env.TELEGRAM_CHAT_ID;

function escapeHtml(str = '') {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function sendNewsToChannel(article) {
  const category = escapeHtml(article.category || 'INFO');
  const title = escapeHtml(article.title);
  const summary = escapeHtml(article.summary);
  const source = escapeHtml(article.source);
  const publishedAt = escapeHtml(article.publishedAt || 'Baru saja');
  const link = article.link;

  const message =
    `<b>[${category}] ${title}</b>\n\n` +
    `${summary}\n\n` +
    `Sumber: <b>${source}</b>\n` +
    `Rilis: <i>${publishedAt}</i>\n` +
    `<a href="${link}">Buka Tautan Asli</a>`;

  if (article.imageUrl) {
    try {
      const photoRes = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendPhoto`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: CHAT_ID,
          photo: article.imageUrl,
          caption: message.slice(0, 1024),
          parse_mode: 'HTML',
        }),
      });

      if (photoRes.ok) {
        return;
      }
    } catch {
      // Lanjut fallback ke sendMessage
    }
  }

  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: CHAT_ID,
      text: message,
      parse_mode: 'HTML',
      disable_web_page_preview: true,
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Telegram Error (${res.status}): ${errText}`);
  }
}