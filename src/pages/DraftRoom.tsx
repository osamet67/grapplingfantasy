import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Trophy, ArrowLeft, Gavel, Users, DollarSign, Search, Clock, Plus, Hand } from 'lucide-react';
import { useDraftCountdown, formatCountdown } from '@/hooks/useDraftCountdown';

interface League {
  id: string;
  name: string;
  status: string;
  commissioner_id: string;
}

interface Athlete {
  id: string;
  name: string;
  team: string | null;
  belt: string | null;
  weight_class: string | null;
}

interface Member {
  id: string;
  user_id: string;
  team_name: string;
  budget_remaining: number;
}

interface RosterCount {
  [memberId: string]: number;
}

interface Nomination {
  id: string;
  athlete_id: string;
  current_bid: number;
  leading_member_id: string | null;
  nominated_by_member_id: string;
  status: string;
  expires_at: string | null;
  athletes: Athlete;
}

const DraftRoom = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [league, setLeague] = useState<League | null>(null);
  const [athletes, setAthletes] = useState<Athlete[]>([]);
  const [members, setMembers] = useState<Member[]>([]);
  const [currentNomination, setCurrentNomination] = useState<Nomination | null>(null);
  const [bidAmount, setBidAmount] = useState('');
  const [athleteSearch, setAthleteSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [rosterCounts, setRosterCounts] = useState<RosterCount>({});
  const [lastNominatorId, setLastNominatorId] = useState<string | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  
  // Hook must be called at top level, before any conditional returns
  const countdown = useDraftCountdown(currentNomination?.expires_at || null);
  
  const MAX_ROSTER_SIZE = 6; // 5 active + 1 reserve

  const currentMember = members.find(m => m.user_id === user?.id);
  const isCommissioner = league?.commissioner_id === user?.id;
  const filteredAthletes = athletes.filter((athlete) => {
    if (!athleteSearch.trim()) return true;
    const search = athleteSearch.toLowerCase();
    return (
      athlete.name.toLowerCase().includes(search) ||
      athlete.team?.toLowerCase().includes(search) ||
      athlete.belt?.toLowerCase().includes(search) ||
      athlete.weight_class?.toLowerCase().includes(search)
    );
  });

  useEffect(() => {
    if (id) {
      fetchDraftData();
      setupRealtimeSubscription();
    }
  }, [id]);

  // Auto-close bidding when timer expires
  useEffect(() => {
    if (countdown.isExpired && currentNomination && currentNomination.leading_member_id) {
      handleAutoCloseBid();
    }
  }, [countdown.isExpired, currentNomination?.id]);

  const fetchDraftData = async () => {
    try {
      const { data: leagueData, error: leagueError } = await supabase
        .from('leagues')
        .select('*')
        .eq('id', id)
        .single();

      if (leagueError) throw leagueError;
      setLeague(leagueData);

      const { data: athletesData, error: athletesError } = await supabase
        .from('athletes')
        .select('*')
        .eq('is_active', true)
        .order('name');

      if (athletesError) throw athletesError;
      setAthletes(athletesData);

      const { data: membersData, error: membersError } = await supabase
        .from('league_members')
        .select('id, user_id, team_name, budget_remaining')
        .eq('league_id', id);

      if (membersError) throw membersError;
      setMembers(membersData);

      // Fetch roster counts for each member
      const { data: rosterData } = await supabase
        .from('roster_slots')
        .select('league_member_id')
        .in('league_member_id', membersData.map(m => m.id));

      if (rosterData) {
        const counts: RosterCount = {};
        rosterData.forEach(slot => {
          counts[slot.league_member_id] = (counts[slot.league_member_id] || 0) + 1;
        });
        setRosterCounts(counts);
      }

      const { data: nominationData } = await supabase
        .from('draft_nominations')
        .select(`
          id,
          athlete_id,
          current_bid,
          leading_member_id,
          nominated_by_member_id,
          status,
          expires_at,
          athletes (id, name, team, belt, weight_class)
        `)
        .eq('league_id', id)
        .eq('status', 'active')
        .maybeSingle();

      setCurrentNomination(nominationData as Nomination | null);

      // Fetch last completed nomination to determine next turn
      const { data: lastNomination } = await supabase
        .from('draft_nominations')
        .select('nominated_by_member_id')
        .eq('league_id', id)
        .eq('status', 'won')
        .order('updated_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      setLastNominatorId(lastNomination?.nominated_by_member_id || null);
    } catch (error: any) {
      toast({
        title: "Error loading draft",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const setupRealtimeSubscription = () => {
    const channel = supabase
      .channel('draft-updates')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'draft_nominations',
        filter: `league_id=eq.${id}`,
      }, () => {
        fetchDraftData();
      })
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'league_members',
        filter: `league_id=eq.${id}`,
      }, () => {
        fetchDraftData();
      })
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const handleNominate = async (athlete: Athlete) => {
    if (!currentMember) {
      toast({ title: "Error", description: "You're not a member of this league", variant: "destructive" });
      return;
    }
    if (currentNomination) {
      toast({ title: "Error", description: "There's already an active nomination", variant: "destructive" });
      return;
    }
    if (!user) {
      toast({ title: "Error", description: "You must be logged in", variant: "destructive" });
      return;
    }

    try {
      const expiresAt = new Date(Date.now() + 6 * 60 * 60 * 1000).toISOString();
      const { data, error } = await supabase
        .from('draft_nominations')
        .insert({
          league_id: id,
          nominated_by_member_id: currentMember.id,
          athlete_id: athlete.id,
          current_bid: 1,
          leading_member_id: currentMember.id,
          expires_at: expiresAt,
        })
        .select(`
          id,
          athlete_id,
          current_bid,
          leading_member_id,
          status,
          expires_at,
          athletes (id, name, team, belt, weight_class)
        `)
        .single();

      if (error) throw error;
      
      // Immediately update UI with the new nomination
      if (data) {
        setCurrentNomination(data as Nomination);
      }
      
      toast({ title: "Athlete Nominated", description: `${athlete.name} is now up for bidding!` });
      setBidAmount('');
      setAthleteSearch(''); // Clear search

      // Send notification to ALL league members (including the nominator)
      supabase.functions.invoke('send-notification', {
        body: {
          type: 'draft_nomination',
          league_id: id,
          include_all: true,
          data: {
            athlete_name: athlete.name,
            nominator_name: currentMember.team_name,
            starting_bid: 1,
          },
        },
      }).catch(console.error);
    } catch (error: any) {
      console.error('Nomination error:', error);
      toast({
        title: "Error nominating athlete",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleBid = async () => {
    if (!currentMember || !currentNomination || !user) return;

    const bid = parseInt(bidAmount);
    if (isNaN(bid) || bid <= currentNomination.current_bid) {
      toast({
        title: "Invalid bid",
        description: "Bid must be higher than current bid.",
        variant: "destructive",
      });
      return;
    }

    if (bid > currentMember.budget_remaining) {
      toast({
        title: "Insufficient budget",
        description: "You don't have enough credits for this bid.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('draft_nominations')
        .update({
          current_bid: bid,
          leading_member_id: currentMember.id,
        })
        .eq('id', currentNomination.id);

      if (error) throw error;
      setBidAmount('');

      // Send notification to ALL league members (including the bidder)
      supabase.functions.invoke('send-notification', {
        body: {
          type: 'draft_bid',
          league_id: id,
          include_all: true,
          data: {
            athlete_name: currentNomination.athletes.name,
            bidder_name: currentMember.team_name,
            bid_amount: bid,
          },
        },
      }).catch(console.error);
    } catch (error: any) {
      toast({
        title: "Error placing bid",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleWinBid = async () => {
    if (!currentNomination) return;

    try {
      // Mark nomination as won
      const { error: nomError } = await supabase
        .from('draft_nominations')
        .update({ status: 'won' })
        .eq('id', currentNomination.id);

      if (nomError) throw nomError;

      // Add to roster
      const { error: rosterError } = await supabase
        .from('roster_slots')
        .insert({
          league_member_id: currentNomination.leading_member_id,
          athlete_id: currentNomination.athlete_id,
          acquired_via: 'draft',
          purchase_price: currentNomination.current_bid,
        });

      if (rosterError) throw rosterError;

      // Deduct budget
      const winner = members.find(m => m.id === currentNomination.leading_member_id);
      if (winner) {
        const { error: budgetError } = await supabase
          .from('league_members')
          .update({ budget_remaining: winner.budget_remaining - currentNomination.current_bid })
          .eq('id', winner.id);

        if (budgetError) throw budgetError;
      }

      setCurrentNomination(null);
      fetchDraftData();
    } catch (error: any) {
      toast({
        title: "Error finalizing bid",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleAutoCloseBid = async () => {
    if (!currentNomination || !currentNomination.leading_member_id) return;

    // Check if all teams are full
    const allTeamsFull = members.every(m => (rosterCounts[m.id] || 0) >= MAX_ROSTER_SIZE);
    
    if (allTeamsFull) {
      toast({ 
        title: "Draft Complete", 
        description: "All teams have full rosters." 
      });
      return;
    }

    try {
      // Mark nomination as won
      const { error: nomError } = await supabase
        .from('draft_nominations')
        .update({ status: 'won' })
        .eq('id', currentNomination.id)
        .eq('status', 'active'); // Only update if still active (prevents race condition)

      if (nomError) throw nomError;

      // Add to roster
      const { error: rosterError } = await supabase
        .from('roster_slots')
        .insert({
          league_member_id: currentNomination.leading_member_id,
          athlete_id: currentNomination.athlete_id,
          acquired_via: 'draft',
          purchase_price: currentNomination.current_bid,
        });

      if (rosterError) throw rosterError;

      // Deduct budget
      const winner = members.find(m => m.id === currentNomination.leading_member_id);
      if (winner) {
        await supabase
          .from('league_members')
          .update({ budget_remaining: winner.budget_remaining - currentNomination.current_bid })
          .eq('id', winner.id);
      }

      toast({ 
        title: "Bidding Closed", 
        description: `${currentNomination.athletes.name} awarded to ${winner?.team_name || 'winning team'}!` 
      });

      setCurrentNomination(null);
      fetchDraftData();
    } catch (error: any) {
      console.error('Auto-close error:', error);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-gradient-gold rounded-lg flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Gavel className="w-6 h-6 text-primary-foreground" />
          </div>
          <p className="text-muted-foreground">Loading draft room...</p>
        </div>
      </div>
    );
  }

  const leadingMember = members.find(m => m.id === currentNomination?.leading_member_id);

  // Calculate whose turn it is to nominate
  const getNextNominator = () => {
    // Filter to members who haven't filled their roster
    const eligibleMembers = members.filter(m => (rosterCounts[m.id] || 0) < MAX_ROSTER_SIZE);
    if (eligibleMembers.length === 0) return null;
    
    if (!lastNominatorId) {
      // First nomination goes to first member (commissioner typically)
      return eligibleMembers[0];
    }
    
    // Find the index of the last nominator
    const lastIndex = eligibleMembers.findIndex(m => m.id === lastNominatorId);
    if (lastIndex === -1) {
      return eligibleMembers[0];
    }
    
    // Next person in rotation
    const nextIndex = (lastIndex + 1) % eligibleMembers.length;
    return eligibleMembers[nextIndex];
  };

  const nextNominator = !currentNomination ? getNextNominator() : null;
  const isMyTurn = nextNominator?.user_id === user?.id;

  const handleExtendTime = async (hours: number) => {
    if (!currentNomination || !isCommissioner) return;

    try {
      const currentExpiry = new Date(currentNomination.expires_at || Date.now());
      const newExpiry = new Date(currentExpiry.getTime() + hours * 60 * 60 * 1000).toISOString();
      
      const { error } = await supabase
        .from('draft_nominations')
        .update({ expires_at: newExpiry })
        .eq('id', currentNomination.id);

      if (error) throw error;
      
      toast({ title: "Time Extended", description: `Added ${hours} hour${hours > 1 ? 's' : ''} to the bidding window.` });
      fetchDraftData();
    } catch (error: any) {
      toast({
        title: "Error extending time",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-lg sticky top-0 z-50">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <Link to={`/league/${id}`} className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" />
            League Lobby
          </Link>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm">
              <DollarSign className="w-4 h-4 text-primary" />
              <span className="font-medium">{currentMember?.budget_remaining || 0} FC</span>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <h1 className="font-display text-4xl tracking-wider mb-1">DRAFT ROOM</h1>
          <p className="text-muted-foreground">{league?.name}</p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Current Nomination */}
          <div className="lg:col-span-2 space-y-6">
            {currentNomination ? (
              <div className="card-elevated rounded-xl p-8 border border-primary/30 animate-pulse-gold">
                <div className="text-center mb-6">
                  <div className="text-sm text-primary font-medium mb-2">CURRENT NOMINATION</div>
                  <h2 className="font-display text-4xl tracking-wider mb-2">
                    {currentNomination.athletes.name}
                  </h2>
                  <p className="text-muted-foreground">
                    {currentNomination.athletes.team} • {currentNomination.athletes.belt} Belt • {currentNomination.athletes.weight_class}
                  </p>
                </div>

                <div className="bg-secondary/50 rounded-xl p-6 mb-6">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="text-center">
                      <div className="text-sm text-muted-foreground mb-1">Current Bid</div>
                      <div className="font-display text-4xl text-primary">
                        {currentNomination.current_bid} FC
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        Leading: <span className="text-foreground font-medium">{leadingMember?.team_name || 'Unknown'}</span>
                      </div>
                    </div>
                    <div className="text-center">
                      <div className="text-sm text-muted-foreground mb-1 flex items-center justify-center gap-1">
                        <Clock className="w-3 h-3" />
                        Time Remaining
                      </div>
                      <div className={`font-display text-4xl ${countdown.isExpired ? 'text-destructive' : countdown.totalSeconds < 3600 ? 'text-yellow-500' : 'text-foreground'}`}>
                        {formatCountdown(countdown)}
                      </div>
                      {isCommissioner && (
                        <div className="flex gap-2 mt-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleExtendTime(1)}
                            className="text-xs"
                          >
                            <Plus className="w-3 h-3 mr-1" />
                            +1 Hour
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleExtendTime(6)}
                            className="text-xs"
                          >
                            <Plus className="w-3 h-3 mr-1" />
                            +6 Hours
                          </Button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex gap-4">
                  <Input
                    type="number"
                    placeholder="Your bid"
                    value={bidAmount}
                    onChange={(e) => setBidAmount(e.target.value)}
                    className="bg-secondary border-border text-lg h-12"
                    min={currentNomination.current_bid + 1}
                    max={currentMember?.budget_remaining}
                  />
                  <Button
                    variant="gold"
                    size="lg"
                    onClick={handleBid}
                    disabled={!bidAmount || parseInt(bidAmount) <= currentNomination.current_bid}
                  >
                    Place Bid
                  </Button>
                  <Button
                    variant="outline"
                    size="lg"
                    onClick={handleWinBid}
                  >
                    Close Bidding
                  </Button>
                </div>
              </div>
            ) : (
              <div className={`card-elevated rounded-xl p-8 border text-center ${isMyTurn ? 'border-primary bg-primary/5 animate-pulse-gold' : 'border-border/50'}`}>
                {nextNominator ? (
                  <>
                    <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-4 ${isMyTurn ? 'bg-primary text-primary-foreground' : 'bg-secondary'}`}>
                      <Hand className="w-8 h-8" />
                    </div>
                    <div className="text-sm text-muted-foreground mb-2">NEXT TO NOMINATE</div>
                    <h2 className="font-display text-3xl tracking-wider mb-2">
                      {isMyTurn ? "YOUR TURN!" : nextNominator.team_name}
                    </h2>
                    {isMyTurn ? (
                      <p className="text-primary font-medium">Select an athlete below to nominate</p>
                    ) : (
                      <p className="text-muted-foreground">Waiting for {nextNominator.team_name} to nominate...</p>
                    )}
                  </>
                ) : (
                  <>
                    <Gavel className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
                    <h2 className="font-display text-2xl tracking-wider mb-2">DRAFT COMPLETE</h2>
                    <p className="text-muted-foreground">All teams have full rosters.</p>
                  </>
                )}
              </div>
            )}

            {/* Available Athletes */}
            <div className="card-elevated rounded-xl border border-border/50 overflow-hidden">
              <div className="p-6 border-b border-border/50 space-y-4">
                <h2 className="font-display text-xl tracking-wide">AVAILABLE ATHLETES</h2>
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                  <Input
                    placeholder="Search by name, team, belt, weight..."
                    value={athleteSearch}
                    onChange={(e) => setAthleteSearch(e.target.value)}
                    className="pl-10 bg-secondary/50 border-border"
                  />
                </div>
              </div>
              <div className="max-h-96 overflow-y-auto">
                {filteredAthletes.length === 0 ? (
                  <div className="p-8 text-center text-muted-foreground">
                    No athletes found matching "{athleteSearch}"
                  </div>
                ) : (
                  <div className="divide-y divide-border/50">
                    {filteredAthletes.map((athlete) => (
                      <div
                        key={athlete.id}
                        className="p-4 flex items-center justify-between hover:bg-secondary/30 transition-colors"
                      >
                        <div>
                          <div className="font-medium">{athlete.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {athlete.team} • {athlete.belt} • {athlete.weight_class}
                          </div>
                        </div>
                        {!currentNomination && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleNominate(athlete)}
                          >
                            Nominate
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Members & Budgets */}
          <div className="card-elevated rounded-xl border border-border/50 overflow-hidden h-fit">
            <div className="p-6 border-b border-border/50">
              <div className="flex items-center gap-2">
                <Users className="w-5 h-5 text-primary" />
                <h2 className="font-display text-xl tracking-wide">MANAGERS</h2>
              </div>
            </div>
            <div className="divide-y divide-border/50">
              {members.map((member) => {
                const drafted = rosterCounts[member.id] || 0;
                const isFull = drafted >= MAX_ROSTER_SIZE;
                const isNextNominator = !currentNomination && nextNominator?.id === member.id;
                
                return (
                  <div
                    key={member.id}
                    className={`p-4 flex items-center justify-between transition-all ${
                      member.user_id === user?.id ? 'bg-primary/10' : ''
                    } ${isFull ? 'opacity-50' : ''} ${
                      isNextNominator ? 'ring-2 ring-primary ring-inset bg-primary/5' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      {isNextNominator && (
                        <Hand className="w-4 h-4 text-primary animate-bounce" />
                      )}
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-medium">{member.team_name}</span>
                          <span className="text-sm text-muted-foreground">
                            ({drafted}/{MAX_ROSTER_SIZE})
                          </span>
                          {isFull && <span className="text-xs text-green-500">• Full</span>}
                        </div>
                        {member.user_id === user?.id && (
                          <div className="text-xs text-primary">You</div>
                        )}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-display text-lg text-primary">{member.budget_remaining}</div>
                      <div className="text-xs text-muted-foreground">FC</div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default DraftRoom;
