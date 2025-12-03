-- Allow anyone to view leagues (needed for invite landing page)
DROP POLICY IF EXISTS "Authenticated users can view leagues" ON public.leagues;

CREATE POLICY "Anyone can view leagues"
ON public.leagues FOR SELECT
USING (true);
