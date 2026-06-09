import 'dotenv/config';
import Fastify from 'fastify';
import cors from '@fastify/cors';
import cookie from '@fastify/cookie';
import session from '@fastify/session';

import { authRoutes } from './routes/auth.js';
import { guildRoutes } from './routes/guilds.js';
import { statsRoutes } from './routes/stats.js';
import { userRoutes } from './routes/users.js';

const app = Fastify({ logger: { level: 'warn' } });

// ── Plugins ────────────────────────────────────────────────
await app.register(cors, {
  origin: process.env.DASHBOARD_URL ?? 'http://localhost:5173',
  credentials: true,
});

await app.register(cookie);

await app.register(session, {
  secret: process.env.SESSION_SECRET ?? 'fallback-secret-change-me',
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  },
  saveUninitialized: false,
});

// ── Auth middleware ────────────────────────────────────────
app.decorateRequest('user', null);
app.addHook('preHandler', async (req, reply) => {
  req.user = req.session.user ?? null;
});

// ── Routes ─────────────────────────────────────────────────
await app.register(authRoutes, { prefix: '/auth' });
await app.register(guildRoutes, { prefix: '/guilds' });
await app.register(statsRoutes, { prefix: '/stats' });
await app.register(userRoutes, { prefix: '/users' });

app.get('/health', async () => ({ ok: true }));

// ── Start ──────────────────────────────────────────────────
const PORT = parseInt(process.env.API_PORT ?? '3001');
await app.listen({ port: PORT, host: '0.0.0.0' });
console.log(`[Phage API] Running on http://localhost:${PORT}`);
