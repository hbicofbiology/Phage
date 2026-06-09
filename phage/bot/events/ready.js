export default {
  name: 'ready',
  once: true,
  execute(client) {
    console.log(`[Phage] Logged in as ${client.user.tag}`);
    client.user.setActivity(';help | Phage', { type: 2 }); // "Listening to ;help | Phage"
  },
};
