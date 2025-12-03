import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { useToast } from '@/hooks/use-toast';
import { Trophy, ArrowLeft, Medal, TrendingUp, Crown, FileText } from 'lucide-react';

interface League {
  id: string;
  name: string;
  commissioner_id: string;
}

interface MemberStanding {
  id: string;
  team_name: string;
  user_id: string;
  total_points: number;
  gold_medals: number;
  silver_medals: number;
  bronze_medals: number;
  profiles: { name: string | null; email: string };
}

interface AthleteScore {
  athlete_id: string;
  athlete_name: string;
  total_points: number;
  match_count: number;
}

const Standings = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [league, setLeague] = useState<League | null>(null);
  const [standings, setStandings] = useState<MemberStanding[]>([]);
  const [athleteScores, setAthleteScores] = useState<AthleteScore[]>([]);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const isCommissioner = league?.commissioner_id === user?.id;

  useEffect(() => {
    if (id) fetchStandings();
  }, [id]);

  const fetchStandings = async () => {
    try {
      // Fetch league
      const { data: leagueData, error: leagueError } = await supabase
        .from('leagues')
        .select('id, name, commissioner_id')
        .eq('id', id)
        .single();

      if (leagueError) throw leagueError;
      setLeague(leagueData);

      // Fetch members with their roster
      const { data: membersData, error: membersError } = await supabase
        .from('league_members')
        .select(`
          id,
          team_name,
          user_id,
          profiles (name, email)
        `)
        .eq('league_id', id);

      if (membersError) throw membersError;

      // Fetch score entries for this league
      const { data: scoresData, error: scoresError } = await supabase
        .from('score_entries')
        .select(`
          athlete_id,
          points_earned,
          breakdown,
          matches (
            is_podium_gold,
            is_podium_silver,
            is_podium_bronze
          )
        `)
        .eq('league_id', id);

      if (scoresError) throw scoresError;

      // Fetch roster slots to map athletes to members
      const { data: rosterData, error: rosterError } = await supabase
        .from('roster_slots')
        .select('league_member_id, athlete_id')
        .in('league_member_id', membersData.map(m => m.id));

      if (rosterError) throw rosterError;

      // Build athlete -> member mapping
      const athleteToMember: Record<string, string> = {};
      rosterData.forEach(slot => {
        athleteToMember[slot.athlete_id] = slot.league_member_id;
      });

      // Calculate standings
      const memberScores: Record<string, { points: number; gold: number; silver: number; bronze: number }> = {};
      membersData.forEach(m => {
        memberScores[m.id] = { points: 0, gold: 0, silver: 0, bronze: 0 };
      });

      const athletePointsMap: Record<string, { points: number; count: number; name?: string }> = {};

      scoresData?.forEach(score => {
        const memberId = athleteToMember[score.athlete_id];
        if (memberId && memberScores[memberId]) {
          memberScores[memberId].points += score.points_earned;
          if (score.matches?.is_podium_gold) memberScores[memberId].gold++;
          if (score.matches?.is_podium_silver) memberScores[memberId].silver++;
          if (score.matches?.is_podium_bronze) memberScores[memberId].bronze++;
        }

        // Track per-athlete scores
        if (!athletePointsMap[score.athlete_id]) {
          athletePointsMap[score.athlete_id] = { points: 0, count: 0 };
        }
        athletePointsMap[score.athlete_id].points += score.points_earned;
        athletePointsMap[score.athlete_id].count++;
      });

      // Fetch athlete names
      const athleteIds = Object.keys(athletePointsMap);
      if (athleteIds.length > 0) {
        const { data: athletesData } = await supabase
          .from('athletes')
          .select('id, name')
          .in('id', athleteIds);

        athletesData?.forEach(a => {
          if (athletePointsMap[a.id]) {
            athletePointsMap[a.id].name = a.name;
          }
        });
      }

      // Build standings array
      const standingsArray: MemberStanding[] = membersData.map(m => ({
        id: m.id,
        team_name: m.team_name,
        user_id: m.user_id,
        total_points: memberScores[m.id]?.points || 0,
        gold_medals: memberScores[m.id]?.gold || 0,
        silver_medals: memberScores[m.id]?.silver || 0,
        bronze_medals: memberScores[m.id]?.bronze || 0,
        profiles: m.profiles as { name: string | null; email: string },
      }));

      // Sort by points, then gold, then silver, then bronze
      standingsArray.sort((a, b) => {
        if (b.total_points !== a.total_points) return b.total_points - a.total_points;
        if (b.gold_medals !== a.gold_medals) return b.gold_medals - a.gold_medals;
        if (b.silver_medals !== a.silver_medals) return b.silver_medals - a.silver_medals;
        return b.bronze_medals - a.bronze_medals;
      });

      setStandings(standingsArray);

      // Build athlete scores array
      const athleteScoresArray: AthleteScore[] = Object.entries(athletePointsMap)
        .map(([athleteId, data]) => ({
          athlete_id: athleteId,
          athlete_name: data.name || 'Unknown',
          total_points: data.points,
          match_count: data.count,
        }))
        .sort((a, b) => b.total_points - a.total_points);

      setAthleteScores(athleteScoresArray);
    } catch (error: any) {
      toast({
        title: "Error loading standings",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-gradient-gold rounded-lg flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Trophy className="w-6 h-6 text-primary-foreground" />
          </div>
          <p className="text-muted-foreground">Loading standings...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-lg sticky top-0 z-50">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <Link to={`/league/${id}`} className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" />
            League Lobby
          </Link>
          {isCommissioner && (
            <Link to={`/league/${id}/score-import`}>
              <Button variant="gold" size="sm">
                <FileText className="w-4 h-4 mr-2" />
                Import Scores
              </Button>
            </Link>
          )}
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <Trophy className="w-8 h-8 text-primary" />
            <h1 className="font-display text-4xl tracking-wider">STANDINGS</h1>
          </div>
          <p className="text-muted-foreground">{league?.name}</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Team Standings */}
          <div className="lg:col-span-2">
            <div className="card-elevated rounded-xl border border-border/50 overflow-hidden">
              <div className="p-6 border-b border-border/50">
                <h2 className="font-display text-xl tracking-wide">TEAM RANKINGS</h2>
              </div>
              {standings.length === 0 ? (
                <div className="p-8 text-center text-muted-foreground">
                  <TrendingUp className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>No scores recorded yet.</p>
                  {isCommissioner && (
                    <Link to={`/league/${id}/score-import`}>
                      <Button variant="outline" className="mt-4">Import Match Results</Button>
                    </Link>
                  )}
                </div>
              ) : (
                <div className="divide-y divide-border/50">
                  {standings.map((member, index) => (
                    <div 
                      key={member.id} 
                      className={`p-4 flex items-center gap-4 ${index === 0 ? 'bg-primary/5' : ''}`}
                    >
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center font-display text-xl ${
                        index === 0 ? 'bg-gradient-gold text-primary-foreground' : 
                        index === 1 ? 'bg-gray-400/20 text-gray-400' :
                        index === 2 ? 'bg-orange-400/20 text-orange-400' :
                        'bg-secondary text-muted-foreground'
                      }`}>
                        {index + 1}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{member.team_name}</span>
                          {index === 0 && <Crown className="w-4 h-4 text-primary" />}
                        </div>
                        <span className="text-sm text-muted-foreground">
                          {member.profiles?.name || member.profiles?.email}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 text-sm">
                        {member.gold_medals > 0 && (
                          <div className="flex items-center gap-1">
                            <Medal className="w-4 h-4 text-yellow-400" />
                            <span>{member.gold_medals}</span>
                          </div>
                        )}
                        {member.silver_medals > 0 && (
                          <div className="flex items-center gap-1">
                            <Medal className="w-4 h-4 text-gray-400" />
                            <span>{member.silver_medals}</span>
                          </div>
                        )}
                        {member.bronze_medals > 0 && (
                          <div className="flex items-center gap-1">
                            <Medal className="w-4 h-4 text-orange-400" />
                            <span>{member.bronze_medals}</span>
                          </div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="font-display text-2xl text-primary">{member.total_points}</div>
                        <div className="text-xs text-muted-foreground">points</div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Top Performing Athletes */}
          <div>
            <div className="card-elevated rounded-xl border border-border/50 overflow-hidden">
              <div className="p-6 border-b border-border/50">
                <h2 className="font-display text-xl tracking-wide">TOP ATHLETES</h2>
              </div>
              {athleteScores.length === 0 ? (
                <div className="p-6 text-center text-muted-foreground text-sm">
                  No athlete scores yet
                </div>
              ) : (
                <div className="divide-y divide-border/50">
                  {athleteScores.slice(0, 10).map((athlete, index) => (
                    <div key={athlete.athlete_id} className="p-4 flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <span className="text-sm text-muted-foreground w-5">{index + 1}.</span>
                        <div>
                          <div className="font-medium text-sm">{athlete.athlete_name}</div>
                          <div className="text-xs text-muted-foreground">{athlete.match_count} matches</div>
                        </div>
                      </div>
                      <div className="font-display text-lg text-primary">{athlete.total_points}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Standings;
