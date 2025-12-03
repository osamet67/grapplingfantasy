-- Create event type enum
CREATE TYPE public.event_tier AS ENUM ('major', 'regional', 'minor', 'superfight');
CREATE TYPE public.match_result AS ENUM ('win', 'loss', 'dq_win', 'walkover_win', 'bye', 'no_show');
CREATE TYPE public.win_method AS ENUM ('submission', 'points_10plus', 'points_2_9', 'advantages', 'ref_decision', 'none');
CREATE TYPE public.opponent_tier AS ENUM ('higher', 'same', 'lower', 'famous');

-- Events table (competitions)
CREATE TABLE public.events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  tier event_tier NOT NULL DEFAULT 'minor',
  multiplier DECIMAL(3,1) NOT NULL DEFAULT 1.0,
  event_date DATE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Matches table (individual athlete performances)
CREATE TABLE public.matches (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.events(id) ON DELETE CASCADE,
  athlete_id UUID NOT NULL REFERENCES public.athletes(id) ON DELETE CASCADE,
  result match_result NOT NULL,
  method win_method NOT NULL DEFAULT 'none',
  opponent_tier opponent_tier,
  is_podium_gold BOOLEAN NOT NULL DEFAULT false,
  is_podium_silver BOOLEAN NOT NULL DEFAULT false,
  is_podium_bronze BOOLEAN NOT NULL DEFAULT false,
  raw_points INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Score entries table (per athlete, per league)
CREATE TABLE public.score_entries (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id UUID NOT NULL REFERENCES public.leagues(id) ON DELETE CASCADE,
  athlete_id UUID NOT NULL REFERENCES public.athletes(id) ON DELETE CASCADE,
  match_id UUID NOT NULL REFERENCES public.matches(id) ON DELETE CASCADE,
  points_earned INTEGER NOT NULL DEFAULT 0,
  breakdown JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE(league_id, match_id, athlete_id)
);

-- Score imports (raw text blobs from commissioner)
CREATE TABLE public.score_imports (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  league_id UUID NOT NULL REFERENCES public.leagues(id) ON DELETE CASCADE,
  imported_by_user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  raw_text TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  parsed_results JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.score_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.score_imports ENABLE ROW LEVEL SECURITY;

-- Events policies (public read)
CREATE POLICY "Anyone can view events" ON public.events FOR SELECT USING (true);

-- Matches policies (public read)
CREATE POLICY "Anyone can view matches" ON public.matches FOR SELECT USING (true);

-- Score entries policies
CREATE POLICY "Members can view scores in their leagues" ON public.score_entries FOR SELECT 
  USING (EXISTS (SELECT 1 FROM public.league_members WHERE league_id = score_entries.league_id AND user_id = auth.uid()));
CREATE POLICY "Commissioners can insert scores" ON public.score_entries FOR INSERT 
  WITH CHECK (EXISTS (SELECT 1 FROM public.leagues WHERE id = league_id AND commissioner_id = auth.uid()));

-- Score imports policies
CREATE POLICY "Commissioners can view their imports" ON public.score_imports FOR SELECT 
  USING (EXISTS (SELECT 1 FROM public.leagues WHERE id = league_id AND commissioner_id = auth.uid()));
CREATE POLICY "Commissioners can create imports" ON public.score_imports FOR INSERT 
  WITH CHECK (EXISTS (SELECT 1 FROM public.leagues WHERE id = league_id AND commissioner_id = auth.uid()));
CREATE POLICY "Commissioners can update imports" ON public.score_imports FOR UPDATE 
  USING (EXISTS (SELECT 1 FROM public.leagues WHERE id = league_id AND commissioner_id = auth.uid()));