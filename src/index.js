import 'dotenv/config';
import http from 'http';
import { fetchNewCandidates } from './services/rssFetcher.js';
import { validateAndSummarizeBatch } from './services/aiValidator.js';
import { sendNewsToChannel } from './services/telegramSender.js';
import { getRecentSentArticles, saveSentArticle } from './db/database.js';
import { startBotCommandListener } from './services/botCommand.js';

const PORT = process.env.PORT || 3000;
const INTERVAL_MINUTES = Number(process.env.CHECK_INTERVAL_MINUTES || 5);
let isRunning = false;

function getTimeStr() {
  return new Date().toTimeString().slice(0, 8).replace(/:/g, '.');
}

async function runRadarCycle() {
  if (isRunning) return;
  isRunning = true;

  try {
    console.log(`[${getTimeStr()}] Memeriksa sumber berita RSS...`);
    const candidates = await fetchNewCandidates(25);

    if (!candidates.length) {
      console.log(`[${getTimeStr()}] Tidak ada artikel baru yang belum diperiksa.`);
      return;
    }

    console.log(`[AI] Memvalidasi ${candidates.length} kandidat berita dalam 1 batch...`);
    const recentSent = getRecentSentArticles(25);
    const approvedArticles = await validateAndSummarizeBatch(candidates, recentSent);

    if (!approvedArticles.length) {
      console.log(`[${getTimeStr()}] Tidak ada kandidat yang lolos kurasi AI.`);
      return;
    }

    for (const article of approvedArticles) {
      await sendNewsToChannel(article);
      saveSentArticle(article);
      console.log(`[SENT] [${article.category}] ${article.title} (${article.source})`);
      await new Promise((r) => setTimeout(r, 1500));
    }
  } catch (err) {
    console.error(`[ERROR] Gagal memproses batch: ${err.message}`);
  } finally {
    isRunning = false;
  }
}

// HTTP Health Check
http
  .createServer((req, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', service: 'neth-radar', uptime: process.uptime() }));
  })
  .listen(PORT, () => {
    console.log(`[HTTP] Health check aktif di port ${PORT}`);
  });

// Jalankan listener command /tanya & /berita
startBotCommandListener();

// Jalankan siklus radar pertama & jadwalkan berkala
runRadarCycle();
setInterval(runRadarCycle, INTERVAL_MINUTES * 60 * 1000);