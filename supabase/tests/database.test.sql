-- Tests της βάσης (pgTAP). Τρέχουν με: npm run db:test
-- Όλα γίνονται μέσα σε transaction που αναιρείται στο τέλος, άρα δεν πειράζουν τα δεδομένα.
begin;
create extension if not exists pgtap with schema extensions;
select plan(15);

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
  'η μαζική δήλωση βάζει «Ναι» ως ηθοποιός όπου λείπει'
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

-- ---------------------------------------------------------------- ασφάλεια

set local role anon;
select throws_ok('select * from member', '42501', null, 'χωρίς κωδικό ομάδας δεν φαίνονται μέλη');
reset role;

select * from finish();
rollback;
