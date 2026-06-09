import fetch from 'node-fetch';

const DISCORD_API = 'https://discord.com/api/v10';

export async function authRoutes(app) {
  // Step 1: Redirect to Discord OAuth2
  app.get('/login', async (req, reply) => {
    const params = new URLSearchParams({
      client_id: process.env.DISCORD_CLIENT_ID,
      redirect_uri: process.env.DISCORD_REDIRECT_URI,
      response_type: 'code',
      scope: 'identify guilds',
    });
    return reply.redirect(`https://discord.com/api/oauth2/authorize?${params}`);
  });

  // Step 2: Handle callback, exchange code for token, fetch user
  app.get('/callback', async (req, reply) => {
    const { code } = req.query;
    if (!code) return reply.status(400).send({ error: 'Missing code' });

    try {
      // Exchange code for access token
      const tokenRes = await fetch(`${DISCORD_API}/oauth2/token`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({
          client_id: process.env.DISCORD_CLIENT_ID,
          client_secret: process.env.DISCORD_CLIENT_SECRET,
          grant_type: 'authorization_code',
          code,
          redirect_uri: process.env.DISCORD_REDIRECT_URI,
        }),
      });

      const tokenData = await tokenRes.json();
      if (tokenData.error) return reply.status(400).send(tokenData);

      // Fetch user info
      const userRes = await fetch(`${DISCORD_API}/users/@me`, {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const user = await userRes.json();

      // Fetch user guilds
      const guildsRes = await fetch(`${DISCORD_API}/users/@me/guilds`, {
        headers: { Authorization: `Bearer ${tokenData.access_token}` },
      });
      const guilds = await guildsRes.json();

      // Store in session
      req.session.user = {
        id: user.id,
        username: user.username,
        discriminator: user.discriminator,
        avatar: user.avatar,
        accessToken: tokenData.access_token,
        guilds,
      };

      return reply.redirect(`${process.env.DASHBOARD_URL ?? 'http://localhost:5173'}/dashboard`);
    } catch (err) {
      console.error('[Auth] OAuth2 error:', err);
      return reply.status(500).send({ error: 'OAuth2 failed' });
    }
  });

  // GET /auth/me — return current session user
  app.get('/me', async (req, reply) => {
    if (!req.user) return reply.status(401).send({ error: 'Not logged in' });
    const { accessToken, ...safeUser } = req.user;
    return safeUser;
  });

  // POST /auth/logout
  app.post('/logout', async (req, reply) => {
    await req.session.destroy();
    return { ok: true };
  });
}
