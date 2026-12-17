# Ρόκα της ΘΟΠ

Εφαρμογή για τις πρόβες της θεατρικής ομάδας (Τρίτη και Πέμπτη):
δηλώσεις συμμετοχής, εμψύχωση, καθαριότητα, «μόνο μία μέρα» στην εξεταστική,
μαρούλια (links με προθεσμία) και πρακτικά (φωτογραφίες).

- **Frontend:** React + TypeScript + Vite + Tailwind, στο GitHub Pages.
- **Βάση:** Supabase (Postgres με RLS, Auth, Storage, Realtime). Δωρεάν και τα δύο.
- Σχεδιασμός και κανόνες: [docs/DESIGN.md](docs/DESIGN.md).

## Γρήγορη δοκιμή (χωρίς βάση)

```bash
npm install
npm run dev:demo        # http://localhost:5173, κωδικός ομάδας: demo-roka
```

Το demo έχει ψεύτικα μέλη. Οι αλλαγές χάνονται στο refresh.

## Εντολές

| Εντολή                               | Τι κάνει                                                                        |
| ------------------------------------ | ------------------------------------------------------------------------------- |
| `npm run dev`                        | Η εφαρμογή με την πραγματική βάση (χρειάζεται `.env.local`, δες `.env.example`) |
| `npm run dev:demo`                   | Η εφαρμογή με δεδομένα στη μνήμη                                                |
| `npm test`                           | Tests (Vitest)                                                                  |
| `npm run lint` / `npm run typecheck` | Έλεγχοι κώδικα                                                                  |
| `npm run build`                      | Build για παραγωγή στο `dist/`                                                  |
| `npm run db:start`                   | Τοπικό Supabase σε Docker, με ψεύτικα δεδομένα από το `supabase/seed.sql`       |
| `npm run db:reset`                   | Ξαναφτιάχνει την τοπική βάση από τα migrations                                  |
| `npm run db:test`                    | Tests της βάσης (pgTAP, `supabase/tests/`)                                      |
| `npm run db:types`                   | Ξαναγράφει τους τύπους TypeScript της βάσης                                     |

Tests του Supabase repository πάνω στην τοπική βάση:

```bash
SUPABASE_TEST_URL=http://127.0.0.1:54321 SUPABASE_TEST_ANON_KEY=<ANON_KEY από `npx supabase status`> npm test
```

## Δομή

```
src/
  config.ts          όρια, ώρες, περίοδοι (π.χ. εξεταστική): αλλάζουν εδώ
  domain/            κανόνες χωρίς UI (πορτοκαλί, ≥10 ηθοποιά, καθαριότητα ≥2, ιστορικό ανά ώρα)
  data/              Repository: memory/ (demo, tests) και supabase/ (παραγωγή)
  features/          ένας φάκελος ανά οθόνη: auth, week, month, lettuces, minutes, history
  ui/                κοινά components, εικονίδια, σχέδια (ρόκα, μαρούλι)
supabase/
  migrations/        σχήμα βάσης, κανόνες, δικαιώματα, εβδομαδιαία δημιουργία προβών
  tests/             tests της βάσης
```

Το UI μιλά μόνο με το `Repository` ([src/data/repository.ts](src/data/repository.ts)).
Ό,τι πρέπει να ισχύει πάντα (π.χ. το πολύ 2 στην εμψύχωση, το ιστορικό αλλαγών) το επιβάλλει η βάση.

## Εμφάνιση (χρώματα)

- **Από το site, χωρίς κώδικα:** ο συντονιστής πατά «🎨 Εμφάνιση» κάτω κάτω στη σελίδα. Διαλέγει έτοιμο θέμα
  ή δικά του χρώματα, γραμματοσειρά και γωνίες, βλέπει αμέσως το αποτέλεσμα και πατά «Αποθήκευση για όλους».
  Το θέμα μένει στη βάση (`app_settings`) και το βλέπουν όλοι.
- **Στον κώδικα:** τα αρχικά χρώματα είναι στο `src/index.css` (`@theme`). Οι κανόνες του θέματος (αποχρώσεις,
  έλεγχος αντίθεσης) στο `src/domain/theme.ts`.

## Discord

Ειδοποιήσεις για τις πρόβες στο κανάλι της ομάδας και δηλώσεις με κουμπιά. Στήσιμο και λεπτομέρειες: [docs/DISCORD.md](docs/DISCORD.md).

## Ασφάλεια και προσωπικά δεδομένα

- Το repository είναι δημόσιο. **Πραγματικά ονόματα και τηλέφωνα δεν μπαίνουν ποτέ εδώ.**
  Μπαίνουν μόνο στη βάση, από αρχεία `supabase/*.local.sql` που το `.gitignore` κρατά έξω.
- Το URL και το publishable key του Supabase είναι δημόσια από τη φύση τους (υπάρχουν στο site).
  Τα δεδομένα τα προστατεύουν το RLS και ο κοινός κωδικός ομάδας.
- Στο Supabase οι εγγραφές νέων χρηστών πρέπει να είναι **κλειστές**
  (Authentication → Sign In / Providers → Allow new users to sign up: off).

## Στήσιμο νέας βάσης Supabase

1. SQL Editor: τα αρχεία του `supabase/migrations/` με τη σειρά, μετά τα μέλη
   (`insert into public.member (name, phone, is_coordinator) values …`).
2. Authentication → Users → Add user: email `omada@roka.app`, password = κωδικός ομάδας, Auto Confirm.
3. Κλείσιμο εγγραφών (βλ. παραπάνω).
4. Στο [.github/workflows/deploy.yml](.github/workflows/deploy.yml) το URL και το publishable key του project.

## Ανέβασμα

Κάθε push στο `main` τρέχει lint, tests και build, και ανεβάζει το site στο GitHub Pages
(Settings → Pages → Source: GitHub Actions). Ένα δεύτερο workflow κρατά το δωρεάν Supabase ξύπνιο.
Οι πρόβες των επόμενων 9 εβδομάδων φτιάχνονται κάθε Δευτέρα μέσα στη βάση (pg_cron).
