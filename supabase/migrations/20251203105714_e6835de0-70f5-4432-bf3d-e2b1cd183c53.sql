-- Allow viewing invitations by token (for unauthenticated invite flow)
CREATE POLICY "Anyone can view invitations by token"
ON public.invitations FOR SELECT
USING (true);
