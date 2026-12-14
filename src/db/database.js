import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dbPath = path.join(__dirname, '../../data/news_cache.db');

const db = new Database(dbPath);

db.exec(`
  CREATE TABLE IF NOT EXISTS processed_posts (
    id TEXT PRIMARY KEY,
    source TEXT,
    title TEXT,
    is_sent INTEGER DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  )
`);

const checkStmt = db.prepare('SELECT id FROM processed_posts WHERE id = ?');
const insertStmt = db.prepare('INSERT OR IGNORE INTO processed_posts (id, source, title, is_sent) VALUES (?, ?, ?, ?)');

export function isAlreadyProcessed(postId) {
  return Boolean(checkStmt.get(postId));
}

export function markAsProcessed(postId, source, title, isSent = false) {
  insertStmt.run(postId, source, title, isSent ? 1 : 0);
}
