// Ελέγχει αν το bot βλέπει το κανάλι των ειδοποιήσεων. Δεν στέλνει τίποτα.
//
//   node --env-file=discord.env.local scripts/discord/check-access.mjs CHANNEL_ID
const token = process.env.DISCORD_BOT_TOKEN
const channelId = process.argv[2]
if (!token || !channelId) throw new Error('Χρειάζονται DISCORD_BOT_TOKEN και το ID του καναλιού.')

const get = async (path) => {
  const res = await fetch(`https://discord.com/api/v10${path}`, {
    headers: { authorization: `Bot ${token}` },
  })
  return { status: res.status, body: await res.json() }
}

const me = await get('/users/@me')
if (me.status !== 200) throw new Error(`Το token δεν ισχύει (Discord ${me.status}).`)
console.log('Bot:', me.body.username)

const guilds = await get('/users/@me/guilds')
console.log('Servers του bot:', guilds.body.map((g) => g.name).join(', ') || 'ΚΑΝΕΝΑΣ (δεν έχει προστεθεί)')

const channel = await get(`/channels/${channelId}`)
console.log(
  'Κανάλι:',
  channel.status === 200
    ? `#${channel.body.name} ✅`
    : `δεν το βλέπει (${channel.status} ${channel.body.message})`,
)
for (const g of guilds.body) {
  const list = await get(`/guilds/${g.id}/channels`)
  if (list.status !== 200) continue
  console.log(`Κανάλια κειμένου στο «${g.name}»:`)
  for (const c of list.body.filter((x) => x.type === 0)) console.log(`  #${c.name}  ${c.id}`)
}
