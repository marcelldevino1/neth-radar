import Database from 'better-sqlite3';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const dbPath = path.resolve(__dirname, '../../data/radar.db');

fs.mkdirSync(path.dirname(dbPath), { recursive: true });

const db = new Database(dbPath);
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS seen_links (
    link TEXT PRIMARY KEY,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );

  CREATE TABLE IF NOT EXISTS sent_articles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    summary TEXT,
    source TEXT,
    category TEXT,
    link TEXT,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`);

export function isLinkSeen(link) {
  const row = db.prepare('SELECT 1 FROM seen_links WHERE link = ?').get(link);
  return Boolean(row);
}

export function markLinksSeen(links) {
  const stmt = db.prepare('INSERT OR IGNORE INTO seen_links (link) VALUES (?)');
  const insertMany = db.transaction((items) => {
    for (const link of items) {
      if (link) stmt.run(link);
    }
  });
  insertMany(links);
}

export function saveSentArticle({ title, summary, source, category, link }) {
  db.prepare(
    'INSERT INTO sent_articles (title, summary, source, category, link) VALUES (?, ?, ?, ?, ?)'
  ).run(title, summary, source, category, link);
}

export function getRecentSentArticles(limit = 20) {
  return db
    .prepare(
      'SELECT title, summary, source, category, created_at FROM sent_articles ORDER BY id DESC LIMIT ?'
    )
    .all(limit);
}

export default db;