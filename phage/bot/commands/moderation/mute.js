import { PermissionFlagsBits } from 'discord.js';
import { modEmbed, errorEmbed } from '../../utils/embeds.js';
import { logModAction, getGuild } from '../../utils/database.js';

// Parse duration strings like "10m", "2h", "1d"
function parseDuration(str) {
  const units = { s: 1000, m: 60000, h: 3600000, d: 86400000 };
  const match = str?.match(/^(\d+)([smhd])$/i);
  if (!match) return null;
  return parseInt(match[1]) * (units[match[2].toLowerCase()] ?? 0);
}

export default {
  name: 'mute',
  aliases: ['timeout', 'to'],
  description: 'Timeout (mute) a member',
  usage: ';mute <@user> <duration: 10m/2h/1d> [reason]',
  permissions: [PermissionFlagsBits.ModerateMembers],
  cooldown: 5000,

  async execute(message, args) {
    const target = message.mentions.members.first();
    if (!target) return message.reply('❌ Please mention a user to mute.');

    const duration = parseDuration(args[1]);
    if (!duration) return message.reply('❌ Invalid duration. Examples: `10m`, `2h`, `1d`');

    // Discord max timeout is 28 days
    if (duration > 28 * 24 * 60 * 60 * 1000) {
      return message.reply('❌ Max timeout duration is 28 days.');
    }

    const reason = args.slice(2).join(' ') || 'No reason provided';

    try {
      await target.timeout(duration, reason);

      logModAction({
        guildId: message.guild.id,
        targetId: target.id,
        moderatorId: message.author.id,
        action: 'mute',
        reason,
        duration,
      });

      const logEmbed = modEmbed({
        action: 'mute',
        target: target.user.tag,
        moderator: message.author.tag,
        reason,
        duration: args[1],
      });

      const guild = getGuild(message.guild.id);
      if (guild.mod_log_channel) {
        const logChannel = message.guild.channels.cache.get(guild.mod_log_channel);
        logChannel?.send({ embeds: [logEmbed] });
      }

      message.reply({ embeds: [logEmbed] });
    } catch (err) {
      message.reply({ embeds: [errorEmbed(`Failed to mute: ${err.message}`)] });
    }
  },
};
