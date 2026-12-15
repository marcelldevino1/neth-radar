import { fetchOgImage } from './rssFetcher.js';

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite';

export async function validateAndSummarizeBatch(candidates, recentSent = []) {
  if (!candidates.length) return [];

  const recentTitlesText = recentSent.length
    ? recentSent.map((item) => `- [${item.category || 'INFO'}] ${item.title}`).join('\n')
    : '(Belum ada berita yang terkirim sebelumnya)';

  const prompt = `Kamu adalah editor & kurator utama untuk channel Telegram "Neth Radar - Info & Outage".

TUGAS UTAMA:
Evaluasi daftar kandidat berita di bawah ini dan pilih HANYA berita yang penting, aktual, dan berdampak nyata bagi masyarakat maupun operasional bisnis/IT di Indonesia.

KATEGORI YANG VALID (pilih salah satu untuk field "category"):
1. "OUTAGE" -> Gangguan layanan besar (Cloudflare, AWS, Meta/WhatsApp/IG, Google, GitHub, OpenAI, Marketplace Shopee/TikTok/Tokopedia, Bank/Payment Gateway, ISP besar). ABAIKAN maintenance rutin datacenter kecil.
2. "CYBER" -> Serangan siber, kebocoran data (data breach), ransomware, atau kerentanan keamanan kritis.
3. "AI & TECH" -> Rilis model AI baru, pembaruan besar software/platform developer, infrastruktur IT penting.
4. "DIGITAL" -> Kebijakan baru e-commerce/marketplace, regulasi digital/komdigi, aturan iklan digital, tren ekonomi digital.
5. "NASIONAL" -> Berita politik penting, kebijakan pemerintah/undang-undang, ekonomi nasional, keputusan publik berdampak luas di Indonesia.
6. "LALIN & WARGA" -> Info lalu lintas utama (rekayasa lalin, penutupan jalan/tol, demo besar, gangguan KRL/TransJakarta), cuaca ekstrem/bencana alam, atau peristiwa penting warga di Indonesia.

ATURAN ANTI-SPAM & FILTER KUALITAS (SANGAT KETAT):
Berikut adalah daftar 25 berita yang SUDAH terkirim ke channel baru-baru ini:
${recentTitlesText}

- TOLAK kandidat jika inti peristiwanya SAMA dengan salah satu berita di daftar di atas, meskipun judul atau medianya berbeda.
- Dalam batch ini sendiri, jika ada beberapa kandidat yang membahas peristiwa yang sama, pilih HANYA 1 kandidat dengan sumber paling kredibel dan tolak sisanya.
- TOLAK keras berita gosip artis/selebritas, infotainment, ramalan zodiak, kriminal lokal berskala sangat kecil tanpa dampak publik luas, atau clickbait.

FORMAT OUTPUT (WAJIB JSON ARRAY VALID TANPA MARKDOWN \`\`\`):
[
  {
    "index": 0,
    "category": "NASIONAL",
    "title": "Judul ringkas & jelas dalam Bahasa Indonesia (maks 10 kata)",
    "summary": "Ringkasan padat 2-3 kalimat dalam Bahasa Indonesia yang menjelaskan inti kejadian, lokasi (jika ada), dan dampaknya."
  }
]

Jika tidak ada satu pun kandidat yang lolos kriteria, kembalikan array kosong: []

KANDIDAT BERITA:
${JSON.stringify(
  candidates.map((c, idx) => ({
    index: idx,
    source: c.source,
    publishedAt: c.publishedAt,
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

    const validItems = parsed.filter(
      (item) => typeof item.index === 'number' && candidates[item.index]
    );

    return await Promise.all(
      validItems.map(async (item) => {
        const original = candidates[item.index];
        const imageUrl = original.imageUrl || (await fetchOgImage(original.link));
        return {
          category: item.category || 'INFO',
          title: item.title,
          summary: item.summary,
          source: original.source,
          publishedAt: original.publishedAt,
          link: original.link,
          imageUrl,
        };
      })
    );
  } finally {
    clearTimeout(timeout);
  }
}