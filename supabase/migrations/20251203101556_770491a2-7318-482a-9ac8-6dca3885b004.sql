-- Create trade_proposals table
CREATE TABLE public.trade_proposals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  league_id UUID NOT NULL REFERENCES public.leagues(id) ON DELETE CASCADE,
  proposer_member_id UUID NOT NULL REFERENCES public.league_members(id) ON DELETE CASCADE,
  target_member_id UUID NOT NULL REFERENCES public.league_members(id) ON DELETE CASCADE,
  credits_from_proposer INTEGER NOT NULL DEFAULT 0,
  credits_from_target INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + interval '48 hours')
);

-- Create trade_athletes table (athletes involved in trade)
CREATE TABLE public.trade_athletes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  trade_proposal_id UUID NOT NULL REFERENCES public.trade_proposals(id) ON DELETE CASCADE,
  athlete_id UUID NOT NULL REFERENCES public.athletes(id),
  from_member_id UUID NOT NULL REFERENCES public.league_members(id),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create trade_votes table
CREATE TABLE public.trade_votes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  trade_proposal_id UUID NOT NULL REFERENCES public.trade_proposals(id) ON DELETE CASCADE,
  voter_member_id UUID NOT NULL REFERENCES public.league_members(id),
  vote BOOLEAN NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(trade_proposal_id, voter_member_id)
);

-- Create free_agency_bids table
CREATE TABLE public.free_agency_bids (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  league_id UUID NOT NULL REFERENCES public.leagues(id) ON DELETE CASCADE,
  athlete_id UUID NOT NULL REFERENCES public.athletes(id),
  member_id UUID NOT NULL REFERENCES public.league_members(id),
  bid_amount INTEGER NOT NULL CHECK (bid_amount >= 1),
  status TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'won', 'outbid', 'cancelled')),
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + interval '24 hours')
);

-- Enable RLS
ALTER TABLE public.trade_proposals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trade_athletes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.trade_votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.free_agency_bids ENABLE ROW LEVEL SECURITY;

-- RLS for trade_proposals
CREATE POLICY "Members can view trades in their leagues"
ON public.trade_proposals FOR SELECT
USING (EXISTS (
  SELECT 1 FROM league_members
  WHERE league_members.league_id = trade_proposals.league_id
  AND league_members.user_id = auth.uid()
));

CREATE POLICY "Members can create trade proposals"
ON public.trade_proposals FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM league_members
  WHERE league_members.id = trade_proposals.proposer_member_id
  AND league_members.user_id = auth.uid()
));

CREATE POLICY "Proposers can update their proposals"
ON public.trade_proposals FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM league_members
  WHERE league_members.id = trade_proposals.proposer_member_id
  AND league_members.user_id = auth.uid()
));

-- RLS for trade_athletes
CREATE POLICY "Members can view trade athletes"
ON public.trade_athletes FOR SELECT
USING (EXISTS (
  SELECT 1 FROM trade_proposals tp
  JOIN league_members lm ON lm.league_id = tp.league_id
  WHERE tp.id = trade_athletes.trade_proposal_id
  AND lm.user_id = auth.uid()
));

CREATE POLICY "Members can add trade athletes"
ON public.trade_athletes FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM trade_proposals tp
  JOIN league_members lm ON lm.id = tp.proposer_member_id
  WHERE tp.id = trade_athletes.trade_proposal_id
  AND lm.user_id = auth.uid()
));

-- RLS for trade_votes
CREATE POLICY "Members can view votes"
ON public.trade_votes FOR SELECT
USING (EXISTS (
  SELECT 1 FROM trade_proposals tp
  JOIN league_members lm ON lm.league_id = tp.league_id
  WHERE tp.id = trade_votes.trade_proposal_id
  AND lm.user_id = auth.uid()
));

CREATE POLICY "Members can vote on trades"
ON public.trade_votes FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM league_members
  WHERE league_members.id = trade_votes.voter_member_id
  AND league_members.user_id = auth.uid()
));

-- RLS for free_agency_bids
CREATE POLICY "Members can view bids in their leagues"
ON public.free_agency_bids FOR SELECT
USING (EXISTS (
  SELECT 1 FROM league_members
  WHERE league_members.league_id = free_agency_bids.league_id
  AND league_members.user_id = auth.uid()
));

CREATE POLICY "Members can create bids"
ON public.free_agency_bids FOR INSERT
WITH CHECK (EXISTS (
  SELECT 1 FROM league_members
  WHERE league_members.id = free_agency_bids.member_id
  AND league_members.user_id = auth.uid()
));

CREATE POLICY "Members can update own bids"
ON public.free_agency_bids FOR UPDATE
USING (EXISTS (
  SELECT 1 FROM league_members
  WHERE league_members.id = free_agency_bids.member_id
  AND league_members.user_id = auth.uid()
));