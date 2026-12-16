-- Ρόκα: αρχικό σχήμα.
-- Ό,τι πρέπει να ισχύει ΠΑΝΤΑ ζει εδώ (όρια, καταγραφή αλλαγών, πρόσβαση).
-- Ό,τι υπολογίζεται για εμφάνιση (≥10 ηθοποιοί, πορτοκαλί) ζει στο src/domain/.

create extension if not exists unaccent with schema extensions;

-- ---------------------------------------------------------------- τύποι
create type public.participation_role as enum ('facilitator', 'actor');
create type public.yes_no as enum ('yes', 'no');
create type public.cleaning_status as enum ('yes', 'maybe', 'no');

-- ---------------------------------------------------------------- πίνακες
create table public.member (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 60),
  phone text check (phone is null or phone ~ '^\+[0-9]{8,15}$'),
  is_coordinator boolean not null default false,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create table public.rehearsal (
  id uuid primary key default gen_random_uuid(),
  date date not null unique,
  starts_at time not null default '20:00',
  cleaning_at time not null default '19:30',
  cancelled boolean not null default false,
  notes text
);

create table public.participation (
  rehearsal_id uuid not null references public.rehearsal (id) on delete cascade,
  member_id uuid not null references public.member (id) on delete cascade,
  role public.participation_role not null,
  status public.yes_no not null,
  comment text check (comment is null or char_length(comment) <= 500),
  updated_at timestamptz not null default now(),
  primary key (rehearsal_id, member_id)
);

create table public.cleaning (
  rehearsal_id uuid not null references public.rehearsal (id) on delete cascade,
  member_id uuid not null references public.member (id) on delete cascade,
  status public.cleaning_status not null,
  comment text check (comment is null or char_length(comment) <= 500),
  updated_at timestamptz not null default now(),
  primary key (rehearsal_id, member_id)
);

-- «Αυτή την εβδομάδα έρχομαι μόνο μία μέρα». week_start = Δευτέρα.
create table public.one_day_week (
  member_id uuid not null references public.member (id) on delete cascade,
  week_start date not null check (extract(isodow from week_start) = 1),
  created_at timestamptz not null default now(),
  primary key (member_id, week_start)
);

-- Η λίστα με όλα τα σημαιάκια. `key` = χωρίς τόνους/κεφαλαία, για να μη γίνονται διπλά.
create table public.tag (
  id uuid primary key default gen_random_uuid(),
  label text not null check (char_length(label) between 1 and 40),
  key text not null unique,
  created_by uuid references public.member (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.rehearsal_tag (
  rehearsal_id uuid not null references public.rehearsal (id) on delete cascade,
  tag_id uuid not null references public.tag (id) on delete cascade,
  added_by uuid references public.member (id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (rehearsal_id, tag_id)
);

create table public.minutes_photo (
  id uuid primary key default gen_random_uuid(),
  rehearsal_id uuid not null references public.rehearsal (id) on delete cascade,
  path text not null,            -- διαδρομή μέσα στο bucket "minutes"
  text text,
  uploaded_by uuid references public.member (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.lettuce (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  url text not null check (url ~ '^https?://'),
  deadline date not null,
  created_by uuid references public.member (id) on delete set null,
  archived boolean not null default false,
  created_at timestamptz not null default now()
);

create table public.lettuce_done (
  lettuce_id uuid not null references public.lettuce (id) on delete cascade,
  member_id uuid not null references public.member (id) on delete cascade,
  done_at timestamptz not null default now(),
  primary key (lettuce_id, member_id)
);

-- Ιστορικό: ποιο μέλος άλλαξε τι και πότε. Γράφεται ΜΟΝΟ από triggers.
create table public.change_log (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  member_id uuid references public.member (id) on delete set null,
  rehearsal_id uuid references public.rehearsal (id) on delete cascade,
  entity text not null,
  old_value text,
  new_value text,
  comment text
);

create index change_log_at_idx on public.change_log (at desc);
create index participation_member_idx on public.participation (member_id);
create index cleaning_member_idx on public.cleaning (member_id);
create index minutes_photo_rehearsal_idx on public.minutes_photo (rehearsal_id, created_at desc);

-- ---------------------------------------------------------------- κανόνες

-- Μέγιστο 2 εμψυχωτές ανά πρόβα. (Ίδια τιμή με config.maxFacilitators στο src/config.ts.)
create function public.check_max_facilitators() returns trigger
language plpgsql as $$
declare
  max_facilitators constant int := 2;
  taken int;
begin
  if new.role = 'facilitator' and new.status = 'yes' then
    -- Κλείδωμα της πρόβας: δύο ταυτόχρονες δηλώσεις δεν περνάνε και οι δύο.
    perform 1 from public.rehearsal where id = new.rehearsal_id for update;
    select count(*) into taken
      from public.participation
     where rehearsal_id = new.rehearsal_id
       and role = 'facilitator' and status = 'yes'
       and member_id <> new.member_id;
    if taken >= max_facilitators then
      raise exception 'facilitation_full' using errcode = 'P0001',
        hint = 'Η εμψύχωση αυτής της πρόβας έχει ήδη ' || max_facilitators || ' άτομα.';
    end if;
  end if;
  new.updated_at := now();
  return new;
end $$;

create trigger participation_max_facilitators
  before insert or update on public.participation
  for each row execute function public.check_max_facilitators();

create function public.touch_updated_at() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger cleaning_touch before insert or update on public.cleaning
  for each row execute function public.touch_updated_at();

-- Κανονικοποίηση σημαιακιού: «  Κίνηση » → label «Κίνηση», key «κινηση».
create function public.tag_normalize() returns trigger
language plpgsql as $$
begin
  new.label := regexp_replace(btrim(new.label), '\s+', ' ', 'g');
  new.key := lower(extensions.unaccent(new.label));
  return new;
end $$;

create trigger tag_normalize before insert or update on public.tag
  for each row execute function public.tag_normalize();

-- ---------------------------------------------------------------- καταγραφή αλλαγών

create function public.log_participation() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    -- Όταν σβήνεται ολόκληρη η πρόβα ή το μέλος, η δήλωση φεύγει μαζί τους (cascade): δεν γράφεται.
    if exists (select 1 from rehearsal where id = old.rehearsal_id)
       and exists (select 1 from member where id = old.member_id) then
      insert into change_log (member_id, rehearsal_id, entity, old_value)
      values (old.member_id, old.rehearsal_id, 'participation', old.role || ':' || old.status);
    end if;
    return old;
  end if;
  if tg_op = 'UPDATE' and old.role = new.role and old.status = new.status
     and old.comment is not distinct from new.comment then
    return new;
  end if;
  insert into change_log (member_id, rehearsal_id, entity, old_value, new_value, comment)
  values (
    new.member_id, new.rehearsal_id, 'participation',
    case when tg_op = 'UPDATE' then old.role || ':' || old.status end,
    new.role || ':' || new.status,
    new.comment
  );
  return new;
end $$;

create trigger participation_log after insert or update or delete on public.participation
  for each row execute function public.log_participation();

create function public.log_cleaning() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' then
    -- Όταν σβήνεται ολόκληρη η πρόβα ή το μέλος, η δήλωση φεύγει μαζί τους (cascade): δεν γράφεται.
    if exists (select 1 from rehearsal where id = old.rehearsal_id)
       and exists (select 1 from member where id = old.member_id) then
      insert into change_log (member_id, rehearsal_id, entity, old_value)
      values (old.member_id, old.rehearsal_id, 'cleaning', old.status::text);
    end if;
    return old;
  end if;
  if tg_op = 'UPDATE' and old.status = new.status and old.comment is not distinct from new.comment then
    return new;
  end if;
  insert into change_log (member_id, rehearsal_id, entity, old_value, new_value, comment)
  values (
    new.member_id, new.rehearsal_id, 'cleaning',
    case when tg_op = 'UPDATE' then old.status::text end,
    new.status::text,
    new.comment
  );
  return new;
end $$;

create trigger cleaning_log after insert or update or delete on public.cleaning
  for each row execute function public.log_cleaning();

create function public.log_one_day_week() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if tg_op = 'DELETE' and not exists (select 1 from member where id = old.member_id) then
    return old;
  end if;
  insert into change_log (member_id, entity, old_value, new_value)
  values (
    coalesce(new.member_id, old.member_id), 'one_day_week',
    case when tg_op = 'DELETE' then old.week_start::text end,
    case when tg_op = 'INSERT' then new.week_start::text end
  );
  return coalesce(new, old);
end $$;

create trigger one_day_week_log after insert or delete on public.one_day_week
  for each row execute function public.log_one_day_week();

-- ---------------------------------------------------------------- συναρτήσεις (RPC)

-- Δημιουργεί τις πρόβες (Τρίτη, Πέμπτη) από αυτή την εβδομάδα και για `weeks` εβδομάδες.
-- Δεν πειράζει πρόβες που υπάρχουν. Την καλεί κάθε εβδομάδα το GitHub Action και ο συντονιστής.
create function public.generate_rehearsals(weeks int default 9) returns int
language plpgsql security definer set search_path = public as $$
declare
  monday date := date_trunc('week', (now() at time zone 'Europe/Athens'))::date;
  created int;
begin
  insert into rehearsal (date)
  select d::date
    from generate_series(monday, monday + (weeks * 7 - 1), interval '1 day') as d
   where extract(isodow from d) in (2, 4)
  on conflict (date) do nothing;
  get diagnostics created = row_count;
  return created;
end $$;

-- Μαζική δήλωση «Ναι» ως ηθοποιός, σε μία συναλλαγή.
-- Δεν αλλάζει πρόβες όπου το μέλος έχει ήδη «Ναι» (π.χ. ως εμψυχωτής).
create function public.bulk_participation(p_member uuid, p_rehearsals uuid[]) returns int
language plpgsql set search_path = public as $$
declare
  changed int;
begin
  insert into participation (rehearsal_id, member_id, role, status)
  select r.id, p_member, 'actor', 'yes'
    from rehearsal r
   where r.id = any (p_rehearsals) and not r.cancelled
  on conflict (rehearsal_id, member_id) do update
     set role = 'actor', status = 'yes', comment = null
   where participation.status = 'no';
  get diagnostics changed = row_count;
  return changed;
end $$;

-- Σημαιάκι σε πρόβα: βρίσκει το υπάρχον (χωρίς τόνους/κεφαλαία) ή φτιάχνει νέο, και το βάζει στην πρόβα.
create function public.add_rehearsal_tag(p_rehearsal uuid, p_label text, p_member uuid) returns uuid
language plpgsql set search_path = public as $$
declare
  clean text := regexp_replace(btrim(p_label), '\s+', ' ', 'g');
  t_id uuid;
begin
  if clean = '' then
    raise exception 'empty_tag' using errcode = 'P0001';
  end if;
  insert into tag (label, key, created_by) values (clean, '', p_member)
  on conflict (key) do nothing;
  select id into t_id from tag where key = lower(extensions.unaccent(clean));
  insert into rehearsal_tag (rehearsal_id, tag_id, added_by) values (p_rehearsal, t_id, p_member)
  on conflict do nothing;
  return t_id;
end $$;

-- ---------------------------------------------------------------- πρόσβαση (RLS)
-- Το site είναι στατικό: το anon key είναι δημόσιο. Χωρίς τον κοινό κωδικό
-- (σύνδεση στον κοινό λογαριασμό της ομάδας) δεν διαβάζεται ΤΙΠΟΤΑ.

alter table public.member enable row level security;
alter table public.rehearsal enable row level security;
alter table public.participation enable row level security;
alter table public.cleaning enable row level security;
alter table public.one_day_week enable row level security;
alter table public.tag enable row level security;
alter table public.rehearsal_tag enable row level security;
alter table public.minutes_photo enable row level security;
alter table public.lettuce enable row level security;
alter table public.lettuce_done enable row level security;
alter table public.change_log enable row level security;

create policy "group reads members" on public.member for select to authenticated using (true);
create policy "group reads rehearsals" on public.rehearsal for select to authenticated using (true);
create policy "group updates rehearsals" on public.rehearsal for update to authenticated using (true) with check (true);

create policy "group manages participation" on public.participation for all to authenticated using (true) with check (true);
create policy "group manages cleaning" on public.cleaning for all to authenticated using (true) with check (true);
create policy "group manages one-day weeks" on public.one_day_week for all to authenticated using (true) with check (true);
create policy "group manages tags" on public.tag for all to authenticated using (true) with check (true);
create policy "group manages rehearsal tags" on public.rehearsal_tag for all to authenticated using (true) with check (true);
create policy "group manages minutes" on public.minutes_photo for all to authenticated using (true) with check (true);
create policy "group manages lettuces" on public.lettuce for all to authenticated using (true) with check (true);
create policy "group manages lettuce done" on public.lettuce_done for all to authenticated using (true) with check (true);
create policy "group reads change log" on public.change_log for select to authenticated using (true);

revoke execute on function public.generate_rehearsals(int) from public, anon;
revoke execute on function public.bulk_participation(uuid, uuid[]) from public, anon;
grant execute on function public.generate_rehearsals(int) to authenticated, service_role;
grant execute on function public.bulk_participation(uuid, uuid[]) to authenticated;
revoke execute on function public.add_rehearsal_tag(uuid, text, uuid) from public, anon;
grant execute on function public.add_rehearsal_tag(uuid, text, uuid) to authenticated;

-- ---------------------------------------------------------------- realtime
alter publication supabase_realtime add table
  public.rehearsal, public.participation, public.cleaning, public.one_day_week,
  public.rehearsal_tag, public.tag, public.lettuce, public.lettuce_done, public.minutes_photo;

-- ---------------------------------------------------------------- φωτογραφίες πρακτικών
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('minutes', 'minutes', false, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "group reads minutes photos" on storage.objects
  for select to authenticated using (bucket_id = 'minutes');
create policy "group uploads minutes photos" on storage.objects
  for insert to authenticated with check (bucket_id = 'minutes');
