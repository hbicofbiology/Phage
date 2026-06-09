import { embed } from '../../utils/embeds.js';

export default {
  name: 'ping',
  description: 'Check bot latency',
  usage: ';ping',

  async execute(message, args, client) {
    const sent = await message.reply('🏓 Pinging...');
    const roundtrip = sent.createdTimestamp - message.createdTimestamp;

    sent.edit({
      content: null,
      embeds: [
        embed('info')
          .setTitle('🏓 Pong!')
          .addFields(
            { name: 'Roundtrip', value: `${roundtrip}ms`, inline: true },
            { name: 'WS Heartbeat', value: `${client.ws.ping}ms`, inline: true }
          )
      ]
    });
  },
};
