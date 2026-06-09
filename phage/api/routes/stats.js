import Database from 'better-sqlite3';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const db = new Database(join(__dirname, '..', '..', 'data', 'bot.db'));

function requireAuth(req, reply) {
  if (!req.user) { reply.status(401).send({ error: 'Unauthorized' }); return false; }
  return true;
}

export async function statsRoutes(app) {
  // GET /stats/:guildId — command usage, music history stats
  app.get('/:guildId', async (req, reply) => {
    if (!requireAuth(req, reply)) return;

    const { guildId } = req.params;

    const topCommands = db.prepare(
      `SELECT command, COUNT(*) as uses FROM command_logs WHERE guild_id = ? GROUP BY command ORDER BY uses DESC LIMIT 10`
    ).all(guildId);

    const topTracks = db.prepare(
      `SELECT track_title, track_artist, COUNT(*) as plays FROM music_history WHERE guild_id = ? GROUP BY track_title ORDER BY plays DESC LIMIT 10`
    ).all(guildId);

    const commandsOverTime = db.prepare(
      `SELECT date(timestamp, 'unixepoch') as day, COUNT(*) as count
       FROM command_logs WHERE guild_id = ?
       GROUP BY day ORDER BY day DESC LIMIT 30`
    ).all(guildId);

    const modActionCounts = db.prepare(
      `SELECT action, COUNT(*) as count FROM mod_actions WHERE guild_id = ? GROUP BY action`
    ).all(guildId);

    return { topCommands, topTracks, commandsOverTime, modActionCounts };
  });
}

export async function userRoutes(app) {
  // GET /users/:guildId/:userId — user mod history
  app.get('/:guildId/:userId', async (req, reply) => {
    if (!requireAuth(req, reply)) return;

    const { guildId, userId } = req.params;

    const modHistory = db.prepare(
      `SELECT * FROM mod_actions WHERE guild_id = ? AND target_id = ? ORDER BY timestamp DESC`
    ).all(guildId, userId);

    const commandUsage = db.prepare(
      `SELECT command, COUNT(*) as uses FROM command_logs WHERE guild_id = ? AND user_id = ? GROUP BY command ORDER BY uses DESC`
    ).all(guildId, userId);

    const musicHistory = db.prepare(
      `SELECT * FROM music_history WHERE guild_id = ? AND user_id = ? ORDER BY played_at DESC LIMIT 20`
    ).all(guildId, userId);

    return { modHistory, commandUsage, musicHistory };
  });
}
