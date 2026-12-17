-- Η Edge Function «discord» μπαίνει στη βάση ως service_role. Παρακάμπτει το RLS, αλλά χρειάζεται
-- και ρητά δικαιώματα στους πίνακες: μόνο όσα χρησιμοποιεί (supabase/functions/discord/data.ts).
grant select on
  public.member, public.rehearsal, public.participation, public.cleaning, public.one_day_week,
  public.rehearsal_tag, public.tag, public.lettuce, public.discord_post
to service_role;

grant update (discord_user_id) on public.member to service_role;
grant insert, update on public.participation, public.cleaning to service_role;
grant insert, delete on public.discord_post to service_role;

-- Το όριο των 2 εμψυχωτών κλειδώνει την πρόβα (select … for update), που θέλει δικαίωμα update.
grant update (notes) on public.rehearsal to service_role;
