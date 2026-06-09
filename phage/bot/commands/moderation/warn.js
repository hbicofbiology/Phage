import { PermissionFlagsBits } from 'discord.js';
import { modEmbed, errorEmbed, embed } from '../../utils/embeds.js';
import { logModAction, getWarnings, getGuild } from '../../utils/database.js';

export default {
  name: 'warn',
  aliases: ['w'],
  description: 'Warn a member',
  usage: ';warn <@user> [reason]',
  permissions: [PermissionFlagsBits.ModerateMembers],
  cooldown: 3000,

  async execute(message, args) {
    const target = message.mentions.members.first();
    if (!target) return message.reply('❌ Please mention a user to warn.');
    if (target.id === message.author.id) return message.reply('❌ You cannot warn yourself.');

    const reason = args.slice(1).join(' ') || 'No reason provided';

    logModAction({
      guildId: message.guild.id,
      targetId: target.id,
      moderatorId: message.author.id,
      action: 'warn',
      reason,
    });

    const warnings = getWarnings(message.guild.id, target.id);

    const logEmbed = modEmbed({
      action: 'warn',
      target: target.user.tag,
      moderator: message.author.tag,
      reason,
    }).addFields({ name: 'Total Warnings', value: `${warnings.length}`, inline: true });

    const guild = getGuild(message.guild.id);
    if (guild.mod_log_channel) {
      const logChannel = message.guild.channels.cache.get(guild.mod_log_channel);
      logChannel?.send({ embeds: [logEmbed] });
    }

    // DM the warned user
    try {
      await target.user.send({
        embeds: [
          embed('warning')
            .setTitle(`⚠️ Warning in ${message.guild.name}`)
            .setDescription(`You have been warned by ${message.author.tag}`)
            .addFields({ name: 'Reason', value: reason })
        ]
      });
    } catch {}

    message.reply({ embeds: [logEmbed] });
  },
};
