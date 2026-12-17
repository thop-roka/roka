-- Tests της βάσης (pgTAP). Τρέχουν με: npm run db:test
-- Όλα γίνονται μέσα σε transaction που αναιρείται στο τέλος, άρα δεν πειράζουν τα δεδομένα.
begin;
create extension if not exists pgtap with schema extensions;
select plan(20);

-- Δικά μας δεδομένα, ανεξάρτητα από το seed.
insert into member (id, name) values
  ('00000000-0000-0000-0000-0000000000a1', 'Test Α'),
  ('00000000-0000-0000-0000-0000000000a2', 'Test Β'),
  ('00000000-0000-0000-0000-0000000000a3', 'Test Γ');
insert into rehearsal (id, date) values
  ('00000000-0000-0000-0000-0000000000b1', '2030-01-08'),
  ('00000000-0000-0000-0000-0000000000b2', '2030-01-10');

-- ---------------------------------------------------------------- εμψύχωση: μέχρι 2

insert into participation (rehearsal_id, member_id, role, status) values
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a1', 'facilitator', 'yes'),
  ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a2', 'facilitator', 'yes');

select throws_ok(
  $$insert into participation (rehearsal_id, member_id, role, status) values
    ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a3', 'facilitator', 'yes')$$,
  'P0001', 'facilitation_full',
  'τρίτο άτομο στην εμψύχωση απορρίπτεται'
);

select lives_ok(
  $$insert into participation (rehearsal_id, member_id, role, status) values
    ('00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000a3', 'facilitator', 'no')$$,
  'ένα «Όχι» στην εμψύχωση δεν μετρά στο όριο'
);

select lives_ok(
  $$update participation set comment = 'φέρνω μουσική'
    where rehearsal_id = '00000000-0000-0000-0000-0000000000b1'
      and member_id = '00000000-0000-0000-0000-0000000000a1'$$,
  'όποιο μέλος είναι ήδη μέσα αλλάζει το σχόλιό του'
);

-- ---------------------------------------------------------------- ιστορικό αλλαγών

select ok(
  exists (
    select 1 from change_log
    where member_id = '00000000-0000-0000-0000-0000000000a1'
      and entity = 'participation' and new_value = 'facilitator:yes' and comment = 'φέρνω μουσική'
  ),
  'η αλλαγή σχολίου γράφεται στο ιστορικό'
);

delete from participation
  where rehearsal_id = '00000000-0000-0000-0000-0000000000b1'
    and member_id = '00000000-0000-0000-0000-0000000000a2';
select ok(
  exists (
    select 1 from change_log
    where member_id = '00000000-0000-0000-0000-0000000000a2' and old_value = 'facilitator:yes' and new_value is null
  ),
  'η διαγραφή γράφεται στο ιστορικό'
);

insert into one_day_week (member_id, week_start) values ('00000000-0000-0000-0000-0000000000a3', '2030-01-07');
select ok(
  exists (select 1 from change_log where entity = 'one_day_week' and new_value = '2030-01-07'),
  'το «μόνο μία μέρα» γράφεται στο ιστορικό'
);

select throws_ok(
  $$insert into one_day_week (member_id, week_start) values ('00000000-0000-0000-0000-0000000000a3', '2030-01-08')$$,
  '23514', null,
  'το «μόνο μία μέρα» δέχεται μόνο Δευτέρα'
);

-- ---------------------------------------------------------------- μαζική δήλωση

update rehearsal set cancelled = true where id = '00000000-0000-0000-0000-0000000000b2';
select is(
  bulk_participation('00000000-0000-0000-0000-0000000000a1',
    array['00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000b2']::uuid[]),
  0,
  'η μαζική δήλωση δεν αλλάζει όσες έχουν ήδη «Ναι» ούτε τις ακυρωμένες'
);
update rehearsal set cancelled = false where id = '00000000-0000-0000-0000-0000000000b2';
select is(
  bulk_participation('00000000-0000-0000-0000-0000000000a1',
    array['00000000-0000-0000-0000-0000000000b1', '00000000-0000-0000-0000-0000000000b2']::uuid[]),
  1,
  'η μαζική δήλωση βάζει «Ναι» ως ηθοποιό όπου λείπει'
);

-- ---------------------------------------------------------------- σημαιάκια

select is(
  add_rehearsal_tag('00000000-0000-0000-0000-0000000000b1', 'Θεατρικά  Παιχνίδια', '00000000-0000-0000-0000-0000000000a1'),
  add_rehearsal_tag('00000000-0000-0000-0000-0000000000b2', 'θεατρικα παιχνιδια', '00000000-0000-0000-0000-0000000000a1'),
  'ίδιο σημαιάκι χωρίς τόνους και κεφαλαία δεν διπλασιάζεται'
);

select throws_ok(
  $$select add_rehearsal_tag('00000000-0000-0000-0000-0000000000b1', '   ', null)$$,
  'P0001', 'empty_tag',
  'άδειο σημαιάκι απορρίπτεται'
);

-- ---------------------------------------------------------------- πρόβες

delete from rehearsal where date >= current_date;
select cmp_ok(generate_rehearsals(4), '>=', 6, 'δημιουργεί Τρίτες και Πέμπτες για 4 εβδομάδες');
select is(
  (select count(*)::int from rehearsal where date >= current_date and extract(isodow from date) not in (2, 4)),
  0,
  'μόνο Τρίτη και Πέμπτη'
);

select lives_ok(
  $$delete from member where id = '00000000-0000-0000-0000-0000000000a3'$$,
  'ένα μέλος σβήνεται μαζί με τις δηλώσεις του'
);

-- ---------------------------------------------------------------- Discord: αποχώρηση λίγο πριν την πρόβα

select ok(discord_drop_window('2026-12-22', '2026-12-22 18:00+02') and discord_drop_window('2026-12-22', '2026-12-22 20:30+02'),
  'μέσα στο παράθυρο 18:00–20:30');
select ok(not discord_drop_window('2026-12-22', '2026-12-22 17:59+02') and not discord_drop_window('2026-12-22', '2026-12-22 20:31+02')
  and not discord_drop_window('2026-12-24', '2026-12-22 19:00+02'),
  'έξω από το παράθυρο ή άλλη μέρα');

-- Στο test η ώρα είναι πάντα «μέσα» και η ειδοποίηση γράφεται σε πίνακα (όλα γίνονται rollback).
create table sent (kind text, ref text);
create or replace function public.discord_drop_window(rehearsal_date date, at timestamptz default now())
returns boolean language sql stable set search_path = '' as 'select true';
create or replace function public.discord_notify(kind text, ref text default null)
returns void language sql security definer set search_path = '' as 'insert into public.sent values (kind, ref)';
insert into rehearsal (id, date) values ('00000000-0000-0000-0000-0000000000d1', '2030-03-05');
insert into member (id, name)
  select ('00000000-0000-0000-0000-00000000d1' || lpad(i::text, 2, '0'))::uuid, 'Δοκιμή ' || i from generate_series(1, 11) i;
insert into participation (rehearsal_id, member_id, role, status)
  select '00000000-0000-0000-0000-0000000000d1', id, 'actor', 'yes' from member where name like 'Δοκιμή %';

update participation set status = 'no' where rehearsal_id = '00000000-0000-0000-0000-0000000000d1'
  and member_id = '00000000-0000-0000-0000-00000000d101';
select is((select count(*)::int from sent), 0, 'από 11 σε 10 ηθοποιά: καμία ειδοποίηση');
update participation set status = 'no' where rehearsal_id = '00000000-0000-0000-0000-0000000000d1'
  and member_id = '00000000-0000-0000-0000-00000000d102';
select results_eq('select kind, ref from sent', $$values ('drop', '00000000-0000-0000-0000-0000000000d1')$$,
  'από 10 σε 9 ηθοποιά: ειδοποίηση');
update participation set status = 'no' where rehearsal_id = '00000000-0000-0000-0000-0000000000d1'
  and member_id = '00000000-0000-0000-0000-00000000d103';
select is((select count(*)::int from sent), 1, 'από 9 σε 8: όχι δεύτερη ειδοποίηση');

-- ---------------------------------------------------------------- ασφάλεια

set local role anon;
select throws_ok('select * from member', '42501', null, 'χωρίς κωδικό ομάδας δεν φαίνονται μέλη');
reset role;

select * from finish();
rollback;
