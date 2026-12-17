-- Ποια άτομα μπορούν να διαγράψουν μια πρόβα που δεν θα γίνει (ο συντονιστής μπορεί πάντα).
-- Η πρόβα μένει με cancelled = true: έτσι δεν την ξαναφτιάχνει το generate_rehearsals και δεν στέλνεται ειδοποίηση.
alter table public.member add column if not exists can_cancel_rehearsals boolean not null default false;
