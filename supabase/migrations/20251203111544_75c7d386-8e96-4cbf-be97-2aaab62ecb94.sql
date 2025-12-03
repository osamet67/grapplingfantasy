-- Allow commissioners to kick members before the draft starts
CREATE POLICY "Commissioners can kick members before draft"
ON public.league_members
FOR DELETE
USING (
  EXISTS (
    SELECT 1 FROM leagues
    WHERE leagues.id = league_members.league_id
    AND leagues.commissioner_id = auth.uid()
    AND leagues.status = 'pre_draft'
  )
  AND league_members.user_id != auth.uid() -- Can't kick yourself
);