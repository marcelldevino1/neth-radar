import Parser from 'rss-parser';
import { RSS_FEEDS } from '../config/feeds.js';
import { isLinkSeen, markLinksSeen } from '../db/database.js';

const parser = new Parser({
  timeout: 12000,
  headers: {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
  },
  customFields: {
    item: [
      ['media:content', 'mediaContent', { keepArray: true }],
      ['media:thumbnail', 'mediaThumbnail'],
    ],
  },
});

function extractImageFromRssItem(item) {
  // 1. Cek enclosure (standar RSS untuk gambar)
  if (item.enclosure?.url && /\.(jpg|jpeg|png|webp)|image/i.test(item.enclosure.type || item.enclosure.url)) {
    return item.enclosure.url;
  }

  // 2. Cek media:content
  if (Array.isArray(item.mediaContent) && item.mediaContent.length > 0) {
    const mediaUrl = item.mediaContent[0]?.$?.url;
    if (mediaUrl) return mediaUrl;
  }

  // 3. Cek media:thumbnail
  if (item.mediaThumbnail?.$?.url) {
    return item.mediaThumbnail.$.url;
  }

  // 4. Cari tag <img src="..."> pertama di dalam HTML content/description
  const htmlContent = item['content:encoded'] || item.content || '';
  const imgMatch = htmlContent.match(/<img[^>]+src=["']([^"']+)["']/i);
  if (imgMatch && imgMatch[1] && imgMatch[1].startsWith('http')) {
    return imgMatch[1];
  }

  return null;
}

export async function fetchOgImage(articleUrl) {
  if (!articleUrl || !articleUrl.startsWith('http')) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 6000);

  try {
    const res = await fetch(articleUrl, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      },
    });
    if (!res.ok) return null;

    // Baca sebagian awal HTML (head) agar hemat bandwidth & cepat
    const html = (await res.text()).slice(0, 35000);
    const ogMatch =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i) ||
      html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i);

    if (ogMatch && ogMatch[1] && ogMatch[1].startsWith('http')) {
      return ogMatch[1].replace(/&amp;/g, '&');
    }
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }

  return null;
}

export async function fetchNewCandidates(maxBatchSize = 25) {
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
        imageUrl: extractImageFromRssItem(item),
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

  if (newlyDiscoveredLinks.length > 0) {
    markLinksSeen(newlyDiscoveredLinks);
  }

  candidates.sort(() => Math.random() - 0.5);
  return candidates.slice(0, maxBatchSize);
}