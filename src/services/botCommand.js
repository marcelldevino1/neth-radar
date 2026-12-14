import { getRecentSentArticles } from '../db/database.js';

const BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';
const TG_API = `https://api.telegram.org/bot${BOT_TOKEN}`;

let lastUpdateId = 0;

function sanitizeTelegramHtml(text = '') {
  // Hapus tag HTML yang tidak didukung Telegram dan ubah bold markdown sederhana jika muncul
  return text
    .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
    .replace(/<(?!\/?(b|i|u|s|code|pre|a)\b)[^>]*>/gi, '');
}

async function sendReply(chatId, text, replyToMessageId) {
  const safeText = sanitizeTelegramHtml(text).slice(0, 4000);
  await fetch(`${TG_API}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      chat_id: chatId,
      text: safeText,
      parse_mode: 'HTML',
      reply_to_message_id: replyToMessageId,
      disable_web_page_preview: true,
    }),
  });
}

async function askNewsAI(userQuestion) {
  const recentNews = getRecentSentArticles(15);
  const localContext = recentNews.length
    ? recentNews
        .map((n, i) => `${i + 1}. [${n.category}] ${n.title} — ${n.source} (${n.created_at})`)
        .join('\n')
    : 'Belum ada berita lokal tersimpan.';

  const systemInstruction = `Kamu adalah Neth Radar AI, asisten khusus pencarian dan ringkasan berita IT, teknologi, keamanan siber, bisnis digital, dan status gangguan (outage) layanan.

BATASAN MUTLAK:
1. Kamu HANYA boleh menjawab pertanyaan yang berkaitan dengan BERITA, peristiwa terkini, dunia IT, teknologi, keamanan siber, bisnis/e-commerce, atau status gangguan layanan.
2. Jika pengguna meminta hal di luar topik berita (seperti menulis kode program, mengerjakan soal matematika/tugas, curhat, resep masakan, atau obrolan santai non-berita), TOLAK secara singkat dan sopan:
   "Maaf, saya hanya melayani pencarian dan ringkasan berita terkini seputar IT, teknologi, keamanan siber, dan status layanan."
3. Gunakan Google Search untuk mencari berita terbaru yang akurat sesuai pertanyaan pengguna, dan gabungkan dengan konteks radar internal jika relevan.
4. Format jawaban dalam Bahasa Indonesia yang rapi menggunakan poin-poin singkat. Gunakan tag HTML <b> dan <i> saja (JANGAN gunakan tanda bintang ** atau #).`;

  const prompt = `Konteks 15 berita terakhir di database Neth Radar:\n${localContext}\n\nPertanyaan pengguna: ${userQuestion}`;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
        tools: [{ google_search: {} }],
      }),
    }
  );

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Gemini Search Error (${res.status}): ${errText}`);
  }

  const data = await res.json();
  return (
    data?.candidates?.[0]?.content?.parts
      ?.map((p) => p.text)
      .filter(Boolean)
      .join('\n') || 'Maaf, tidak ditemukan informasi berita yang relevan untuk pencarian tersebut.'
  );
}

export function startBotCommandListener() {
  console.log('[BOT] Listener command Telegram aktif (/tanya, /berita, /terbaru)...');

  async function poll() {
    try {
      const res = await fetch(`${TG_API}/getUpdates?offset=${lastUpdateId + 1}&timeout=25`);
      const data = await res.json();

      if (data.ok && Array.isArray(data.result)) {
        for (const update of data.result) {
          lastUpdateId = update.update_id;
          const msg = update.message;
          if (!msg || !msg.text) continue;

          const text = msg.text.trim();
          const chatId = msg.chat.id;

          if (/^\/(start|help)(?:@\w+)?$/i.test(text)) {
            await sendReply(
              chatId,
              '<b>Neth Radar AI — Pencari Berita & Status IT</b>\n\n' +
                'Gunakan perintah berikut:\n' +
                '• <code>/tanya berita terbaru di dunia IT hari ini apa</code>\n' +
                '• <code>/berita apakah ada gangguan Cloudflare atau WhatsApp hari ini</code>\n' +
                '• <code>/terbaru</code> — Lihat 5 berita terakhir yang ditangkap radar',
              msg.message_id
            );
            continue;
          }

          if (/^\/terbaru(?:@\w+)?$/i.test(text)) {
            const recent = getRecentSentArticles(5);
            if (!recent.length) {
              await sendReply(chatId, 'Belum ada berita yang tercatat di database radar.', msg.message_id);
            } else {
              const list = recent
                .map((r, i) => `${i + 1}. <b>[${r.category}]</b> ${r.title} <i>(${r.source})</i>`)
                .join('\n');
              await sendReply(chatId, `<b>5 Berita Terakhir di Neth Radar:</b>\n\n${list}`, msg.message_id);
            }
            continue;
          }

          const match = text.match(/^\/(tanya|berita)(?:@\w+)?\s+([\s\S]+)/i);
          if (match) {
            const query = match[2].trim();
            await fetch(`${TG_API}/sendChatAction`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ chat_id: chatId, action: 'typing' }),
            });

            try {
              const answer = await askNewsAI(query);
              await sendReply(chatId, answer, msg.message_id);
            } catch (err) {
              console.error('[BOT] Gagal menjawab /tanya:', err.message);
              await sendReply(
                chatId,
                'Maaf, terjadi kendala saat mencari berita. Coba ulangi beberapa saat lagi.',
                msg.message_id
              );
            }
          } else if (/^\/(tanya|berita)(?:@\w+)?$/i.test(text)) {
            await sendReply(
              chatId,
              'Tulis topik berita setelah perintah.\nContoh: <code>/tanya berita terbaru di dunia IT hari ini apa</code>',
              msg.message_id
            );
          }
        }
      }
    } catch (err) {
      console.error('[BOT] Polling error:', err.message);
      await new Promise((r) => setTimeout(r, 3000));
    }

    setImmediate(poll);
  }

  poll();
}