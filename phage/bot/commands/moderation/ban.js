import { PermissionFlagsBits } from 'discord.js';
import { modEmbed, errorEmbed } from '../../utils/embeds.js';
import { logModAction, getGuild } from '../../utils/database.js';

export default {
  name: 'ban',
  aliases: ['b'],
  description: 'Ban a member from the server',
  usage: ';ban <@user> [reason]',
  permissions: [PermissionFlagsBits.BanMembers],
  cooldown: 5000,

  async execute(message, args) {
    const target = message.mentions.members.first();
    if (!target) return message.reply('❌ Please mention a user to ban.');

    if (!target.bannable) return message.reply('❌ I cannot ban that user.');
    if (target.id === message.author.id) return message.reply('❌ You cannot ban yourself.');

    const reason = args.slice(1).join(' ') || 'No reason provided';

    try {
      await target.ban({ reason, deleteMessageSeconds: 86400 });

      logModAction({
        guildId: message.guild.id,
        targetId: target.id,
        moderatorId: message.author.id,
        action: 'ban',
        reason,
      });

      const logEmbed = modEmbed({
        action: 'ban',
        target: target.user.tag,
        moderator: message.author.tag,
        reason,
      });

      // Send to mod log channel if configured
      const guild = getGuild(message.guild.id);
      if (guild.mod_log_channel) {
        const logChannel = message.guild.channels.cache.get(guild.mod_log_channel);
        logChannel?.send({ embeds: [logEmbed] });
      }

      message.reply({ embeds: [logEmbed] });
    } catch (err) {
      message.reply({ embeds: [errorEmbed(`Failed to ban: ${err.message}`)] });
    }
  },
};
