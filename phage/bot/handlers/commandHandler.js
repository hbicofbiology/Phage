import { readdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));

export async function loadCommands(client) {
  const commandsPath = join(__dirname, '..', 'commands');
  const categories = readdirSync(commandsPath);

  let loaded = 0;

  for (const category of categories) {
    const categoryPath = join(commandsPath, category);
    const files = readdirSync(categoryPath).filter(f => f.endsWith('.js'));

    for (const file of files) {
      const command = await import(join(categoryPath, file));
      const cmd = command.default;

      if (!cmd?.name || !cmd?.execute) {
        console.warn(`[Commands] Skipping ${file} — missing name or execute`);
        continue;
      }

      client.commands.set(cmd.name, cmd);

      // Register aliases if defined
      if (cmd.aliases?.length) {
        for (const alias of cmd.aliases) {
          client.commands.set(alias, cmd);
        }
      }

      loaded++;
    }
  }

  console.log(`[Commands] Loaded ${loaded} commands`);
}
