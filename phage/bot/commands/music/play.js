import playdl from 'play-dl';
import { embed } from '../../utils/embeds.js';
import { getQueue } from '../../utils/musicQueue.js';
import { resolveSpotify } from '../../utils/spotify.js';
import { buildNowPlayingEmbed, buildNowPlayingComponents } from '../../utils/musicEmbeds.js';

export default {
  name: 'play',
  aliases: ['p'],
  description: 'Play a song by name',
  usage: ';play <song name>',
  cooldown: 2000,

  async execute(message, args) {
    if (!args.length) return message.reply('❌ Provide a song name. Usage: `;play Bohemian Rhapsody`');

    const voiceChannel = message.member.voice.channel;
    if (!voiceChannel) return message.reply('❌ You need to be in a voice channel.');

    const botVoice = message.guild.members.me.voice.channel;
    if (botVoice && botVoice.id !== voiceChannel.id) {
      return message.reply('❌ I\'m already playing in a different voice channel.');
    }

    const query = args.join(' ');
    const searching = await message.reply(`🔍 Searching for **${query}**...`);

    try {
      const queue = getQueue(message.guild);

      // Step 1: Try Spotify metadata
      const spotifyMeta = await resolveSpotify(query);

      let track;

      if (spotifyMeta) {
        // Step 2: Search SoundCloud with Spotify's cleaned title
        const scResults = await playdl.search(spotifyMeta.searchQuery, {
          source: { soundcloud: 'tracks' },
          limit: 1,
        });

        if (scResults.length) {
          track = {
            ...spotifyMeta,
            url: scResults[0].url,
            source: 'soundcloud',
            requestedBy: message.author.id,
            requestedByTag: message.author.tag,
          };
        } else {
          // SoundCloud miss → YouTube fallback
          const ytResults = await playdl.search(spotifyMeta.searchQuery, {
            source: { youtube: 'video' },
            limit: 1,
          });
          if (!ytResults.length) {
            return searching.edit(`❌ Could not find audio for **${query}**.`);
          }
          track = {
            ...spotifyMeta,
            url: ytResults[0].url,
            source: 'youtube',
            requestedBy: message.author.id,
            requestedByTag: message.author.tag,
          };
        }
      } else {
        // No Spotify — search SoundCloud directly
        const scResults = await playdl.search(query, {
          source: { soundcloud: 'tracks' },
          limit: 1,
        });

        if (scResults.length) {
          const r = scResults[0];
          track = {
            title: r.name,
            artist: r.user?.name ?? null,
            albumArt: r.thumbnail ?? null,
            duration: r.durationInMs ?? null,
            url: r.url,
            source: 'soundcloud',
            requestedBy: message.author.id,
            requestedByTag: message.author.tag,
          };
        } else {
          // SoundCloud miss → YouTube fallback
          const ytResults = await playdl.search(query, {
            source: { youtube: 'video' },
            limit: 1,
          });
          if (!ytResults.length) {
            return searching.edit(`❌ Could not find **${query}** anywhere.`);
          }
          const r = ytResults[0];
          track = {
            title: r.title,
            artist: r.channel?.name ?? null,
            albumArt: r.thumbnails?.[0]?.url ?? null,
            duration: r.durationInSec ? r.durationInSec * 1000 : null,
            url: r.url,
            source: 'youtube',
            requestedBy: message.author.id,
            requestedByTag: message.author.tag,
          };
        }
      }

      // Join voice if not already
      if (!queue.connection) {
        await queue.join(voiceChannel);
        queue.textChannel = message.channel;
      }

      const wasEmpty = queue.tracks.length === 0 && !queue.current;
      await queue.addTrack(track);

      if (wasEmpty) {
        // Now playing message — send fresh with buttons
        await searching.delete().catch(() => {});
        const npMessage = await message.channel.send({
          embeds: [buildNowPlayingEmbed(queue)],
          components: buildNowPlayingComponents(queue),
        });
        queue.nowPlayingMessage = npMessage;
      } else {
        // Added to queue
        await searching.edit({
          content: null,
          embeds: [
            embed('music')
              .setTitle('➕ Added to Queue')
              .setDescription(`**${track.title}**${track.artist ? ` — ${track.artist}` : ''}`)
              .setThumbnail(track.albumArt ?? null)
              .addFields({ name: 'Position', value: `#${queue.tracks.length}`, inline: true })
              .setFooter({ text: `Requested by ${message.author.tag}` })
          ],
        });
      }

    } catch (err) {
      console.error('[Play]', err);
      searching.edit(`❌ Something went wrong: ${err.message}`);
    }
  },
};
