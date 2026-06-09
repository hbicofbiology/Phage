import { Events } from 'discord.js';
import { getQueue } from '../utils/musicQueue.js';
import { buildNowPlayingEmbed, buildNowPlayingComponents } from '../utils/musicEmbeds.js';

export default {
  name: Events.InteractionCreate,
  async execute(interaction) {
    if (!interaction.isButton()) return;

    const { customId, guild, member } = interaction;

    // Queue pagination buttons (handled in queue command collector)
    if (customId.startsWith('queue_')) return;

    // Music control buttons
    if (!customId.startsWith('music_')) return;

    const voiceChannel = member.voice.channel;
    if (!voiceChannel) {
      return interaction.reply({ content: '❌ You need to be in a voice channel to use controls.', ephemeral: true });
    }

    const queue = getQueue(guild);
    if (!queue.current) {
      return interaction.reply({ content: '❌ Nothing is playing.', ephemeral: true });
    }

    await interaction.deferUpdate();

    switch (customId) {
      case 'music_pause':
        queue.isPaused() ? queue.resume() : queue.pause();
        break;

      case 'music_skip':
        queue.skip();
        break;

      case 'music_stop':
        queue.stop();
        break;

      case 'music_shuffle':
        queue.shuffle = !queue.shuffle;
        if (queue.shuffle) queue.shuffleQueue();
        break;

      case 'music_loop':
        queue.loop = !queue.loop;
        if (queue.loop) queue.loopQueue = false;
        break;

      case 'music_loopqueue':
        queue.loopQueue = !queue.loopQueue;
        if (queue.loopQueue) queue.loop = false;
        break;

      case 'music_voldown': {
        const vol = Math.max(10, Math.round(queue.volume * 100) - 10);
        queue.setVolume(vol);
        break;
      }

      case 'music_volup': {
        const vol = Math.min(100, Math.round(queue.volume * 100) + 10);
        queue.setVolume(vol);
        break;
      }

      case 'music_queue':
        // Just show an ephemeral queue summary
        const tracks = queue.tracks.slice(0, 5);
        const preview = tracks.length
          ? tracks.map((t, i) => `\`${i + 1}.\` ${t.title}`).join('\n')
          : 'Queue is empty after this track.';
        return interaction.followUp({ content: `**Up Next:**\n${preview}`, ephemeral: true });

      case 'music_prev':
        // Re-play current from start (play-dl doesn't support seeking back to prev easily)
        if (queue.current) {
          const track = queue.current;
          queue.tracks.unshift(track);
          queue.skip();
        }
        break;
    }

    // Update the now-playing message
    try {
      await interaction.message.edit({
        embeds: [buildNowPlayingEmbed(queue)],
        components: queue.current ? buildNowPlayingComponents(queue) : [],
      });
    } catch {}
  },
};
