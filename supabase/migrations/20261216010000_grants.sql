-- Ρητά δικαιώματα για τον λογαριασμό της ομάδας (authenticated).
-- Τα νέα Supabase projects δεν τα δίνουν πια αυτόματα στους πίνακες του public.
-- Δίνουμε ό,τι χρειάζεται η εφαρμογή. Το RLS (init migration) ελέγχει ποιες γραμμές.
-- Ο ρόλος anon (χωρίς κωδικό ομάδας) δεν παίρνει τίποτα.

revoke all on all tables in schema public from anon;
revoke all on all sequences in schema public from anon;

grant usage on schema public to authenticated;

grant select on public.member, public.rehearsal, public.change_log to authenticated;
grant update (cancelled, notes) on public.rehearsal to authenticated;

grant select, insert, update, delete on
  public.participation, public.cleaning, public.one_day_week, public.tag, public.rehearsal_tag,
  public.minutes_photo, public.lettuce, public.lettuce_done
  to authenticated;

grant usage, select on all sequences in schema public to authenticated;
