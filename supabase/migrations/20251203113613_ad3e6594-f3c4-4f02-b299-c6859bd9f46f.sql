-- Create a function to get league member counts (bypasses RLS)
CREATE OR REPLACE FUNCTION public.get_league_member_counts()
RETURNS TABLE(league_id uuid, member_count bigint)
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT league_id, COUNT(*) as member_count
  FROM public.league_members
  GROUP BY league_id
$$;