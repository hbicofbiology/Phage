import { PermissionFlagsBits } from 'discord.js';
import { modEmbed, errorEmbed } from '../../utils/embeds.js';
import { logModAction, getGuild } from '../../utils/database.js';

export default {
  name: 'kick',
  aliases: ['k'],
  description: 'Kick a member from the server',
  usage: ';kick <@user> [reason]',
  permissions: [PermissionFlagsBits.KickMembers],
  cooldown: 5000,

  async execute(message, args) {
    const target = message.mentions.members.first();
    if (!target) return message.reply('❌ Please mention a user to kick.');
    if (!target.kickable) return message.reply('❌ I cannot kick that user.');
    if (target.id === message.author.id) return message.reply('❌ You cannot kick yourself.');

    const reason = args.slice(1).join(' ') || 'No reason provided';

    try {
      await target.kick(reason);

      logModAction({
        guildId: message.guild.id,
        targetId: target.id,
        moderatorId: message.author.id,
        action: 'kick',
        reason,
      });

      const logEmbed = modEmbed({
        action: 'kick',
        target: target.user.tag,
        moderator: message.author.tag,
        reason,
      });

      const guild = getGuild(message.guild.id);
      if (guild.mod_log_channel) {
        const logChannel = message.guild.channels.cache.get(guild.mod_log_channel);
        logChannel?.send({ embeds: [logEmbed] });
      }

      message.reply({ embeds: [logEmbed] });
    } catch (err) {
      message.reply({ embeds: [errorEmbed(`Failed to kick: ${err.message}`)] });
    }
  },
};
