-- Δεδομένα ΜΟΝΟ για τοπική ανάπτυξη (`npm run db:reset`). Όλα είναι ψεύτικα.
-- Τα πραγματικά μέλη μπαίνουν στη βάση παραγωγής από το supabase/members.local.sql,
-- που δεν ανεβαίνει ποτέ στο GitHub (.gitignore).

-- Κοινός λογαριασμός ομάδας για τοπικές δοκιμές: email omada@roka.app, κωδικός ομάδας «demo-roka».
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  created_at, updated_at, raw_app_meta_data, raw_user_meta_data,
  confirmation_token, recovery_token, email_change_token_new, email_change
) values (
  '00000000-0000-0000-0000-000000000000', '11111111-1111-1111-1111-111111111111',
  'authenticated', 'authenticated', 'omada@roka.app', extensions.crypt('demo-roka', extensions.gen_salt('bf')), now(),
  now(), now(), '{"provider":"email","providers":["email"]}', '{}', '', '', '', ''
);
insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
values (
  gen_random_uuid(), '11111111-1111-1111-1111-111111111111', '11111111-1111-1111-1111-111111111111',
  '{"sub":"11111111-1111-1111-1111-111111111111","email":"omada@roka.app"}', 'email', now(), now(), now()
);

insert into public.member (name, phone, is_coordinator) values
  ('Άρης', '+306900000001', false), ('Βέρα', '+306900000002', false), ('Γαλάτεια', null, false),
  ('Δανάη', '+306900000004', false), ('Ερμής', null, false), ('Ζωή', '+306900000006', true),
  ('Ηλέκτρα', null, false), ('Θησέας', '+306900000008', false), ('Ίρις', null, false),
  ('Κίρκη', '+306900000010', false), ('Λέανδρος', null, false), ('Μυρτώ', '+306900000012', false),
  ('Νεφέλη', null, false), ('Ξανθή', '+306900000014', false), ('Ορέστης', null, false),
  ('Πηνελόπη', '+306900000016', false), ('Ραλλού', null, false), ('Σπύρος', '+306900000018', false),
  ('Τιτίκα', null, false), ('Φοίβος', '+306900000020', false);

select public.generate_rehearsals(9);

insert into public.tag (label) values
  ('Νέα θεατρικά εργαλεία'), ('Κίνηση'), ('Κείμενο'), ('Αυτοσχεδιασμός'), ('Φωνή'), ('Ζέσταμα με μουσική');

-- Μερικές δηλώσεις στις δύο πρώτες πρόβες, για να μην είναι άδεια η οθόνη.
with first_two as (select id, row_number() over (order by date) as n from public.rehearsal order by date limit 2),
     m as (select id, row_number() over (order by name) as n from public.member)
insert into public.participation (rehearsal_id, member_id, role, status)
select r.id, m.id, case when m.n = 1 then 'facilitator' else 'actor' end::public.participation_role, 'yes'
  from first_two r join m on (r.n = 1 and m.n <= 10) or (r.n = 2 and m.n between 5 and 16);

with r1 as (select id from public.rehearsal order by date limit 1)
insert into public.cleaning (rehearsal_id, member_id, status)
select r1.id, m.id, 'yes' from r1, public.member m where m.name = 'Βέρα';

insert into public.lettuce (name, url, deadline) values
  ('Φόρμα συμμετοχής παράστασης', 'https://example.org/forma', current_date + 10),
  ('Ψηφοφορία για το νέο έργο', 'https://example.org/psifoforia', current_date + 20);
