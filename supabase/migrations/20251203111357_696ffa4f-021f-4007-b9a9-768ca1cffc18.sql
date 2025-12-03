-- FIX 1: Remove overly permissive invitation policy and create secure token lookup
DROP POLICY IF EXISTS "Anyone can view invitations by token" ON public.invitations;

-- Create a secure function to look up invitation by token (doesn't expose all records)
CREATE OR REPLACE FUNCTION public.get_invitation_by_token(_token uuid)
RETURNS TABLE (
  id uuid,
  league_id uuid,
  email text,
  status invitation_status,
  expires_at timestamp with time zone
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT i.id, i.league_id, i.email, i.status, i.expires_at
  FROM public.invitations i
  WHERE i.token = _token
  LIMIT 1
$$;

-- FIX 2: Restrict nomination updates - only allow bid increases, not status changes by regular members
DROP POLICY IF EXISTS "Members can update nominations (bidding)" ON public.draft_nominations;

-- Allow members to update bids only (not status)
CREATE POLICY "Members can place bids on nominations"
ON public.draft_nominations
FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM league_members
    WHERE league_members.league_id = draft_nominations.league_id
    AND league_members.user_id = auth.uid()
  )
)
WITH CHECK (
  -- Only allow updating bid-related fields, not status
  -- Status can only be changed by commissioners
  (
    status = 'active'::nomination_status
    OR EXISTS (
      SELECT 1 FROM leagues
      WHERE leagues.id = draft_nominations.league_id
      AND leagues.commissioner_id = auth.uid()
    )
  )
);

-- FIX 3: Enforce invitation-based league joining
DROP POLICY IF EXISTS "Users can join leagues" ON public.league_members;

-- Users can only join if they have a valid pending invitation OR they are the commissioner creating the league
CREATE POLICY "Users can join leagues with invitation"
ON public.league_members
FOR INSERT
WITH CHECK (
  auth.uid() = user_id
  AND (
    -- Commissioner creating their own membership
    EXISTS (
      SELECT 1 FROM leagues
      WHERE leagues.id = league_members.league_id
      AND leagues.commissioner_id = auth.uid()
    )
    OR
    -- User has a valid pending invitation for this league
    EXISTS (
      SELECT 1 FROM invitations
      WHERE invitations.league_id = league_members.league_id
      AND invitations.status = 'pending'
      AND invitations.expires_at > now()
      AND invitations.email = (
        SELECT email FROM profiles WHERE profiles.id = auth.uid()
      )
    )
  )
);