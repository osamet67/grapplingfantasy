-- Create enums
CREATE TYPE public.season_type AS ENUM ('full', 'half', 'event_arc');
CREATE TYPE public.league_status AS ENUM ('pre_draft', 'drafting', 'active', 'completed');
CREATE TYPE public.member_role AS ENUM ('commissioner', 'player');
CREATE TYPE public.invitation_status AS ENUM ('pending', 'accepted', 'expired');
CREATE TYPE public.slot_type AS ENUM ('active', 'reserve');
CREATE TYPE public.acquired_via AS ENUM ('draft', 'trade', 'free_agency');
CREATE TYPE public.nomination_status AS ENUM ('active', 'won');

-- Profiles table
CREATE TABLE public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Leagues table
CREATE TABLE public.leagues (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  season_type season_type NOT NULL DEFAULT 'full',
  event_arc_description TEXT,
  commissioner_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status league_status NOT NULL DEFAULT 'pre_draft',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- League members table
CREATE TABLE public.league_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id UUID NOT NULL REFERENCES public.leagues(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role member_role NOT NULL DEFAULT 'player',
  team_name TEXT NOT NULL,
  budget_remaining INTEGER NOT NULL DEFAULT 100,
  injury_replacements_used INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(league_id, user_id)
);

-- Invitations table
CREATE TABLE public.invitations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id UUID NOT NULL REFERENCES public.leagues(id) ON DELETE CASCADE,
  email TEXT NOT NULL,
  invited_by_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  status invitation_status NOT NULL DEFAULT 'pending',
  token UUID NOT NULL DEFAULT gen_random_uuid(),
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  expires_at TIMESTAMPTZ NOT NULL DEFAULT (now() + interval '7 days')
);

-- Athletes table (global database)
CREATE TABLE public.athletes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  team TEXT,
  belt TEXT,
  weight_class TEXT,
  is_active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Roster slots table
CREATE TABLE public.roster_slots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  league_member_id UUID NOT NULL REFERENCES public.league_members(id) ON DELETE CASCADE,
  athlete_id UUID NOT NULL REFERENCES public.athletes(id) ON DELETE CASCADE,
  slot_type slot_type NOT NULL DEFAULT 'active',
  acquired_via acquired_via NOT NULL DEFAULT 'draft',
  purchase_price INTEGER NOT NULL DEFAULT 0,
  active BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Draft nominations table
CREATE TABLE public.draft_nominations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id UUID NOT NULL REFERENCES public.leagues(id) ON DELETE CASCADE,
  nominated_by_member_id UUID NOT NULL REFERENCES public.league_members(id) ON DELETE CASCADE,
  athlete_id UUID NOT NULL REFERENCES public.athletes(id) ON DELETE CASCADE,
  current_bid INTEGER NOT NULL DEFAULT 1,
  leading_member_id UUID REFERENCES public.league_members(id),
  status nomination_status NOT NULL DEFAULT 'active',
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leagues ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.league_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invitations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.athletes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.roster_slots ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.draft_nominations ENABLE ROW LEVEL SECURITY;

-- Profiles policies
CREATE POLICY "Users can view all profiles" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Leagues policies
CREATE POLICY "Anyone can view leagues they belong to" ON public.leagues FOR SELECT 
  USING (
    commissioner_id = auth.uid() OR 
    EXISTS (SELECT 1 FROM public.league_members WHERE league_id = leagues.id AND user_id = auth.uid())
  );
CREATE POLICY "Authenticated users can create leagues" ON public.leagues FOR INSERT WITH CHECK (auth.uid() = commissioner_id);
CREATE POLICY "Commissioners can update their leagues" ON public.leagues FOR UPDATE USING (commissioner_id = auth.uid());
CREATE POLICY "Commissioners can delete their leagues" ON public.leagues FOR DELETE USING (commissioner_id = auth.uid());

-- League members policies
CREATE POLICY "Members can view league members" ON public.league_members FOR SELECT 
  USING (EXISTS (SELECT 1 FROM public.league_members lm WHERE lm.league_id = league_members.league_id AND lm.user_id = auth.uid()));
CREATE POLICY "Users can join leagues" ON public.league_members FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own membership" ON public.league_members FOR UPDATE USING (user_id = auth.uid());

-- Invitations policies
CREATE POLICY "Users can view invitations to their email or leagues they commissioned" ON public.invitations FOR SELECT 
  USING (
    invited_by_user_id = auth.uid() OR
    EXISTS (SELECT 1 FROM public.leagues WHERE id = invitations.league_id AND commissioner_id = auth.uid())
  );
CREATE POLICY "Commissioners can create invitations" ON public.invitations FOR INSERT 
  WITH CHECK (EXISTS (SELECT 1 FROM public.leagues WHERE id = league_id AND commissioner_id = auth.uid()));
CREATE POLICY "Commissioners can update invitations" ON public.invitations FOR UPDATE 
  USING (EXISTS (SELECT 1 FROM public.leagues WHERE id = league_id AND commissioner_id = auth.uid()));

-- Athletes policies (read-only for all authenticated users)
CREATE POLICY "Anyone can view athletes" ON public.athletes FOR SELECT USING (true);

-- Roster slots policies
CREATE POLICY "Members can view roster slots in their leagues" ON public.roster_slots FOR SELECT 
  USING (EXISTS (
    SELECT 1 FROM public.league_members lm 
    WHERE lm.id = roster_slots.league_member_id 
    AND EXISTS (SELECT 1 FROM public.league_members lm2 WHERE lm2.league_id = lm.league_id AND lm2.user_id = auth.uid())
  ));
CREATE POLICY "Users can manage own roster" ON public.roster_slots FOR INSERT 
  WITH CHECK (EXISTS (SELECT 1 FROM public.league_members WHERE id = league_member_id AND user_id = auth.uid()));
CREATE POLICY "Users can update own roster" ON public.roster_slots FOR UPDATE 
  USING (EXISTS (SELECT 1 FROM public.league_members WHERE id = league_member_id AND user_id = auth.uid()));

-- Draft nominations policies
CREATE POLICY "Members can view nominations in their leagues" ON public.draft_nominations FOR SELECT 
  USING (EXISTS (SELECT 1 FROM public.league_members WHERE league_id = draft_nominations.league_id AND user_id = auth.uid()));
CREATE POLICY "Members can create nominations" ON public.draft_nominations FOR INSERT 
  WITH CHECK (EXISTS (SELECT 1 FROM public.league_members WHERE league_id = draft_nominations.league_id AND user_id = auth.uid()));
CREATE POLICY "Members can update nominations (bidding)" ON public.draft_nominations FOR UPDATE 
  USING (EXISTS (SELECT 1 FROM public.league_members WHERE league_id = draft_nominations.league_id AND user_id = auth.uid()));

-- Function to handle new user creation
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, email, name)
  VALUES (NEW.id, NEW.email, COALESCE(NEW.raw_user_meta_data->>'name', split_part(NEW.email, '@', 1)));
  RETURN NEW;
END;
$$;

-- Trigger for new user creation
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- Function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Triggers for updated_at
CREATE TRIGGER update_profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_leagues_updated_at BEFORE UPDATE ON public.leagues FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_draft_nominations_updated_at BEFORE UPDATE ON public.draft_nominations FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert some sample athletes
INSERT INTO public.athletes (name, team, belt, weight_class) VALUES
  ('Gordon Ryan', 'New Wave Jiu-Jitsu', 'Black', 'Super Heavy'),
  ('Felipe Pena', 'Dream Art', 'Black', 'Super Heavy'),
  ('Giancarlo Bodoni', 'New Wave Jiu-Jitsu', 'Black', 'Medium Heavy'),
  ('Kade Ruotolo', 'Atos', 'Black', 'Lightweight'),
  ('Tye Ruotolo', 'Atos', 'Black', 'Middleweight'),
  ('Nicholas Meregali', 'New Wave Jiu-Jitsu', 'Black', 'Super Heavy'),
  ('Mica Galvao', 'Fight Sports', 'Black', 'Middleweight'),
  ('Diogo Reis', 'Fight Sports', 'Black', 'Lightweight'),
  ('Fabricio Andrey', 'Dream Art', 'Black', 'Featherweight'),
  ('Mikey Musumeci', 'B-Team', 'Black', 'Roosterweight'),
  ('Brianna Ste-Marie', 'Atos', 'Black', 'Featherweight'),
  ('Gabi Garcia', 'Alliance', 'Black', 'Super Heavy'),
  ('Ffion Davies', 'PSLPB Cicero Costha', 'Black', 'Lightweight'),
  ('Amy Campo', 'New Wave Jiu-Jitsu', 'Black', 'Middleweight'),
  ('Elder Cruz', 'Atos', 'Black', 'Roosterweight'),
  ('Diego Pato Oliveira', 'GFTeam', 'Black', 'Featherweight'),
  ('Adam Wardzinski', 'Checkmat', 'Black', 'Super Heavy'),
  ('Victor Hugo Marques', 'Six Blades', 'Black', 'Ultra Heavy'),
  ('Tommy Langaker', 'Frontline Academy', 'Black', 'Middleweight'),
  ('Levi Jones-Leary', 'Unity', 'Black', 'Middleweight');