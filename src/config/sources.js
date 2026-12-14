export const RSS_SOURCES = [
  // === 1. STATUS INFRASTRUKTUR & CLOUD (RESMI) ===
  { name: 'GitHub Status', url: 'https://www.githubstatus.com/history.rss' },
  { name: 'Vercel Status', url: 'https://www.vercel-status.com/history.rss' },
  { name: 'Supabase Status', url: 'https://status.supabase.com/history.rss' },
  { name: 'Cloudflare Status', url: 'https://www.cloudflarestatus.com/history.rss' },
  { name: 'Google Cloud Status', url: 'https://status.cloud.google.com/en/feed.atom' },
  { name: 'AWS Status (Global)', url: 'https://status.aws.amazon.com/rss/all.rss' },

  // === 2. X (TWITTER) & BERITA OUTAGE / TECH ===
  {
    name: 'X - Downdetector',
    url: 'https://news.google.com/rss/search?q=site:x.com/downdetector+when:1d&hl=en-US&gl=US&ceid=US:en'
  },
  {
    name: 'X - Kompas.com',
    url: 'https://news.google.com/rss/search?q=site:x.com/kompascom+(whatsapp+OR+error+OR+down+OR+gangguan+OR+meta+OR+google+OR+siber)+when:1d&hl=id&gl=ID&ceid=ID:id'
  },
  {
    name: 'X - Meta & WhatsApp Official',
    url: 'https://news.google.com/rss/search?q=(site:x.com/MetaNewsroom+OR+site:x.com/WhatsApp)+when:1d&hl=en-US&gl=US&ceid=US:en'
  },
  {
    name: 'Kompas Tekno',
    url: 'https://news.google.com/rss/search?q=site:tekno.kompas.com+(whatsapp+OR+meta+OR+google+OR+ai+OR+siber+OR+down+OR+gangguan)+when:1d&hl=id&gl=ID&ceid=ID:id'
  },
  { name: 'Antara Tekno', url: 'https://www.antaranews.com/rss/tekno.xml' },

  // === 3. PLATFORM AI & DEVELOPER UPDATES ===
  { name: 'OpenAI News', url: 'https://openai.com/news/rss.xml' },
  { name: 'Google Developers Blog', url: 'https://developers.googleblog.com/feeds/posts/default' },
  { name: 'Hugging Face Blog', url: 'https://huggingface.co/blog/feed.xml' },
  { name: 'TechCrunch AI', url: 'https://techcrunch.com/category/artificial-intelligence/feed/' },

  // === 4. RECOMMENDED / TRENDING REPOSITORIES ===
  { name: 'GitHub Trending (Daily)', url: 'https://mshibanami.github.io/GitHubTrendingRSS/daily/all.xml' },
  { name: 'GitHub Trending (TS/JS)', url: 'https://mshibanami.github.io/GitHubTrendingRSS/daily/typescript.xml' },

  // === 5. CYBERSECURITY, VIRUS & SERANGAN SIBER ===
  { name: 'BleepingComputer', url: 'https://www.bleepingcomputer.com/feed/' },
  { name: 'The Hacker News', url: 'https://feeds.feedburner.com/TheHackersNews' },
  { name: 'Krebs on Security', url: 'https://krebsonsecurity.com/feed/' }
];

export const PRIORITY_KEYWORDS = [
  // Ekosistem Meta, Google & Layanan Utama
  'whatsapp', 'wa business', 'meta', 'instagram', 'facebook',
  'google', 'gmail', 'youtube', 'android', 'chrome',

  // Cloud, Hosting, Dev Tools & Repo
  'vercel', 'github', 'gitlab', 'supabase', 'firebase', 'cloudflare',
  'aws', 'docker', 'linux', 'ubuntu', 'nginx', 'node.js', 'next.js', 'react',
  'repository', 'open-source', 'open source', 'framework', 'cli', 'sdk',

  // Status Gangguan / Outage
  'outage', 'down', 'error', 'gangguan', 'server', 'api', 'disruption', 'incident', 'degraded',

  // Platform & Model AI
  'ai', 'llm', 'gemini', 'openai', 'gpt', 'claude', 'anthropic',
  'deepseek', 'qwen', 'llama', 'groq', 'ollama', 'agent', 'mcp', 'rag',

  // E-Commerce & Operasional
  'biznet', 'shopee', 'tiktok', 'tokopedia', 'temu',

  // Virus, Malware & Serangan Siber
  'cyber', 'attack', 'serangan', 'hacker', 'breach', 'kebocoran',
  'ransomware', 'malware', 'virus', 'trojan', 'phishing', 'ddos',
  'vulnerability', 'zero-day', 'exploit', 'cve-', 'backdoor', 'botnet', 'scam'
];
