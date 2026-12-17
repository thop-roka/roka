-- Discord: ειδοποιήσεις στο κανάλι της ομάδας και δηλώσεις με κουμπιά.
-- Τη δουλειά την κάνει η Edge Function `discord` (supabase/functions/discord).
-- Η βάση μόνο τη «φωνάζει»: από το pg_cron (ώρες) και από triggers (νέο μαρούλι, νέα πρακτικά).
-- Η διεύθυνση της function και το μυστικό της είναι στο Vault. Αν λείπουν, δεν γίνεται τίποτα.

create extension if not exists pg_net with schema extensions;

-- Ποιος λογαριασμός Discord είναι ποιο μέλος (το ορίζει το ίδιο με το /είμαι).
alter table public.member add column discord_user_id text unique;

-- Τι έχει ήδη σταλεί, για να μη σταλεί δύο φορές (π.χ. μία ανακοίνωση ανά εβδομάδα).
create table public.discord_post (
  kind text not null,
  ref text not null,
  posted_at timestamptz not null default now(),
  primary key (kind, ref)
);
-- Χωρίς policies: μόνο η function (service role) το διαβάζει/γράφει.
alter table public.discord_post enable row level security;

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
    headers := jsonb_build_object('content-type', 'application/json', 'x-roka-cron', secret)
  );
end;
$$;
revoke all on function public.discord_notify(text, text) from public, anon, authenticated;

create or replace function public.discord_on_lettuce()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.discord_notify('lettuce', new.id::text);
  return new;
end;
$$;
create trigger discord_lettuce after insert on public.lettuce
  for each row execute function public.discord_on_lettuce();

create or replace function public.discord_on_minutes()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.discord_notify('minutes', new.rehearsal_id::text);
  return new;
end;
$$;
create trigger discord_minutes after insert on public.minutes_photo
  for each row execute function public.discord_on_minutes();

-- Ώρες σε UTC (Ελλάδα: +2 τον χειμώνα, +3 το καλοκαίρι).
-- Δευτέρα 09:00: οι πρόβες της εβδομάδας. Κάθε μέρα 12:00: «απόψε πρόβα» (αν έχει).
-- Κάθε μέρα 19:00: «αύριο λείπουν…» (μόνο αν λείπουν άτομα).
select cron.schedule('roka-discord-week', '0 7 * * 1', $$select public.discord_notify('week')$$);
select cron.schedule('roka-discord-today', '0 10 * * *', $$select public.discord_notify('today')$$);
select cron.schedule('roka-discord-tomorrow', '0 17 * * *', $$select public.discord_notify('tomorrow')$$);
