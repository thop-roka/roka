-- Λιγότερες ειδοποιήσεις στο Discord. Μένουν τέσσερις:
--   * Σάββατο 10:00: οι πρόβες της επόμενης εβδομάδας
--   * το πρωί της πρόβας, 10:00
--   * νέο μαρούλι (υπάρχει ήδη)
--   * 18:00–20:30 τη μέρα της πρόβας, αν τα ηθοποιά ήταν αρκετά και έπεσαν κάτω από το όριο

-- Η function αργεί λίγο όταν «ξυπνάει»: περιμένουμε ως 30″ αντί για 5″.
create or replace function public.discord_notify(kind text, ref text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  fn_url text;
  secret text;
begin
  select decrypted_secret into fn_url from vault.decrypted_secrets where name = 'discord_function_url';
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'discord_cron_secret';
  if fn_url is null or secret is null then
    return;
  end if;
  perform net.http_post(
    url := fn_url,
    body := jsonb_build_object('kind', kind, 'ref', ref),
    headers := jsonb_build_object('content-type', 'application/json', 'x-roka-cron', secret),
    timeout_milliseconds := 30000
  );
end;
$$;

drop trigger if exists discord_minutes on public.minutes_photo;
drop function if exists public.discord_on_minutes();

-- Ώρα Ελλάδας, ίδια χειμώνα-καλοκαίρι: το cron τρέχει 07:00 και 08:00 UTC και περνάει μόνο όποιο πέφτει στις 10:00.
select cron.unschedule(jobname) from cron.job
 where jobname in ('roka-discord-week', 'roka-discord-today', 'roka-discord-tomorrow');
select cron.schedule('roka-discord-week', '0 7,8 * * 6',
  $$select public.discord_notify('week') where extract(hour from now() at time zone 'Europe/Athens') = 10$$);
select cron.schedule('roka-discord-today', '0 7,8 * * *',
  $$select public.discord_notify('today') where extract(hour from now() at time zone 'Europe/Athens') = 10$$);

-- Είναι η ώρα που μας νοιάζουν οι αποχωρήσεις; (τη μέρα της πρόβας, 18:00–20:30)
create or replace function public.discord_drop_window(rehearsal_date date, at timestamptz default now())
returns boolean
language sql
stable
set search_path = ''
as $$
  select (at at time zone 'Europe/Athens')::date = rehearsal_date
     and (at at time zone 'Europe/Athens')::time between '18:00' and '20:30'
$$;

-- Κάποιο ηθοποιό βγήκε: αν ήταν ακριβώς στο όριο, τώρα δεν φτάνουν.
create or replace function public.discord_on_drop()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  min_actors constant int := 10;
  r public.rehearsal;
  remaining int;
begin
  if not (old.role = 'actor' and old.status = 'yes') then
    return null;
  end if;
  if tg_op = 'UPDATE' then
    if new.role = 'actor' and new.status = 'yes' then
      return null;
    end if;
  end if;
  select * into r from public.rehearsal where id = old.rehearsal_id;
  if not found or r.cancelled or not public.discord_drop_window(r.date) then
    return null;
  end if;
  -- Κλείδωμα: αν βγουν δύο ταυτόχρονα, μετριούνται ένα ένα.
  perform 1 from public.rehearsal where id = r.id for update;
  select count(*) into remaining from public.participation
   where rehearsal_id = r.id and role = 'actor' and status = 'yes';
  if remaining = min_actors - 1 then
    perform public.discord_notify('drop', r.id::text);
  end if;
  return null;
end;
$$;

revoke all on function public.discord_drop_window(date, timestamptz) from public, anon, authenticated;
revoke all on function public.discord_on_drop() from public, anon, authenticated;

drop trigger if exists discord_drop on public.participation;
create trigger discord_drop after update or delete on public.participation
  for each row execute function public.discord_on_drop();
