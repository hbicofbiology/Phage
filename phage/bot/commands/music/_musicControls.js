import { getQueue } from '../../utils/musicQueue.js';
import { buildNowPlayingEmbed, buildNowPlayingComponents } from '../../utils/musicEmbeds.js';
import { embed } from '../../utils/embeds.js';

function inVoice(message) {
  if (!message.member.voice.channel) {
    message.reply('❌ You need to be in a voice channel.');
    return false;
  }
  return true;
}

function hasQueue(message) {
  const q = getQueue(message.guild);
  if (!q.current) {
    message.reply('❌ Nothing is playing right now.');
    return false;
  }
  return true;
}

export const skip = {
  name: 'skip',
  aliases: ['s'],
  description: 'Skip the current track',
  execute(message) {
    if (!inVoice(message) || !hasQueue(message)) return;
    const q = getQueue(message.guild);
    q.skip();
    message.reply('⏭ Skipped.');
  }
};

export const stop = {
  name: 'stop',
  description: 'Stop playback and clear the queue',
  execute(message) {
    if (!inVoice(message)) return;
    const q = getQueue(message.guild);
    q.stop();
    message.reply('⏹ Stopped and cleared the queue.');
  }
};

export const pause = {
  name: 'pause',
  description: 'Pause or resume playback',
  execute(message) {
    if (!inVoice(message) || !hasQueue(message)) return;
    const q = getQueue(message.guild);
    if (q.isPaused()) {
      q.resume();
      message.reply('▶️ Resumed.');
    } else {
      q.pause();
      message.reply('⏸ Paused.');
    }
  }
};

export const resume = {
  name: 'resume',
  aliases: ['r'],
  description: 'Resume playback',
  execute(message) {
    if (!inVoice(message) || !hasQueue(message)) return;
    const q = getQueue(message.guild);
    q.resume();
    message.reply('▶️ Resumed.');
  }
};

export const volume = {
  name: 'volume',
  aliases: ['vol', 'v'],
  description: 'Set volume (1–100)',
  usage: ';volume <1-100>',
  execute(message, args) {
    if (!inVoice(message)) return;
    const vol = parseInt(args[0]);
    if (isNaN(vol) || vol < 1 || vol > 100) return message.reply('❌ Volume must be between 1 and 100.');
    const q = getQueue(message.guild);
    q.setVolume(vol);
    message.reply(`🔊 Volume set to **${vol}%**`);
  }
};

export const loop = {
  name: 'loop',
  description: 'Toggle loop for the current track',
  execute(message) {
    if (!inVoice(message)) return;
    const q = getQueue(message.guild);
    q.loop = !q.loop;
    if (q.loop) q.loopQueue = false; // mutually exclusive
    message.reply(q.loop ? '🔂 Loop enabled.' : '🔂 Loop disabled.');
    q._updateNowPlaying();
  }
};

export const loopqueue = {
  name: 'loopqueue',
  aliases: ['lq'],
  description: 'Toggle loop for the whole queue',
  execute(message) {
    if (!inVoice(message)) return;
    const q = getQueue(message.guild);
    q.loopQueue = !q.loopQueue;
    if (q.loopQueue) q.loop = false;
    message.reply(q.loopQueue ? '🔁 Queue loop enabled.' : '🔁 Queue loop disabled.');
    q._updateNowPlaying();
  }
};

export const shuffle = {
  name: 'shuffle',
  description: 'Shuffle the queue',
  execute(message) {
    if (!inVoice(message)) return;
    const q = getQueue(message.guild);
    q.shuffleQueue();
    q.shuffle = !q.shuffle;
    message.reply(q.shuffle ? '🔀 Shuffle mode on.' : '🔀 Shuffle mode off.');
    q._updateNowPlaying();
  }
};

export const remove = {
  name: 'remove',
  aliases: ['rm'],
  description: 'Remove a track from the queue by position',
  usage: ';remove <position>',
  execute(message, args) {
    const pos = parseInt(args[0]);
    if (isNaN(pos)) return message.reply('❌ Provide a queue position. Example: `;remove 3`');
    const q = getQueue(message.guild);
    const removed = q.remove(pos);
    if (!removed) return message.reply('❌ Invalid position.');
    message.reply(`🗑️ Removed **${removed.title}** from the queue.`);
  }
};

export const jump = {
  name: 'jump',
  aliases: ['j'],
  description: 'Jump to a track in the queue',
  usage: ';jump <position>',
  execute(message, args) {
    const pos = parseInt(args[0]);
    if (isNaN(pos)) return message.reply('❌ Provide a queue position. Example: `;jump 3`');
    const q = getQueue(message.guild);
    const ok = q.jump(pos);
    if (!ok) return message.reply('❌ Invalid position.');
    message.reply(`⏩ Jumping to track #${pos}.`);
  }
};

export const nowplaying = {
  name: 'nowplaying',
  aliases: ['np'],
  description: 'Show the now-playing embed',
  async execute(message) {
    const q = getQueue(message.guild);
    if (!q.current) return message.reply('❌ Nothing is playing.');

    // Delete old np message if exists
    if (q.nowPlayingMessage) {
      q.nowPlayingMessage.delete().catch(() => {});
    }

    const msg = await message.channel.send({
      embeds: [buildNowPlayingEmbed(q)],
      components: buildNowPlayingComponents(q),
    });
    q.nowPlayingMessage = msg;
  }
};

export const disconnect = {
  name: 'disconnect',
  aliases: ['dc', 'leave'],
  description: 'Disconnect the bot from voice',
  execute(message) {
    if (!inVoice(message)) return;
    const q = getQueue(message.guild);
    q.destroy();
    message.reply('👋 Disconnected.');
  }
};

// Default export array for the handler to pick up individual files
// Each command is its own named export but we also need default exports per file.
// The handler loads one command per file, so we export each as default in separate files.
// This file exports all as named — see the individual wrapper files.
