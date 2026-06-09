import { EmbedBuilder } from 'discord.js';

export default {
  name: 'help',
  aliases: ['h', 'commands'],
  description: 'Show all commands',
  usage: ';help [command]',

  async execute(message, args, client) {
    const PREFIX = ';';

    // Specific command help
    if (args[0]) {
      const cmd = client.commands.get(args[0].toLowerCase());
      if (!cmd) return message.reply(`❌ Unknown command: \`${args[0]}\``);
      return message.reply({
        embeds: [
          new EmbedBuilder()
            .setColor(0x5865F2)
            .setTitle(`${PREFIX}${cmd.name}`)
            .setDescription(cmd.description ?? 'No description.')
            .addFields(
              { name: 'Usage', value: cmd.usage ?? `${PREFIX}${cmd.name}`, inline: true },
              ...(cmd.aliases?.length ? [{ name: 'Aliases', value: cmd.aliases.map(a => `${PREFIX}${a}`).join(', '), inline: true }] : [])
            )
        ]
      });
    }

    // Full help — group by category
    const categories = {
      '🛡️ Moderation': ['ban', 'kick', 'mute', 'warn'],
      '🔧 Utility': ['ping', 'userinfo', 'serverinfo'],
      '🎵 Music': ['play', 'queue', 'nowplaying', 'skip', 'stop', 'pause', 'resume', 'volume', 'loop', 'loopqueue', 'shuffle', 'remove', 'jump', 'disconnect'],
    };

    const helpEmbed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle('📖 Phage — Commands')
      .setDescription(`Prefix: \`${PREFIX}\` • Use \`${PREFIX}help <command>\` for details`)
      .setFooter({ text: `Phage by hbicofbiology • Requested by ${message.author.tag}` });

    for (const [category, cmds] of Object.entries(categories)) {
      const lines = cmds
        .filter(name => client.commands.has(name))
        .map(name => {
          const cmd = client.commands.get(name);
          return `\`${PREFIX}${name}\` — ${cmd.description ?? ''}`;
        });
      if (lines.length) {
        helpEmbed.addFields({ name: category, value: lines.join('\n'), inline: false });
      }
    }

    message.reply({ embeds: [helpEmbed] });
  },
};
