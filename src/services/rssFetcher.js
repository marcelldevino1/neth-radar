import Parser from 'rss-parser';
import { RSS_FEEDS } from '../config/feeds.js';
import { isLinkSeen, markLinksSeen } from '../db/database.js';

const parser = new Parser({
  timeout: 12000,
  headers: {
    'User-Agent': 'Mozilla/5.0 (compatible; NethRadarBot/1.1)',
  },
});

export async function fetchNewCandidates(maxBatchSize = 20) {
  const candidates = [];
  const newlyDiscoveredLinks = [];

  const results = await Promise.allSettled(
    RSS_FEEDS.map(async (feed) => {
      const parsed = await parser.parseURL(feed.url);
      const items = (parsed.items || []).slice(0, 4);
      return items.map((item) => ({
        source: feed.name,
        title: (item.title || '').trim(),
        link: (item.link || item.guid || '').trim(),
        snippet: (item.contentSnippet || item.content || '')
          .replace(/<[^>]*>/g, ' ')
          .replace(/\s+/g, ' ')
          .trim()
          .slice(0, 350),
        pubDate: item.isoDate || item.pubDate || '',
      }));
    })
  );

  for (const res of results) {
    if (res.status !== 'fulfilled') continue;
    for (const item of res.value) {
      if (!item.link || !item.title) continue;
      if (isLinkSeen(item.link)) continue;

      newlyDiscoveredLinks.push(item.link);
      candidates.push(item);
    }
  }

  // Tandai seluruh link yang baru ditemukan agar tidak dicek ulang di siklus berikutnya
  if (newlyDiscoveredLinks.length > 0) {
    markLinksSeen(newlyDiscoveredLinks);
  }

  // Acak urutan sedikit agar satu sumber tidak mendominasi slice batch
  candidates.sort(() => Math.random() - 0.5);

  return candidates.slice(0, maxBatchSize);
}