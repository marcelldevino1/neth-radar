function escapeHtml(text = '') {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

export async function sendTelegramAlert({ category, headline, summary, source, link }) {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  const chatId = process.env.TELEGRAM_CHAT_ID;

  if (!token || !chatId) {
    throw new Error('TELEGRAM_BOT_TOKEN atau TELEGRAM_CHAT_ID belum diatur di .env');
  }

  const message = [
    `<b>[${escapeHtml(category)}] ${escapeHtml(headline)}</b>`,
    ``,
    `${escapeHtml(summary)}`,
    ``,
    `Sumber: <b>${escapeHtml(source)}</b>`,
    `<a href="${link}">Buka Tautan Asli</a>`
  ].join('\n');

  const url = `https://api.telegram.org/bot${token}/sendMessage`;
  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: message,
      parse_mode: 'HTML',
      disable_web_page_preview: false
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Telegram Error (${response.status}): ${errText}`);
  }
}
