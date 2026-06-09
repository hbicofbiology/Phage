import { EmbedBuilder } from 'discord.js';

const COLORS = {
  primary:  0x5865F2, // Discord blurple
  success:  0x57F287,
  warning:  0xFEE75C,
  error:    0xED4245,
  music:    0x1DB954, // Spotify green
  info:     0x5DADE2,
};

export function embed(type = 'primary') {
  return new EmbedBuilder()
    .setColor(COLORS[type] ?? COLORS.primary)
    .setTimestamp();
}

export function successEmbed(title, description) {
  return embed('success').setTitle(`✅ ${title}`).setDescription(description);
}

export function errorEmbed(description) {
  return embed('error').setTitle('❌ Error').setDescription(description);
}

export function modEmbed({ action, target, moderator, reason, duration }) {
  const icons = { ban: '🔨', kick: '👢', mute: '🔇', warn: '⚠️', unmute: '🔊', unban: '🔓' };
  return embed('warning')
    .setTitle(`${icons[action] ?? '🛡️'} ${action.charAt(0).toUpperCase() + action.slice(1)}`)
    .addFields(
      { name: 'User', value: `${target}`, inline: true },
      { name: 'Moderator', value: `${moderator}`, inline: true },
      { name: 'Reason', value: reason ?? 'No reason provided', inline: false },
      ...(duration ? [{ name: 'Duration', value: duration, inline: true }] : [])
    );
}
