import Database from 'better-sqlite3';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DB_PATH = join(__dirname, '..', '..', 'data', 'bot.db');

// Ensure data directory exists
import { mkdirSync } from 'fs';
mkdirSync(join(__dirname, '..', '..', 'data'), { recursive: true });

export const db = new Database(DB_PATH);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// Create tables
db.exec(`
  -- Guild configuration
  CREATE TABLE IF NOT EXISTS guilds (
    guild_id      TEXT PRIMARY KEY,
    prefix        TEXT NOT NULL DEFAULT ';',
    mod_log_channel TEXT,
    mute_role_id  TEXT,
    created_at    INTEGER DEFAULT (strftime('%s', 'now'))
  );

  -- Warnings / mod actions
  CREATE TABLE IF NOT EXISTS mod_actions (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id      TEXT NOT NULL,
    target_id     TEXT NOT NULL,
    moderator_id  TEXT NOT NULL,
    action        TEXT NOT NULL,   -- warn, mute, kick, ban
    reason        TEXT,
    duration      INTEGER,         -- ms, for timed mutes
    timestamp     INTEGER DEFAULT (strftime('%s', 'now'))
  );

  -- Command usage logs
  CREATE TABLE IF NOT EXISTS command_logs (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id      TEXT NOT NULL,
    user_id       TEXT NOT NULL,
    command       TEXT NOT NULL,
    args          TEXT,
    timestamp     INTEGER NOT NULL
  );

  -- Music history
  CREATE TABLE IF NOT EXISTS music_history (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    guild_id      TEXT NOT NULL,
    user_id       TEXT NOT NULL,
    track_title   TEXT NOT NULL,
    track_artist  TEXT,
    track_duration INTEGER,
    source        TEXT,            -- spotify_meta, soundcloud, youtube
    played_at     INTEGER DEFAULT (strftime('%s', 'now'))
  );
`);

console.log('[Phage DB] SQLite ready');

// Helper: get or create guild config
export function getGuild(guildId) {
  let guild = db.prepare('SELECT * FROM guilds WHERE guild_id = ?').get(guildId);
  if (!guild) {
    db.prepare('INSERT INTO guilds (guild_id) VALUES (?)').run(guildId);
    guild = db.prepare('SELECT * FROM guilds WHERE guild_id = ?').get(guildId);
  }
  return guild;
}

// Helper: log a mod action
export function logModAction({ guildId, targetId, moderatorId, action, reason, duration }) {
  return db.prepare(
    `INSERT INTO mod_actions (guild_id, target_id, moderator_id, action, reason, duration)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(guildId, targetId, moderatorId, action, reason ?? null, duration ?? null);
}

// Helper: get warnings for a user
export function getWarnings(guildId, userId) {
  return db.prepare(
    `SELECT * FROM mod_actions WHERE guild_id = ? AND target_id = ? AND action = 'warn' ORDER BY timestamp DESC`
  ).all(guildId, userId);
}
