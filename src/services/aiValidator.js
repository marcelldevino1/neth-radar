export async function validateBatch(items) {
  const apiKey = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL || 'gemini-4-hydrogen';

  if (!apiKey) {
    throw new Error('GEMINI_API_KEY belum diatur di file .env');
  }

  const formattedItems = items
    .map(
      (item, idx) =>
        `[${idx}] Sumber: ${item.source} | Waktu: ${item.pubDate || '-'} | Judul: ${item.title} | Ringkasan: ${item.content.slice(0, 200)}`
    )
    .join('\n');

  const prompt = `Kamu adalah analis sistem & berita teknologi/infrastruktur IT.
Berikut adalah daftar kandidat berita/status terbaru:

${formattedItems}

Tugasmu:
1. Pilih HANYA item yang merupakan informasi faktual mengenai gangguan layanan (outage/down), pembaruan sistem/API, keamanan siber, atau berita teknologi/e-commerce penting. Tolak promosi, giveaway, candaan, atau berita basi yang tidak relevan.
2. Untuk setiap item yang lolos, buat judul singkat (maksimal 8 kata) dan ringkasan 2 kalimat faktual dalam Bahasa Indonesia.
3. Balas HANYA dalam format JSON array valid seperti contoh berikut (jika tidak ada yang lolos, balas []):
[
  {
    "index": 0,
    "category": "OUTAGE",
    "headline": "Judul singkat maksimal 8 kata",
    "summary": "Ringkasan 2 kalimat faktual dalam Bahasa Indonesia."
  }
]`;

  const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        responseMimeType: 'application/json',
        temperature: 0.1
      }
    })
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Gemini API Error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || '[]';
  return JSON.parse(rawText);
}
