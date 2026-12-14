import 'dotenv/config';
import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { RSS_SOURCES, PRIORITY_KEYWORDS } from './config/sources.js';
import { isAlreadyProcessed, markAsProcessed } from './db/database.js';
import { fetchFeedItems } from './services/rssFetcher.js';
import { validateBatch } from './services/aiValidator.js';
import { sendTelegramAlert } from './services/telegramBot.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, '../data');
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true });
}

const INTERVAL_MINUTES = Number(process.env.CHECK_INTERVAL_MINUTES) || 5;
const MAX_AGE_HOURS = 24;
const PORT = process.env.PORT || 3000;

function isRecent(pubDate) {
  if (!pubDate) return true;
  const published = new Date(pubDate).getTime();
  if (Number.isNaN(published)) return true;
  return Date.now() - published <= MAX_AGE_HOURS * 60 * 60 * 1000;
}

function matchesKeywords(title, content) {
  const combined = `${title} ${content}`.toLowerCase();
  return PRIORITY_KEYWORDS.some((kw) => combined.includes(kw));
}

async function runRadarCycle() {
  console.log(`[${new Date().toLocaleTimeString('id-ID')}] Memeriksa ${RSS_SOURCES.length} sumber berita...`);
  const candidates = [];

  for (const source of RSS_SOURCES) {
    const items = await fetchFeedItems(source);

    for (const item of items) {
      if (!item.id || isAlreadyProcessed(item.id)) continue;

      if (!isRecent(item.pubDate) || !matchesKeywords(item.title, item.content)) {
        markAsProcessed(item.id, item.source, item.title, false);
        continue;
      }

      candidates.push(item);
    }
  }

  if (candidates.length === 0) {
    console.log('[INFO] Tidak ada kandidat berita baru yang relevan.');
    return;
  }

  const batch = candidates.slice(0, 8);
  console.log(`[AI] Memvalidasi ${batch.length} kandidat berita dalam 1 batch...`);

  try {
    const validatedList = await validateBatch(batch);
    const validIndexes = new Set(validatedList.map((v) => v.index));

    for (const validItem of validatedList) {
      const original = batch[validItem.index];
      if (!original) continue;

      await sendTelegramAlert({
        category: validItem.category,
        headline: validItem.headline,
        summary: validItem.summary,
        source: original.source,
        link: original.link
      });

      markAsProcessed(original.id, original.source, original.title, true);
      console.log(`[SENT] ${validItem.headline} (${original.source})`);

      await new Promise((r) => setTimeout(r, 1000));
    }

    batch.forEach((item, idx) => {
      if (!validIndexes.has(idx)) {
        markAsProcessed(item.id, item.source, item.title, false);
      }
    });
  } catch (err) {
    console.error('[ERROR] Gagal memproses batch:', err.message);
  }
}

// Health check server agar bisa di-hosting 24 jam di Render + UptimeRobot
http.createServer((req, res) => {
  res.writeHead(200, { 'Content-Type': 'application/json' });
  res.end(JSON.stringify({ status: 'ok', service: 'neth-radar', uptime: process.uptime() }));
}).listen(PORT, () => {
  console.log(`[HTTP] Health check aktif di port ${PORT}`);
});

runRadarCycle();
setInterval(runRadarCycle, INTERVAL_MINUTES * 60 * 1000);
