-- Create a helper function to check if user can join a league
CREATE OR REPLACE FUNCTION public.can_join_league(_league_id uuid, _user_id uuid)
RETURNS boolean
LANGUAGE sql
STABLE SECURITY DEFINER
SET search_path = public
AS $$
  SELECT (
    -- User is the commissioner of the league
    EXISTS (
      SELECT 1 FROM public.leagues 
      WHERE id = _league_id AND commissioner_id = _user_id
    )
    OR
    -- User has a valid pending invitation
    EXISTS (
      SELECT 1 FROM public.invitations i
      JOIN public.profiles p ON p.email = i.email
      WHERE i.league_id = _league_id 
        AND p.id = _user_id
        AND i.status = 'pending'
        AND i.expires_at > now()
    )
  )
$$;

-- Drop existing INSERT policy and recreate with the function
DROP POLICY IF EXISTS "Users can join leagues with invitation" ON public.league_members;

CREATE POLICY "Users can join leagues"
ON public.league_members
FOR INSERT
TO authenticated
WITH CHECK (
  auth.uid() = user_id 
  AND public.can_join_league(league_id, auth.uid())
);