-- Private feedback is gone from the app; stop accepting new rows. Existing rows stay.
drop policy if exists "Anyone can submit feedback" on public.feedback;
