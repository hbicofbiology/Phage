import Database from 'better-sqlite3';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const db = new Database(join(__dirname, '..', '..', 'data', 'bot.db'));

function requireAuth(req, reply) {
  if (!req.user) { reply.status(401).send({ error: 'Unauthorized' }); return false; }
  return true;
}

export async function guildRoutes(app) {
  // GET /guilds — return guilds the user shares with the bot
  app.get('/', async (req, reply) => {
    if (!requireAuth(req, reply)) return;

    const userGuilds = req.user.guilds ?? [];
    // Filter to guilds user has Manage Guild permission in
    const managed = userGuilds.filter(g => (BigInt(g.permissions) & BigInt(0x20)) !== BigInt(0));

    // Cross-reference with our DB to see which ones the bot is in
    const botGuildIds = db.prepare('SELECT guild_id FROM guilds').all().map(r => r.guild_id);
    const mutual = managed.filter(g => botGuildIds.includes(g.id));

    return mutual.map(g => ({
      id: g.id,
      name: g.name,
      icon: g.icon,
    }));
  });

  // GET /guilds/:id — get guild config
  app.get('/:id', async (req, reply) => {
    if (!requireAuth(req, reply)) return;
    const guild = db.prepare('SELECT * FROM guilds WHERE guild_id = ?').get(req.params.id);
    if (!guild) return reply.status(404).send({ error: 'Guild not found' });
    return guild;
  });

  // PATCH /guilds/:id — update guild config
  app.patch('/:id', async (req, reply) => {
    if (!requireAuth(req, reply)) return;
    const { mod_log_channel, prefix } = req.body ?? {};

    db.prepare(
      `UPDATE guilds SET
        mod_log_channel = COALESCE(?, mod_log_channel),
        prefix = COALESCE(?, prefix)
       WHERE guild_id = ?`
    ).run(mod_log_channel ?? null, prefix ?? null, req.params.id);

    return { ok: true };
  });

  // GET /guilds/:id/modlogs — recent mod actions
  app.get('/:id/modlogs', async (req, reply) => {
    if (!requireAuth(req, reply)) return;
    const limit = Math.min(parseInt(req.query.limit ?? '50'), 200);
    const rows = db.prepare(
      `SELECT * FROM mod_actions WHERE guild_id = ? ORDER BY timestamp DESC LIMIT ?`
    ).all(req.params.id, limit);
    return rows;
  });
}
