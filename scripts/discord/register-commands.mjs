// Καταχωρεί τις εντολές /είμαι και /πρόβες στο Discord. Τρέχει μία φορά (και όποτε αλλάξουν).
//
//   DISCORD_APP_ID=… DISCORD_BOT_TOKEN=… DISCORD_GUILD_ID=… node scripts/discord/register-commands.mjs
//
// Με DISCORD_GUILD_ID οι εντολές εμφανίζονται αμέσως σε αυτόν τον server. Δες docs/DISCORD.md.
const { DISCORD_APP_ID: app, DISCORD_BOT_TOKEN: token, DISCORD_GUILD_ID: guild } = process.env
if (!app || !token) throw new Error('Χρειάζονται DISCORD_APP_ID και DISCORD_BOT_TOKEN.')

const commands = [
  { name: 'είμαι', description: 'Πες στη Ρόκα ποιο άτομο της ομάδας είσαι (μία φορά).', type: 1 },
  { name: 'πρόβες', description: 'Οι επόμενες πρόβες, με κουμπιά για να δηλώσεις.', type: 1 },
]

const url = guild
  ? `https://discord.com/api/v10/applications/${app}/guilds/${guild}/commands`
  : `https://discord.com/api/v10/applications/${app}/commands`
const res = await fetch(url, {
  method: 'PUT',
  headers: { authorization: `Bot ${token}`, 'content-type': 'application/json' },
  body: JSON.stringify(commands),
})
if (!res.ok) throw new Error(`Discord ${res.status}: ${await res.text()}`)
console.log('Έτοιμο:', (await res.json()).map((c) => `/${c.name}`).join(', '))
