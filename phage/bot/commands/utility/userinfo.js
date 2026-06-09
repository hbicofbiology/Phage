import { embed } from '../../utils/embeds.js';
import { getWarnings } from '../../utils/database.js';

export default {
  name: 'userinfo',
  aliases: ['ui', 'whois'],
  description: 'Get info about a user',
  usage: ';userinfo [@user]',

  async execute(message, args) {
    const target = message.mentions.members.first() ?? message.member;
    const user = target.user;
    const warnings = getWarnings(message.guild.id, user.id);

    const roles = target.roles.cache
      .filter(r => r.id !== message.guild.id)
      .sort((a, b) => b.position - a.position)
      .map(r => r.toString())
      .slice(0, 10)
      .join(', ') || 'None';

    message.reply({
      embeds: [
        embed('primary')
          .setTitle(`${user.username}`)
          .setThumbnail(user.displayAvatarURL({ size: 256 }))
          .addFields(
            { name: 'ID', value: user.id, inline: true },
            { name: 'Nickname', value: target.nickname ?? 'None', inline: true },
            { name: 'Bot', value: user.bot ? 'Yes' : 'No', inline: true },
            { name: 'Account Created', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`, inline: true },
            { name: 'Joined Server', value: `<t:${Math.floor(target.joinedTimestamp / 1000)}:R>`, inline: true },
            { name: 'Warnings', value: `${warnings.length}`, inline: true },
            { name: `Roles (${target.roles.cache.size - 1})`, value: roles, inline: false },
          )
          .setFooter({ text: `Requested by ${message.author.tag}` })
      ]
    });
  },
};
