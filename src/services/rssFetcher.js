import Parser from 'rss-parser';

const parser = new Parser({
  timeout: 12000,
  headers: {
    'User-Agent': 'Mozilla/5.0 (compatible; NethRadarBot/1.0)'
  }
});

export async function fetchFeedItems(source) {
  try {
    const feed = await parser.parseURL(source.url);
    return (feed.items || []).slice(0, 5).map((item) => ({
      id: item.guid || item.id || item.link,
      source: source.name,
      title: item.title?.trim() || '',
      content: (item.contentSnippet || item.content || '').trim(),
      link: item.link || '',
      pubDate: item.pubDate || item.isoDate || ''
    }));
  } catch (error) {
    console.warn(`[WARN] Gagal mengambil feed ${source.name}: ${error.message}`);
    return [];
  }
}
