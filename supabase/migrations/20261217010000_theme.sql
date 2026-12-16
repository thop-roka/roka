-- Εμφάνιση (χρώματα, γραμματοσειρά, γωνίες) που αλλάζει ο συντονιστής από το site.
-- Μία γραμμή (id = 1) για όλη την ομάδα. Το θέμα είναι JSON: { colors: {...}, font, radius }.
create table public.app_settings (
  id int primary key default 1 check (id = 1),
  theme jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references public.member (id) on delete set null
);

insert into public.app_settings (id) values (1) on conflict do nothing;

alter table public.app_settings enable row level security;
create policy "group reads settings" on public.app_settings for select to authenticated using (true);
create policy "group changes settings" on public.app_settings for all to authenticated
  using (true) with check (id = 1);

grant select, insert, update on public.app_settings to authenticated;

-- Όταν αλλάζει το θέμα, το βλέπουν αμέσως όσοι έχουν ανοιχτό το site.
alter publication supabase_realtime add table public.app_settings;
