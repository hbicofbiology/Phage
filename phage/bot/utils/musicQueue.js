import {
  createAudioPlayer,
  createAudioResource,
  joinVoiceChannel,
  AudioPlayerStatus,
  VoiceConnectionStatus,
  entersState,
  NoSubscriberBehavior,
} from '@discordjs/voice';
import playdl from 'play-dl';
import { db } from '../utils/database.js';
import { buildNowPlayingEmbed, buildNowPlayingComponents } from '../utils/musicEmbeds.js';

export class MusicQueue {
  constructor(guild) {
    this.guild = guild;
    this.tracks = [];
    this.current = null;
    this.player = createAudioPlayer({
      behaviors: { noSubscriber: NoSubscriberBehavior.Pause }
    });
    this.connection = null;
    this.textChannel = null;
    this.nowPlayingMessage = null;
    this.volume = 0.8;
    this.loop = false;    // loop current track
    this.loopQueue = false; // loop whole queue
    this.shuffle = false;

    this._bindPlayerEvents();
  }

  _bindPlayerEvents() {
    this.player.on(AudioPlayerStatus.Idle, () => {
      if (this.loop && this.current) {
        // Re-play the same track
        this._play(this.current);
      } else {
        if (this.loopQueue && this.current) {
          this.tracks.push(this.current);
        }
        this._advance();
      }
    });

    this.player.on('error', err => {
      console.error('[Music] Player error:', err.message);
      this._advance();
    });
  }

  async join(voiceChannel) {
    this.connection = joinVoiceChannel({
      channelId: voiceChannel.id,
      guildId: voiceChannel.guild.id,
      adapterCreator: voiceChannel.guild.voiceAdapterCreator,
    });

    try {
      await entersState(this.connection, VoiceConnectionStatus.Ready, 10_000);
    } catch {
      this.connection.destroy();
      throw new Error('Failed to join voice channel.');
    }

    this.connection.subscribe(this.player);

    this.connection.on(VoiceConnectionStatus.Disconnected, async () => {
      try {
        await Promise.race([
          entersState(this.connection, VoiceConnectionStatus.Signalling, 5_000),
          entersState(this.connection, VoiceConnectionStatus.Connecting, 5_000),
        ]);
      } catch {
        this.destroy();
      }
    });
  }

  async addTrack(track) {
    this.tracks.push(track);
    if (this.player.state.status === AudioPlayerStatus.Idle && !this.current) {
      this._advance();
    }
  }

  async _advance() {
    if (this.tracks.length === 0) {
      this.current = null;
      this._updateNowPlaying();
      // Auto-disconnect after 3 minutes of inactivity
      setTimeout(() => {
        if (this.player.state.status === AudioPlayerStatus.Idle) {
          this.destroy();
        }
      }, 180_000);
      return;
    }

    if (this.shuffle) {
      const idx = Math.floor(Math.random() * this.tracks.length);
      [this.tracks[0], this.tracks[idx]] = [this.tracks[idx], this.tracks[0]];
    }

    this.current = this.tracks.shift();
    await this._play(this.current);
  }

  async _play(track) {
    try {
      let stream;

      if (track.source === 'soundcloud') {
        stream = await playdl.stream(track.url, { quality: 2 });
      } else {
        // YouTube fallback
        const results = await playdl.search(
          `${track.title} ${track.artist ?? ''}`,
          { source: { youtube: 'video' }, limit: 1 }
        );
        if (!results.length) throw new Error('No audio source found');
        stream = await playdl.stream(results[0].url, { quality: 2 });
      }

      const resource = createAudioResource(stream.stream, {
        inputType: stream.type,
        inlineVolume: true,
      });
      resource.volume.setVolume(this.volume);

      this.player.play(resource);

      // Log to DB
      try {
        db.prepare(
          `INSERT INTO music_history (guild_id, user_id, track_title, track_artist, track_duration, source)
           VALUES (?, ?, ?, ?, ?, ?)`
        ).run(
          this.guild.id,
          track.requestedBy,
          track.title,
          track.artist ?? null,
          track.duration ?? null,
          track.source
        );
      } catch {}

      this._updateNowPlaying();
    } catch (err) {
      console.error('[Music] Play error:', err.message);
      this.textChannel?.send(`❌ Failed to play **${track.title}** — skipping.`);
      this._advance();
    }
  }

  setVolume(vol) {
    this.volume = vol / 100;
    const resource = this.player.state?.resource;
    resource?.volume?.setVolume(this.volume);
  }

  skip() {
    this.player.stop(); // triggers Idle → _advance
  }

  pause() {
    this.player.pause();
    this._updateNowPlaying();
  }

  resume() {
    this.player.unpause();
    this._updateNowPlaying();
  }

  stop() {
    this.tracks = [];
    this.loop = false;
    this.loopQueue = false;
    this.player.stop();
    this._updateNowPlaying();
  }

  shuffleQueue() {
    for (let i = this.tracks.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [this.tracks[i], this.tracks[j]] = [this.tracks[j], this.tracks[i]];
    }
  }

  remove(index) {
    // index is 1-based from user input
    if (index < 1 || index > this.tracks.length) return null;
    return this.tracks.splice(index - 1, 1)[0];
  }

  jump(index) {
    if (index < 1 || index > this.tracks.length) return false;
    this.tracks = this.tracks.slice(index - 1);
    this.player.stop(); // triggers _advance which will pick tracks[0]
    return true;
  }

  isPaused() {
    return this.player.state.status === AudioPlayerStatus.Paused;
  }

  isPlaying() {
    return this.player.state.status === AudioPlayerStatus.Playing;
  }

  async _updateNowPlaying() {
    if (!this.textChannel || !this.nowPlayingMessage) return;
    try {
      if (!this.current) {
        await this.nowPlayingMessage.edit({ embeds: [], components: [], content: '⏹ Queue ended.' });
        this.nowPlayingMessage = null;
        return;
      }
      const embed = buildNowPlayingEmbed(this);
      const components = buildNowPlayingComponents(this);
      await this.nowPlayingMessage.edit({ embeds: [embed], components });
    } catch {}
  }

  destroy() {
    this.player.stop(true);
    this.connection?.destroy();
    queues.delete(this.guild.id);
  }
}

// Per-guild queue store
export const queues = new Map();

export function getQueue(guild) {
  if (!queues.has(guild.id)) {
    queues.set(guild.id, new MusicQueue(guild));
  }
  return queues.get(guild.id);
}
