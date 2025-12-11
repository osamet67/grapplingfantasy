-- Create a trigger function to enforce max 6 roster slots per member
CREATE OR REPLACE FUNCTION public.check_roster_size_limit()
RETURNS TRIGGER AS $$
DECLARE
  current_count INTEGER;
  max_roster_size INTEGER := 6;
BEGIN
  SELECT COUNT(*) INTO current_count
  FROM public.roster_slots
  WHERE league_member_id = NEW.league_member_id;
  
  IF current_count >= max_roster_size THEN
    RAISE EXCEPTION 'Roster size limit reached. Maximum % athletes allowed per team.', max_roster_size;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create the trigger
CREATE TRIGGER enforce_roster_size_limit
BEFORE INSERT ON public.roster_slots
FOR EACH ROW
EXECUTE FUNCTION public.check_roster_size_limit();