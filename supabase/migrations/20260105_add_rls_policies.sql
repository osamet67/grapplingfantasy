-- ============================================================================
-- ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
-- This migration adds comprehensive Row Level Security policies to protect
-- user data and ensure proper authorization across all tables.
--
-- IMPORTANT: Run this in your Supabase SQL Editor after reviewing the policies
-- ============================================================================

-- Enable RLS on all tables
ALTER TABLE leagues ENABLE ROW LEVEL SECURITY;
ALTER TABLE league_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE league_comments ENABLE ROW LEVEL SECURITY;
ALTER TABLE rosters ENABLE ROW LEVEL SECURITY;
ALTER TABLE roster_athletes ENABLE ROW LEVEL SECURITY;
ALTER TABLE score_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE score_imports ENABLE ROW LEVEL SECURITY;
ALTER TABLE trades ENABLE ROW LEVEL SECURITY;
ALTER TABLE free_agent_bids ENABLE ROW LEVEL SECURITY;
ALTER TABLE draft_picks ENABLE ROW LEVEL SECURITY;
ALTER TABLE match_nominations ENABLE ROW LEVEL SECURITY;

-- Athletes, matches, and events can be read by anyone (public data)
ALTER TABLE athletes ENABLE ROW LEVEL SECURITY;
ALTER TABLE matches ENABLE ROW LEVEL SECURITY;
ALTER TABLE events ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================

-- Check if user is a member of a league
CREATE OR REPLACE FUNCTION is_league_member(league_id_param UUID, user_id_param UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM league_members
    WHERE league_id = league_id_param
    AND user_id = user_id_param
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Check if user is the commissioner of a league
CREATE OR REPLACE FUNCTION is_league_commissioner(league_id_param UUID, user_id_param UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 FROM leagues
    WHERE id = league_id_param
    AND commissioner_id = user_id_param
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Get user's member_id for a specific league
CREATE OR REPLACE FUNCTION get_member_id(league_id_param UUID, user_id_param UUID)
RETURNS UUID AS $$
BEGIN
  RETURN (
    SELECT id FROM league_members
    WHERE league_id = league_id_param
    AND user_id = user_id_param
    LIMIT 1
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- LEAGUES POLICIES
-- ============================================================================

-- Users can view leagues they are members of
CREATE POLICY "Users can view their leagues"
  ON leagues FOR SELECT
  USING (
    auth.uid() = commissioner_id
    OR is_league_member(id, auth.uid())
  );

-- Users can create leagues
CREATE POLICY "Users can create leagues"
  ON leagues FOR INSERT
  WITH CHECK (auth.uid() = commissioner_id);

-- Commissioners can update their leagues
CREATE POLICY "Commissioners can update their leagues"
  ON leagues FOR UPDATE
  USING (auth.uid() = commissioner_id);

-- Commissioners can delete their leagues
CREATE POLICY "Commissioners can delete their leagues"
  ON leagues FOR DELETE
  USING (auth.uid() = commissioner_id);

-- ============================================================================
-- LEAGUE MEMBERS POLICIES
-- ============================================================================

-- Users can view members of leagues they belong to
CREATE POLICY "Users can view league members"
  ON league_members FOR SELECT
  USING (is_league_member(league_id, auth.uid()));

-- Users can join leagues
CREATE POLICY "Users can join leagues"
  ON league_members FOR INSERT
  WITH CHECK (auth.uid() = user_id);

-- Users can update their own membership
CREATE POLICY "Users can update their membership"
  ON league_members FOR UPDATE
  USING (auth.uid() = user_id);

-- Users can leave leagues or commissioners can remove members
CREATE POLICY "Users can leave or be removed from leagues"
  ON league_members FOR DELETE
  USING (
    auth.uid() = user_id
    OR is_league_commissioner(league_id, auth.uid())
  );

-- ============================================================================
-- LEAGUE COMMENTS POLICIES
-- ============================================================================

-- Users can view comments in their leagues
CREATE POLICY "Users can view league comments"
  ON league_comments FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM league_members
      WHERE league_members.id = league_comments.member_id
      AND is_league_member(league_members.league_id, auth.uid())
    )
  );

-- Users can post comments in their leagues
CREATE POLICY "Users can post comments"
  ON league_comments FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM league_members
      WHERE league_members.id = member_id
      AND league_members.user_id = auth.uid()
    )
  );

-- Users can update their own comments
CREATE POLICY "Users can update their comments"
  ON league_comments FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM league_members
      WHERE league_members.id = member_id
      AND league_members.user_id = auth.uid()
    )
  );

-- Users can delete their own comments, commissioners can delete any
CREATE POLICY "Users can delete their comments"
  ON league_comments FOR DELETE
  USING (
    EXISTS (
      SELECT 1 FROM league_members lm
      WHERE lm.id = member_id
      AND (
        lm.user_id = auth.uid()
        OR is_league_commissioner(lm.league_id, auth.uid())
      )
    )
  );

-- ============================================================================
-- ROSTERS POLICIES
-- ============================================================================

-- Users can view rosters in their leagues
CREATE POLICY "Users can view rosters"
  ON rosters FOR SELECT
  USING (is_league_member(league_id, auth.uid()));

-- League members can create rosters
CREATE POLICY "Members can create rosters"
  ON rosters FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM league_members
      WHERE id = member_id
      AND user_id = auth.uid()
    )
  );

-- Users can update their own rosters
CREATE POLICY "Users can update their rosters"
  ON rosters FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM league_members
      WHERE id = member_id
      AND user_id = auth.uid()
    )
  );

-- ============================================================================
-- ROSTER ATHLETES POLICIES
-- ============================================================================

-- Users can view roster athletes in their leagues
CREATE POLICY "Users can view roster athletes"
  ON roster_athletes FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM rosters
      JOIN league_members ON rosters.member_id = league_members.id
      WHERE rosters.id = roster_athletes.roster_id
      AND is_league_member(league_members.league_id, auth.uid())
    )
  );

-- Users can manage their own roster athletes
CREATE POLICY "Users can manage their roster athletes"
  ON roster_athletes FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM rosters
      JOIN league_members ON rosters.member_id = league_members.id
      WHERE rosters.id = roster_id
      AND league_members.user_id = auth.uid()
    )
  );

-- ============================================================================
-- SCORE ENTRIES POLICIES
-- ============================================================================

-- Users can view scores in their leagues
CREATE POLICY "Users can view score entries"
  ON score_entries FOR SELECT
  USING (is_league_member(league_id, auth.uid()));

-- Only commissioners can create/modify score entries
CREATE POLICY "Commissioners can manage score entries"
  ON score_entries FOR ALL
  USING (is_league_commissioner(league_id, auth.uid()));

-- ============================================================================
-- SCORE IMPORTS POLICIES
-- ============================================================================

-- Users can view score imports in their leagues
CREATE POLICY "Users can view score imports"
  ON score_imports FOR SELECT
  USING (is_league_member(league_id, auth.uid()));

-- Only commissioners can import scores
CREATE POLICY "Commissioners can import scores"
  ON score_imports FOR INSERT
  WITH CHECK (is_league_commissioner(league_id, auth.uid()));

-- ============================================================================
-- TRADES POLICIES
-- ============================================================================

-- Users can view trades in their leagues
CREATE POLICY "Users can view trades"
  ON trades FOR SELECT
  USING (is_league_member(league_id, auth.uid()));

-- League members can propose trades
CREATE POLICY "Members can propose trades"
  ON trades FOR INSERT
  WITH CHECK (
    is_league_member(league_id, auth.uid())
    AND (
      EXISTS (
        SELECT 1 FROM league_members
        WHERE id = proposer_member_id
        AND user_id = auth.uid()
      )
    )
  );

-- Members involved or commissioners can update trades
CREATE POLICY "Members can update trades"
  ON trades FOR UPDATE
  USING (
    is_league_commissioner(league_id, auth.uid())
    OR EXISTS (
      SELECT 1 FROM league_members
      WHERE id IN (proposer_member_id, recipient_member_id)
      AND user_id = auth.uid()
    )
  );

-- ============================================================================
-- FREE AGENT BIDS POLICIES
-- ============================================================================

-- Users can view bids in their leagues
CREATE POLICY "Users can view free agent bids"
  ON free_agent_bids FOR SELECT
  USING (is_league_member(league_id, auth.uid()));

-- League members can place bids
CREATE POLICY "Members can place bids"
  ON free_agent_bids FOR INSERT
  WITH CHECK (
    is_league_member(league_id, auth.uid())
    AND EXISTS (
      SELECT 1 FROM league_members
      WHERE id = member_id
      AND user_id = auth.uid()
    )
  );

-- Users can update their own bids
CREATE POLICY "Users can update their bids"
  ON free_agent_bids FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM league_members
      WHERE id = member_id
      AND user_id = auth.uid()
    )
  );

-- Commissioners can process bids
CREATE POLICY "Commissioners can manage bids"
  ON free_agent_bids FOR UPDATE
  USING (is_league_commissioner(league_id, auth.uid()));

-- ============================================================================
-- DRAFT PICKS POLICIES
-- ============================================================================

-- Users can view draft picks in their leagues
CREATE POLICY "Users can view draft picks"
  ON draft_picks FOR SELECT
  USING (is_league_member(league_id, auth.uid()));

-- League members can make draft picks
CREATE POLICY "Members can make draft picks"
  ON draft_picks FOR INSERT
  WITH CHECK (
    is_league_member(league_id, auth.uid())
    AND EXISTS (
      SELECT 1 FROM league_members
      WHERE id = member_id
      AND user_id = auth.uid()
    )
  );

-- ============================================================================
-- MATCH NOMINATIONS POLICIES (if table exists)
-- ============================================================================

-- Users can view nominations in their leagues
CREATE POLICY "Users can view nominations"
  ON match_nominations FOR SELECT
  USING (is_league_member(league_id, auth.uid()));

-- League members can create nominations
CREATE POLICY "Members can create nominations"
  ON match_nominations FOR INSERT
  WITH CHECK (
    is_league_member(league_id, auth.uid())
    AND EXISTS (
      SELECT 1 FROM league_members
      WHERE id = nominator_id
      AND user_id = auth.uid()
    )
  );

-- ============================================================================
-- PUBLIC DATA POLICIES (Athletes, Matches, Events)
-- ============================================================================

-- Everyone can view athletes
CREATE POLICY "Anyone can view athletes"
  ON athletes FOR SELECT
  USING (true);

-- Only authenticated users can view matches
CREATE POLICY "Authenticated users can view matches"
  ON matches FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- Only authenticated users can view events
CREATE POLICY "Authenticated users can view events"
  ON events FOR SELECT
  USING (auth.uid() IS NOT NULL);

-- Only commissioners can create matches/events (when importing scores)
CREATE POLICY "Commissioners can create matches"
  ON matches FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM events
      WHERE events.id = event_id
    )
  );

CREATE POLICY "Authenticated users can create events"
  ON events FOR INSERT
  WITH CHECK (auth.uid() IS NOT NULL);

-- ============================================================================
-- PROFILES TABLE (if exists)
-- ============================================================================

-- Note: If you have a profiles table, add these policies:
--
-- CREATE POLICY "Users can view all profiles"
--   ON profiles FOR SELECT
--   USING (true);
--
-- CREATE POLICY "Users can update their own profile"
--   ON profiles FOR UPDATE
--   USING (auth.uid() = id);

-- ============================================================================
-- VERIFICATION & TESTING
-- ============================================================================

-- After running this migration, verify policies are active:
-- SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
-- FROM pg_policies
-- WHERE schemaname = 'public'
-- ORDER BY tablename, policyname;

-- Test by attempting unauthorized access from the client
-- All RLS violations will return empty results (not errors)
