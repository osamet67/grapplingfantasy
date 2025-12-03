-- FIX 1: Restrict profiles table to only show own profile or league members' profiles
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;

CREATE POLICY "Users can view own profile or league members profiles"
ON public.profiles FOR SELECT
USING (
  auth.uid() = id 
  OR EXISTS (
    SELECT 1 FROM public.league_members lm1
    JOIN public.league_members lm2 ON lm1.league_id = lm2.league_id
    WHERE lm1.user_id = auth.uid() AND lm2.user_id = profiles.id
  )
);

-- FIX 2: Allow invited users to view their invitations by email
DROP POLICY IF EXISTS "Users can view invitations to their email or leagues they commi" ON public.invitations;

CREATE POLICY "Users can view their invitations"
ON public.invitations FOR SELECT
USING (
  invited_by_user_id = auth.uid() 
  OR EXISTS (
    SELECT 1 FROM public.leagues WHERE leagues.id = invitations.league_id AND leagues.commissioner_id = auth.uid()
  )
  OR EXISTS (
    SELECT 1 FROM public.profiles WHERE profiles.id = auth.uid() AND profiles.email = invitations.email
  )
);

-- FIX 3: Allow users to leave leagues (delete own membership)
CREATE POLICY "Users can leave leagues"
ON public.league_members FOR DELETE
USING (user_id = auth.uid());

-- FIX 4: Allow users to drop athletes from roster
CREATE POLICY "Users can delete own roster slots"
ON public.roster_slots FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.league_members
    WHERE league_members.id = roster_slots.league_member_id 
    AND league_members.user_id = auth.uid()
  )
);

-- FIX 5: Allow nominators to withdraw active nominations
CREATE POLICY "Members can withdraw active nominations"
ON public.draft_nominations FOR DELETE
USING (
  status = 'active' AND
  EXISTS (
    SELECT 1 FROM public.league_members
    WHERE league_members.id = draft_nominations.nominated_by_member_id 
    AND league_members.user_id = auth.uid()
  )
);

-- FIX 6: Allow users to cancel their active bids
CREATE POLICY "Members can cancel own active bids"
ON public.free_agency_bids FOR DELETE
USING (
  status = 'active' AND
  EXISTS (
    SELECT 1 FROM public.league_members
    WHERE league_members.id = free_agency_bids.member_id 
    AND league_members.user_id = auth.uid()
  )
);

-- FIX 7: Allow proposers to cancel pending trade proposals
CREATE POLICY "Proposers can cancel pending trades"
ON public.trade_proposals FOR DELETE
USING (
  status = 'pending' AND
  EXISTS (
    SELECT 1 FROM public.league_members
    WHERE league_members.id = trade_proposals.proposer_member_id 
    AND league_members.user_id = auth.uid()
  )
);

-- FIX 8: Allow commissioners to update/delete score entries
CREATE POLICY "Commissioners can update scores"
ON public.score_entries FOR UPDATE
USING (
  EXISTS (
    SELECT 1 FROM public.leagues
    WHERE leagues.id = score_entries.league_id AND leagues.commissioner_id = auth.uid()
  )
);

CREATE POLICY "Commissioners can delete scores"
ON public.score_entries FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.leagues
    WHERE leagues.id = score_entries.league_id AND leagues.commissioner_id = auth.uid()
  )
);

-- FIX 9: Allow commissioners to delete score imports
CREATE POLICY "Commissioners can delete imports"
ON public.score_imports FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM public.leagues
    WHERE leagues.id = score_imports.league_id AND leagues.commissioner_id = auth.uid()
  )
);