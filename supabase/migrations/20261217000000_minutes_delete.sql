-- Διαγραφή σελίδων πρακτικών: η ομάδα σβήνει και το αρχείο της φωτογραφίας από το bucket.
-- (Η εγγραφή στον πίνακα minutes_photo σβηνόταν ήδη: "group manages minutes" + grant delete.)
create policy "group deletes minutes photos" on storage.objects
  for delete to authenticated using (bucket_id = 'minutes');
