-- Create league_comments table
CREATE TABLE public.league_comments (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  league_id uuid NOT NULL,
  member_id uuid NOT NULL,
  content text NOT NULL,
  created_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.league_comments ENABLE ROW LEVEL SECURITY;

-- Members can view comments in their leagues
CREATE POLICY "Members can view league comments"
ON public.league_comments
FOR SELECT
USING (EXISTS (
  SELECT 1 FROM public.league_members
  WHERE league_members.league_id = league_comments.league_id
    AND league_members.user_id = auth.uid()
));

-- Members can create comments
CREATE POLICY "Members can create comments"
ON public.league_comments
FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM public.league_members
  WHERE league_members.id = league_comments.member_id
    AND league_members.user_id = auth.uid()
));

-- Members can delete own comments
CREATE POLICY "Members can delete own comments"
ON public.league_comments
FOR DELETE
USING (EXISTS (
  SELECT 1 FROM public.league_members
  WHERE league_members.id = league_comments.member_id
    AND league_members.user_id = auth.uid()
));

-- Enable realtime for comments
ALTER PUBLICATION supabase_realtime ADD TABLE public.league_comments;