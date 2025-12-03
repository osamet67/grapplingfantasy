-- Update function to allow open join for pre_draft leagues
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
    -- League is in pre_draft status (open join via link)
    EXISTS (
      SELECT 1 FROM public.leagues 
      WHERE id = _league_id AND status = 'pre_draft'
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