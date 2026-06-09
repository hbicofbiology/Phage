import { Events } from 'discord.js';
import { db } from '../utils/database.js';

const PREFIX = ';';
const COOLDOWNS = new Map();

export default {
  name: Events.MessageCreate,
  async execute(message, client) {
    // Ignore bots and DMs
    if (message.author.bot || !message.guild) return;

    // Must start with prefix
    if (!message.content.startsWith(PREFIX)) return;

    const args = message.content.slice(PREFIX.length).trim().split(/\s+/);
    const commandName = args.shift().toLowerCase();

    const command = client.commands.get(commandName);
    if (!command) return;

    // Cooldown check
    const cooldownKey = `${command.name}-${message.author.id}`;
    const cooldown = command.cooldown ?? 3000; // default 3s
    if (COOLDOWNS.has(cooldownKey)) {
      const remaining = ((COOLDOWNS.get(cooldownKey) + cooldown) - Date.now()) / 1000;
      if (remaining > 0) {
        return message.reply(`⏳ Slow down — wait **${remaining.toFixed(1)}s** before using \`${PREFIX}${command.name}\` again.`);
      }
    }
    COOLDOWNS.set(cooldownKey, Date.now());
    setTimeout(() => COOLDOWNS.delete(cooldownKey), cooldown);

    // Permission check
    if (command.permissions?.length) {
      const missing = command.permissions.filter(p => !message.member.permissions.has(p));
      if (missing.length) {
        return message.reply(`🚫 You need the following permissions: \`${missing.join(', ')}\``);
      }
    }

    // Log command usage to DB
    try {
      db.prepare(
        `INSERT INTO command_logs (guild_id, user_id, command, args, timestamp)
         VALUES (?, ?, ?, ?, ?)`
      ).run(message.guild.id, message.author.id, command.name, args.join(' '), Date.now());
    } catch (e) {
      // Non-fatal — don't block command execution
    }

    // Execute
    try {
      await command.execute(message, args, client);
    } catch (err) {
      console.error(`[Command Error] ${command.name}:`, err);
      message.reply('❌ Something went wrong running that command.').catch(() => {});
    }
  },
};
