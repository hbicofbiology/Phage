import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { getQueue } from '../../utils/musicQueue.js';
import { formatDuration } from '../../utils/musicEmbeds.js';

const PAGE_SIZE = 10;

export default {
  name: 'queue',
  aliases: ['q'],
  description: 'Show the current queue',
  usage: ';queue [page]',

  async execute(message, args) {
    const queue = getQueue(message.guild);

    if (!queue.current && queue.tracks.length === 0) {
      return message.reply('📭 The queue is empty.');
    }

    const page = Math.max(1, parseInt(args[0]) || 1);
    const totalPages = Math.max(1, Math.ceil(queue.tracks.length / PAGE_SIZE));
    const clampedPage = Math.min(page, totalPages);

    const sendQueueEmbed = async (pg, msg = null) => {
      const start = (pg - 1) * PAGE_SIZE;
      const slice = queue.tracks.slice(start, start + PAGE_SIZE);

      const embed = new EmbedBuilder()
        .setColor(0x1DB954)
        .setTitle(`📋 Queue — ${message.guild.name}`)
        .setFooter({ text: `Page ${pg}/${totalPages} • ${queue.tracks.length} tracks in queue` });

      if (queue.current) {
        embed.addFields({
          name: '▶️ Now Playing',
          value: `**${queue.current.title}**${queue.current.artist ? ` — ${queue.current.artist}` : ''}${queue.current.duration ? ` [${formatDuration(queue.current.duration)}]` : ''}`,
        });
      }

      if (slice.length) {
        embed.addFields({
          name: 'Up Next',
          value: slice.map((t, i) =>
            `\`${start + i + 1}.\` **${t.title}**${t.artist ? ` — ${t.artist}` : ''}${t.duration ? ` [${formatDuration(t.duration)}]` : ''} • <@${t.requestedBy}>`
          ).join('\n'),
        });
      }

      const row = new ActionRowBuilder().addComponents(
        new ButtonBuilder()
          .setCustomId(`queue_prev_${pg}`)
          .setLabel('◀')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(pg <= 1),
        new ButtonBuilder()
          .setCustomId(`queue_next_${pg}`)
          .setLabel('▶')
          .setStyle(ButtonStyle.Secondary)
          .setDisabled(pg >= totalPages),
      );

      const payload = { embeds: [embed], components: totalPages > 1 ? [row] : [] };

      if (msg) return msg.edit(payload);
      return message.reply(payload);
    };

    const qMsg = await sendQueueEmbed(clampedPage);

    if (totalPages <= 1) return;

    // Pagination collector
    const collector = qMsg.createMessageComponentCollector({ time: 60_000 });
    let currentPage = clampedPage;

    collector.on('collect', async interaction => {
      if (interaction.user.id !== message.author.id) {
        return interaction.reply({ content: '❌ Only the command author can page through this.', ephemeral: true });
      }
      await interaction.deferUpdate();
      if (interaction.customId.startsWith('queue_prev')) currentPage = Math.max(1, currentPage - 1);
      if (interaction.customId.startsWith('queue_next')) currentPage = Math.min(totalPages, currentPage + 1);
      await sendQueueEmbed(currentPage, qMsg);
    });

    collector.on('end', () => {
      qMsg.edit({ components: [] }).catch(() => {});
    });
  },
};
