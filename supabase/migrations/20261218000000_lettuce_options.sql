-- Μαρούλια:
--   * «Αφορά όλα τα άτομα»: μόνο τότε ο Λευτέρης ρωτά «Συμπλήρωσες τα μαρούλια;» και μετράει ποιος το συμπλήρωσε.
--     Τα παλιά μαρούλια ρωτήθηκαν σε όλα, οπότε μένουν «για όλα».
--   * Αρχειοθέτηση μόνο από όσα άτομα έχουν can_archive_lettuces (και τον συντονιστή).
--     Όταν περάσει η προθεσμία, το μαρούλι φεύγει από μόνο του από τη λίστα.
-- Πρακτικά: το πρωί της πρόβας το bot υπενθυμίζει τα πρακτικά της προηγούμενης (χρειάζεται να τα διαβάζει).

alter table public.lettuce add column if not exists for_everyone boolean not null default true;
alter table public.member add column if not exists can_archive_lettuces boolean not null default false;

grant select on public.minutes_photo to service_role;
