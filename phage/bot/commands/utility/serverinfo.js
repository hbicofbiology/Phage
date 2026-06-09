import { embed } from '../../utils/embeds.js';

export default {
  name: 'serverinfo',
  aliases: ['si', 'server'],
  description: 'Get info about the server',
  usage: ';serverinfo',

  async execute(message) {
    const guild = message.guild;
    await guild.members.fetch();

    const bots = guild.members.cache.filter(m => m.user.bot).size;
    const humans = guild.memberCount - bots;
    const channels = guild.channels.cache;

    message.reply({
      embeds: [
        embed('primary')
          .setTitle(guild.name)
          .setThumbnail(guild.iconURL({ size: 256 }))
          .addFields(
            { name: 'ID', value: guild.id, inline: true },
            { name: 'Owner', value: `<@${guild.ownerId}>`, inline: true },
            { name: 'Created', value: `<t:${Math.floor(guild.createdTimestamp / 1000)}:R>`, inline: true },
            { name: 'Members', value: `👥 ${humans} humans • 🤖 ${bots} bots`, inline: false },
            { name: 'Channels', value: `💬 ${channels.filter(c => c.type === 0).size} text • 🔊 ${channels.filter(c => c.type === 2).size} voice`, inline: false },
            { name: 'Roles', value: `${guild.roles.cache.size}`, inline: true },
            { name: 'Boost Level', value: `Level ${guild.premiumTier}`, inline: true },
            { name: 'Boosts', value: `${guild.premiumSubscriptionCount}`, inline: true },
          )
          .setFooter({ text: `Requested by ${message.author.tag}` })
      ]
    });
  },
};
