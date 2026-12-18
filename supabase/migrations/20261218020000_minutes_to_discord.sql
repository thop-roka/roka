-- Discord: κάθε σελίδα πρακτικών που ανεβαίνει στη Ρόκα πηγαίνει και στο κανάλι των πρακτικών,
-- ως φωτογραφία με την ημερομηνία της πρόβας. Η function μαζεύει τις σελίδες που ανεβαίνουν μαζί σε ένα μήνυμα.
-- Αντικαθιστά το «ανέβηκαν τα πρακτικά» της επόμενης μέρας (20261218010000).

select cron.unschedule(jobname) from cron.job where jobname = 'roka-discord-minutes-after';

create or replace function public.discord_on_minutes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.discord_notify('minutes-photo', new.id::text);
  return new;
end;
$$;
revoke all on function public.discord_on_minutes() from public, anon, authenticated;

drop trigger if exists discord_minutes on public.minutes_photo;
create trigger discord_minutes after insert on public.minutes_photo
  for each row execute function public.discord_on_minutes();
