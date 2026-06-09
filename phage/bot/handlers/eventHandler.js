import { readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export async function loadEvents(client) {
  const eventsPath = join(__dirname, '..', 'events');
  const files = readdirSync(eventsPath).filter(f => f.endsWith('.js'));

  let loaded = 0;

  for (const file of files) {
    const event = await import(join(eventsPath, file));
    const evt = event.default;

    if (!evt?.name || !evt?.execute) {
      console.warn(`[Events] Skipping ${file} — missing name or execute`);
      continue;
    }

    if (evt.once) {
      client.once(evt.name, (...args) => evt.execute(...args, client));
    } else {
      client.on(evt.name, (...args) => evt.execute(...args, client));
    }

    loaded++;
  }

  console.log(`[Events] Loaded ${loaded} events`);
}
