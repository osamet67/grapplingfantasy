-- Allow authenticated users to view any league (needed for join flow)
-- This is safe because league names are not sensitive
DROP POLICY IF EXISTS "Anyone can view leagues they belong to" ON public.leagues;

CREATE POLICY "Authenticated users can view leagues"
ON public.leagues FOR SELECT
TO authenticated
USING (true);
