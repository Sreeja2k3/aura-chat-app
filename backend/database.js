import sqlite3 from 'sqlite3';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const dbPath = join(__dirname, 'chat.db');

// Enable verbose mode for better logging
const sqlite = sqlite3.verbose();
const db = new sqlite.Database(dbPath, (err) => {
  if (err) {
    console.error('Error connecting to SQLite database:', err.message);
  } else {
    console.log('Connected to the SQLite database.');
  }
});

// Helper function to execute queries that don't return rows (run)
const dbRun = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.run(query, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
};

// Helper function to fetch all rows (all)
const dbAll = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.all(query, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows);
    });
  });
};

// Helper function to fetch a single row (get)
const dbGet = (query, params = []) => {
  return new Promise((resolve, reject) => {
    db.get(query, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
};

// Initialize database schema
export async function initializeDatabase() {
  await dbRun(`
    CREATE TABLE IF NOT EXISTS users (
      username TEXT PRIMARY KEY,
      status TEXT DEFAULT 'offline',
      last_seen DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  await dbRun(`
    CREATE TABLE IF NOT EXISTS messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      sender TEXT NOT NULL,
      content TEXT NOT NULL,
      timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
      status TEXT DEFAULT 'sent'
    )
  `);

  console.log('Database tables verified/created successfully.');
}

// Save a new message
export async function saveMessage(sender, content, status = 'sent') {
  const query = `
    INSERT INTO messages (sender, content, status, timestamp) 
    VALUES (?, ?, ?, datetime('now', 'localtime'))
  `;
  const result = await dbRun(query, [sender, content, status]);
  // Fetch the saved message to return correct timestamp and id
  return await dbGet(`SELECT * FROM messages WHERE id = ?`, [result.id]);
}

// Fetch message history
export async function getMessages(limit = 100) {
  // Fetch latest messages, but return them in ascending order
  const rows = await dbAll(`
    SELECT * FROM (
      SELECT * FROM messages ORDER BY id DESC LIMIT ?
    ) ORDER BY id ASC
  `, [limit]);
  return rows;
}

// Mark all messages as read
export async function markMessagesAsRead(excludeSender) {
  const query = `
    UPDATE messages 
    SET status = 'read' 
    WHERE status != 'read' AND sender != ?
  `;
  return await dbRun(query, [excludeSender]);
}

// Upsert a user and set status
export async function setUserStatus(username, status) {
  const query = `
    INSERT INTO users (username, status, last_seen)
    VALUES (?, ?, datetime('now', 'localtime'))
    ON CONFLICT(username) DO UPDATE SET
      status = excluded.status,
      last_seen = datetime('now', 'localtime')
  `;
  await dbRun(query, [username, status]);
}

// Get list of all users and their statuses
export async function getUsersList() {
  return await dbAll(`SELECT username, status, last_seen FROM users ORDER BY username ASC`);
}

// Reset all users to offline (useful on server start)
export async function resetAllUsersOffline() {
  await dbRun(`UPDATE users SET status = 'offline'`);
}
