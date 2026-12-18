# Η Ρόκα στο Discord

Τι κάνει:

- **Ειδοποιήσεις στο κανάλι της ομάδας**
  - Σάββατο 10:00: οι πρόβες της επόμενης εβδομάδας.
  - Μέρα πρόβας 10:00: «Απόψε πρόβα!» (και τι λείπει), και στο κανάλι των πρακτικών «διάβασε τα πρακτικά της
    προηγούμενης», με link που τα ανοίγει στη Ρόκα (μόνο αν έχουν ανέβει).
  - Πρακτικά, μόλις ανέβουν στη Ρόκα: οι φωτογραφίες στο κανάλι των πρακτικών, με την ημερομηνία της πρόβας.
    Όσες σελίδες ανεβαίνουν μαζί πάνε σε ένα μήνυμα (λίγα δευτερόλεπτα μετά την τελευταία). Αν σβηστεί σελίδα
    στη Ρόκα, στο Discord μένει.
  - Μέρα πρόβας 18:00–20:30: αν τα ηθοποιά ήταν 10 ή περισσότερα και έπεσαν κάτω από 10.
  - Νέο μαρούλι, μόλις μπει, στο κανάλι των μαρουλιών.
- **Δηλώσεις**: κάθε πρόβα στο κανάλι έχει ένα κουμπί «Δήλωσε». Όποιο άτομο το πατά βλέπει ιδιωτικά τα δικά του
  κουμπιά, μόνο για όσα δεν έχει δηλώσει, και «Αλλαγή» για τα υπόλοιπα. Η κάρτα στο κανάλι ενημερώνεται.
- **Εντολές**: `/είμαι` (μία φορά: ποιο άτομο της ομάδας είσαι) και `/πρόβες` (οι επόμενες πρόβες, μόνο για σένα).

Όλα δουλεύουν δωρεάν: μια Edge Function του Supabase (`supabase/functions/discord`), το pg_cron για τις ώρες
και triggers για τα μαρούλια και τις αποχωρήσεις. Δεν χρειάζεται server που να τρέχει συνέχεια.

Οι ώρες είναι ώρα Ελλάδας, χειμώνα και καλοκαίρι.

## Στήσιμο (μία φορά)

### 1. Η εφαρμογή στο Discord

1. https://discord.com/developers/applications → **New Application** → όνομα «Ρόκα».
2. **General Information**: κράτα το **Application ID** και το **Public Key**.
3. **Bot** → **Reset Token** → κράτα το **token** (φαίνεται μία φορά, μην το δώσεις σε κανέναν).
4. **OAuth2 → URL Generator**: τσέκαρε `bot` και `applications.commands`. Στα Bot Permissions:
   `View Channels`, `Send Messages`, `Embed Links`. Άνοιξε το link που βγαίνει και διάλεξε τον server της ομάδας.
5. Στο Discord: Ρυθμίσεις χρήστη → Advanced → **Developer Mode**. Μετά δεξί κλικ στο κανάλι → **Copy Channel ID**,
   και δεξί κλικ στον server → **Copy Server ID**.

### 2. Τα μυστικά στο Supabase

Supabase → **Edge Functions → Secrets** → πρόσθεσε:

| Όνομα                        | Τιμή                                                               |
| ---------------------------- | ------------------------------------------------------------------ |
| `DISCORD_PUBLIC_KEY`         | το Public Key                                                      |
| `DISCORD_BOT_TOKEN`          | το token του bot                                                   |
| `DISCORD_CHANNEL_ID`         | το Channel ID του καναλιού των προβών                              |
| `DISCORD_LETTUCE_CHANNEL_ID` | (προαιρετικό) το κανάλι των μαρουλιών                              |
| `DISCORD_MINUTES_CHANNEL_ID` | (προαιρετικό) το κανάλι των πρακτικών                              |
| `ROKA_CRON_SECRET`           | το μυστικό από το SQL αρχείο του βήματος 3 (`discord_cron_secret`) |
| `ROKA_SITE_URL`              | (προαιρετικό) `https://thop-roka.github.io/roka/`                  |

### 3. Η βάση

Τρέξε στο SQL Editor το αρχείο `supabase/run-in-dashboard-…-discord.local.sql` (δεν είναι στο GitHub: έχει το
μυστικό). Είναι το migration `20261217020000_discord.sql`, μαζί με τη διεύθυνση της function και το μυστικό στο Vault.
Μετά τρέξε και τα `20261217030000_discord_grants.sql`, `20261217040000_discord_schedule.sql` και
`20261218000000_lettuce_options.sql`, `20261218010000_minutes_day_after.sql` και
`20261218020000_minutes_to_discord.sql`. Χωρίς δικό τους κανάλι, μαρούλια και πρακτικά πάνε στο κανάλι των προβών.

### 4. Η function

```sh
npx supabase login
npx supabase functions deploy discord --project-ref <project ref> --no-verify-jwt
```

### 5. Σύνδεση Discord → function

Developer Portal → **General Information → Interactions Endpoint URL**:
`https://<project ref>.supabase.co/functions/v1/discord` → **Save**. Το Discord το δοκιμάζει αμέσως. Αν βγάλει
λάθος, έλεγξε το `DISCORD_PUBLIC_KEY` και ότι έγινε το βήμα 4.

### 6. Οι εντολές

```sh
DISCORD_APP_ID=… DISCORD_BOT_TOKEN=… DISCORD_GUILD_ID=<Server ID> node scripts/discord/register-commands.mjs
```

Μετά, στο Discord, ο καθένας γράφει μία φορά `/είμαι` και διαλέγει το όνομά του.

Αν το bot δεν στέλνει στο κανάλι («Missing Access»), δες ποια κανάλια βλέπει:
`node --env-file=discord.env.local scripts/discord/check-access.mjs <Channel ID>`.

## Ασφάλεια

- Τα αιτήματα από το Discord ελέγχονται με την υπογραφή τους (Public Key). Τα αιτήματα της βάσης με το
  `ROKA_CRON_SECRET`. Όλα τα άλλα απορρίπτονται.
- Η function γράφει στη βάση με το service role, μόνο τις δηλώσεις του ατόμου που πάτησε το κουμπί.
- Το `/είμαι` εμπιστεύεται όποιον είναι στον server, όπως και το site εμπιστεύεται όποιον ξέρει τον κωδικό.
- Τα μηνύματα δεν κάνουν mention σε κανέναν.

## Δοκιμές

- `supabase/functions/discord/render.test.ts`: τα μηνύματα και τα κουμπιά (τρέχει με `npm test`).
- Τοπικά: `npx supabase functions serve discord --no-verify-jwt --env-file <αρχείο>` με δικό σου ζευγάρι
  κλειδιών Ed25519 και `DISCORD_API_URL` σε ψεύτικο server, για να μη φεύγουν μηνύματα στο αληθινό Discord.
