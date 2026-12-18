-- Discord: την επόμενη μέρα της πρόβας, τα πρακτικά της (αν έχουν ανέβει). Δοκιμάζει στις 10:00 και στις 20:00
-- ώρα Ελλάδας, για όταν ανεβαίνουν μέσα στη μέρα. Στέλνεται μία φορά για κάθε πρόβα (discord_post).
select cron.unschedule(jobname) from cron.job where jobname = 'roka-discord-minutes-after';
select cron.schedule('roka-discord-minutes-after', '0 7,8,17,18 * * *',
  $$select public.discord_notify('minutes-after')
     where extract(hour from now() at time zone 'Europe/Athens') in (10, 20)$$);
