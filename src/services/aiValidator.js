const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

export async function validateAndSummarizeBatch(candidates, recentSent = []) {
  if (!candidates.length) return [];

  const recentTitlesText = recentSent.length
    ? recentSent.map((item) => `- [${item.category || 'INFO'}] ${item.title}`).join('\n')
    : '(Belum ada berita yang terkirim sebelumnya)';

  const prompt = `Kamu adalah editor & kurator utama untuk channel Telegram "Neth Radar - Info & Outage".

TUGAS UTAMA:
Evaluasi daftar kandidat berita di bawah ini dan pilih HANYA berita yang benar-benar penting, aktual, dan layak dibaca oleh tim IT, e-commerce, dan operasional bisnis digital.

KATEGORI YANG VALID (pilih salah satu untuk field "category"):
1. "OUTAGE" -> Gangguan layanan besar (Cloudflare, AWS, Meta/WhatsApp/IG, Google, GitHub, OpenAI, Marketplace Shopee/TikTok/Tokopedia, Bank/Payment Gateway, ISP besar). ABAIKAN pemeliharaan terjadwal (Scheduled Maintenance) rutin datacenter kecil.
2. "CYBER" -> Serangan siber, kebocoran data (data breach), ransomware, atau kerentanan keamanan kritis.
3. "AI & TECH" -> Rilis model AI baru, pembaruan besar software/platform developer, gadget/infrastruktur IT penting.
4. "DIGITAL" -> Kebijakan baru e-commerce/marketplace, regulasi digital/komdigi, perubahan algoritma/aturan iklan (Meta Ads/TikTok), tren ekonomi digital.

ATURAN ANTI-SPAM & ANTI-DUPLIKAT (SANGAT KETAT):
Berikut adalah daftar 20 berita yang SUDAH terkirim ke channel baru-baru ini:
${recentTitlesText}

- TOLAK kandidat jika inti peristiwanya SAMA dengan salah satu berita di daftar di atas, meskipun judul atau medianya berbeda (contoh: jika sudah ada berita tentang WhatsApp/Meta down hari ini, tolak semua berita lain tentang WhatsApp/Facebook/Instagram error dari media lain).
- Dalam batch ini sendiri, jika ada beberapa kandidat yang membahas peristiwa yang sama, pilih HANYA 1 kandidat dengan sumber terbaik dan tolak sisanya.
- Tolak berita clickbait, gosip selebritas, promo belanja receh, atau artikel opini ringan.

FORMAT OUTPUT (WAJIB JSON ARRAY VALID TANPA MARKDOWN \`\`\`):
[
  {
    "index": 0,
    "category": "AI & TECH",
    "title": "Judul ringkas & jelas dalam Bahasa Indonesia (maks 10 kata)",
    "summary": "Ringkasan padat 2-3 kalimat dalam Bahasa Indonesia yang menjelaskan apa yang terjadi dan dampaknya."
  }
]

Jika tidak ada satu pun kandidat yang lolos kriteria, kembalikan array kosong: []

KANDIDAT BERITA:
${JSON.stringify(
  candidates.map((c, idx) => ({
    index: idx,
    source: c.source,
    title: c.title,
    snippet: c.snippet,
  }))
)}`;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30000);

  try {
    const res = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({
          contents: [{ role: 'user', parts: [{ text: prompt }] }],
          generationConfig: {
            temperature: 0.2,
            responseMimeType: 'application/json',
          },
        }),
      }
    );

    if (!res.ok) {
      const errText = await res.text();
      throw new Error(`Gemini API Error (${res.status}): ${errText}`);
    }

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
    const cleaned = rawText.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(cleaned);

    if (!Array.isArray(parsed)) return [];

    return parsed
      .filter((item) => typeof item.index === 'number' && candidates[item.index])
      .map((item) => ({
        category: item.category || 'INFO',
        title: item.title,
        summary: item.summary,
        source: candidates[item.index].source,
        link: candidates[item.index].link,
      }));
  } finally {
    clearTimeout(timeout);
  }
}