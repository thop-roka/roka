-- Κάθε Δευτέρα 03:00 (UTC) η βάση φτιάχνει μόνη της τις πρόβες των επόμενων 9 εβδομάδων.
-- Δεν χρειάζεται κανένα μυστικό κλειδί έξω από τη βάση. Όσες υπάρχουν ήδη δεν αλλάζουν.
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule('roka-weekly-rehearsals', '0 3 * * 1', $$select public.generate_rehearsals(9)$$);
