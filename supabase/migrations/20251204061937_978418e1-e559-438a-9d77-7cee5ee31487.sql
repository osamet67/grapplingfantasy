-- Add foreign key to league_comments for proper joins
ALTER TABLE public.league_comments 
ADD CONSTRAINT league_comments_league_id_fkey 
FOREIGN KEY (league_id) REFERENCES public.leagues(id) ON DELETE CASCADE;

ALTER TABLE public.league_comments 
ADD CONSTRAINT league_comments_member_id_fkey 
FOREIGN KEY (member_id) REFERENCES public.league_members(id) ON DELETE CASCADE;