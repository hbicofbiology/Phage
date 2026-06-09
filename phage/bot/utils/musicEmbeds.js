import { EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { AudioPlayerStatus } from '@discordjs/voice';

export function buildNowPlayingEmbed(queue) {
  const track = queue.current;
  if (!track) return new EmbedBuilder().setDescription('Nothing playing.');

  const paused = queue.isPaused();
  const statusIcon = paused ? '⏸' : '▶️';

  const embed = new EmbedBuilder()
    .setColor(0x1DB954) // Spotify green
    .setAuthor({ name: `${statusIcon} Now Playing` })
    .setTitle(track.title)
    .setURL(track.spotifyUrl ?? track.url ?? null)
    .setFooter({
      text: [
        `Requested by ${track.requestedByTag}`,
        queue.loop ? '🔂 Loop' : null,
        queue.loopQueue ? '🔁 Loop Queue' : null,
        queue.shuffle ? '🔀 Shuffle' : null,
        `Vol: ${Math.round(queue.volume * 100)}%`,
        queue.tracks.length > 0 ? `Queue: ${queue.tracks.length} track${queue.tracks.length !== 1 ? 's' : ''}` : null,
      ].filter(Boolean).join('  •  ')
    });

  if (track.artist) embed.setDescription(`by **${track.artist}**`);
  if (track.albumArt) embed.setThumbnail(track.albumArt);
  if (track.album) embed.addFields({ name: 'Album', value: track.album, inline: true });
  if (track.duration) {
    embed.addFields({ name: 'Duration', value: formatDuration(track.duration), inline: true });
  }

  return embed;
}

export function buildNowPlayingComponents(queue) {
  const paused = queue.isPaused();

  const row = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('music_prev')
      .setEmoji('⏮')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('music_pause')
      .setEmoji(paused ? '▶️' : '⏸')
      .setStyle(paused ? ButtonStyle.Success : ButtonStyle.Primary),
    new ButtonBuilder()
      .setCustomId('music_skip')
      .setEmoji('⏭')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('music_shuffle')
      .setEmoji('🔀')
      .setStyle(queue.shuffle ? ButtonStyle.Success : ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('music_loop')
      .setEmoji('🔂')
      .setStyle(queue.loop ? ButtonStyle.Success : ButtonStyle.Secondary),
  );

  const row2 = new ActionRowBuilder().addComponents(
    new ButtonBuilder()
      .setCustomId('music_loopqueue')
      .setEmoji('🔁')
      .setStyle(queue.loopQueue ? ButtonStyle.Success : ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('music_voldown')
      .setEmoji('🔉')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('music_volup')
      .setEmoji('🔊')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('music_queue')
      .setEmoji('📋')
      .setStyle(ButtonStyle.Secondary),
    new ButtonBuilder()
      .setCustomId('music_stop')
      .setEmoji('⏹')
      .setStyle(ButtonStyle.Danger),
  );

  return [row, row2];
}

export function formatDuration(ms) {
  const totalSec = Math.floor(ms / 1000);
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  return h > 0
    ? `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
    : `${m}:${String(s).padStart(2, '0')}`;
}
