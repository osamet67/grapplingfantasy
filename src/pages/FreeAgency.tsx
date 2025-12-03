import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Trophy, ArrowLeft, UserPlus, DollarSign, Clock, Search } from 'lucide-react';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';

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

interface Bid {
  id: string;
  athlete_id: string;
  member_id: string;
  bid_amount: number;
  status: string;
  expires_at: string;
  athletes: Athlete;
  league_members: { team_name: string };
}

const FreeAgency = () => {
  const { id: leagueId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [availableAthletes, setAvailableAthletes] = useState<Athlete[]>([]);
  const [activeBids, setActiveBids] = useState<Bid[]>([]);
  const [currentMember, setCurrentMember] = useState<Member | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [bidAmounts, setBidAmounts] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (leagueId && user) {
      fetchData();
    }
  }, [leagueId, user]);

  const fetchData = async () => {
    try {
      // Get current member
      const { data: memberData } = await supabase
        .from('league_members')
        .select('*')
        .eq('league_id', leagueId)
        .eq('user_id', user?.id)
        .single();

      setCurrentMember(memberData);

      // Get all drafted athlete IDs in this league
      const { data: rosterData } = await supabase
        .from('roster_slots')
        .select('athlete_id, league_members!inner(league_id)')
        .eq('league_members.league_id', leagueId);

      const draftedIds = rosterData?.map(r => r.athlete_id) || [];

      // Get available athletes (not drafted)
      const { data: athletesData } = await supabase
        .from('athletes')
        .select('*')
        .eq('is_active', true)
        .order('name');

      const available = athletesData?.filter(a => !draftedIds.includes(a.id)) || [];
      setAvailableAthletes(available);

      // Get active bids
      const { data: bidsData } = await supabase
        .from('free_agency_bids')
        .select(`
          *,
          athletes (id, name, team, belt, weight_class),
          league_members (team_name)
        `)
        .eq('league_id', leagueId)
        .eq('status', 'active');

      setActiveBids(bidsData as any || []);
    } catch (error: any) {
      toast({
        title: "Error loading data",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const placeBid = async (athleteId: string) => {
    if (!currentMember) return;

    const amount = bidAmounts[athleteId] || 1;
    if (amount > currentMember.budget_remaining) {
      toast({
        title: "Insufficient budget",
        description: "You don't have enough credits for this bid.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Check for existing active bid on this athlete
      const existingBid = activeBids.find(b => b.athlete_id === athleteId);

      if (existingBid) {
        if (amount <= existingBid.bid_amount) {
          toast({
            title: "Bid too low",
            description: `Your bid must be higher than ${existingBid.bid_amount} FC.`,
            variant: "destructive",
          });
          return;
        }

        // Mark old bid as outbid
        await supabase
          .from('free_agency_bids')
          .update({ status: 'outbid' })
          .eq('id', existingBid.id);
      }

      // Create new bid
      const { error } = await supabase
        .from('free_agency_bids')
        .insert({
          league_id: leagueId,
          athlete_id: athleteId,
          member_id: currentMember.id,
          bid_amount: amount,
        } as any);

      if (error) throw error;

      toast({
        title: "Bid placed!",
        description: `Your bid of ${amount} FC has been placed.`,
      });

      fetchData();
    } catch (error: any) {
      toast({
        title: "Error placing bid",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const claimAthlete = async (bid: Bid) => {
    if (!currentMember || bid.member_id !== currentMember.id) return;

    try {
      // Add to roster
      const { error: rosterError } = await supabase
        .from('roster_slots')
        .insert({
          league_member_id: currentMember.id,
          athlete_id: bid.athlete_id,
          slot_type: 'reserve',
          acquired_via: 'free_agency',
          purchase_price: bid.bid_amount,
        } as any);

      if (rosterError) throw rosterError;

      // Deduct budget
      const { error: budgetError } = await supabase
        .from('league_members')
        .update({ budget_remaining: currentMember.budget_remaining - bid.bid_amount })
        .eq('id', currentMember.id);

      if (budgetError) throw budgetError;

      // Mark bid as won
      await supabase
        .from('free_agency_bids')
        .update({ status: 'won' })
        .eq('id', bid.id);

      toast({
        title: "Athlete acquired!",
        description: `${bid.athletes.name} has been added to your roster.`,
      });

      fetchData();
    } catch (error: any) {
      toast({
        title: "Error claiming athlete",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const filteredAthletes = availableAthletes.filter(a =>
    a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.team?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.weight_class?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-gradient-gold rounded-lg flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Trophy className="w-6 h-6 text-primary-foreground" />
          </div>
          <p className="text-muted-foreground">Loading free agency...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-lg sticky top-0 z-50">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <Link to={`/league/${leagueId}`} className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to League
          </Link>
          <div className="flex items-center gap-2 text-sm">
            <DollarSign className="w-4 h-4 text-primary" />
            <span className="font-medium">{currentMember?.budget_remaining || 0} FC</span>
            <span className="text-muted-foreground">remaining</span>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <UserPlus className="w-8 h-8 text-primary" />
            <h1 className="font-display text-4xl tracking-wider">FREE AGENCY</h1>
          </div>
          <p className="text-muted-foreground">Bid on available athletes to fill your roster</p>
        </div>

        {/* Active Bids */}
        {activeBids.length > 0 && (
          <div className="card-elevated rounded-xl border border-border/50 mb-8 overflow-hidden">
            <div className="p-6 border-b border-border/50">
              <div className="flex items-center gap-2">
                <Clock className="w-5 h-5 text-primary" />
                <h2 className="font-display text-xl tracking-wide">ACTIVE BIDS</h2>
              </div>
            </div>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Athlete</TableHead>
                  <TableHead>Current Bid</TableHead>
                  <TableHead>Leading Bidder</TableHead>
                  <TableHead>Expires</TableHead>
                  <TableHead></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {activeBids.map((bid) => {
                  const isMyBid = bid.member_id === currentMember?.id;
                  const expiresAt = new Date(bid.expires_at);
                  const isExpired = expiresAt < new Date();

                  return (
                    <TableRow key={bid.id}>
                      <TableCell>
                        <div>
                          <div className="font-medium">{bid.athletes.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {bid.athletes.team} • {bid.athletes.weight_class}
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <span className="text-primary font-bold">{bid.bid_amount} FC</span>
                      </TableCell>
                      <TableCell>
                        <span className={isMyBid ? 'text-green-400' : ''}>
                          {bid.league_members.team_name}
                          {isMyBid && ' (You)'}
                        </span>
                      </TableCell>
                      <TableCell>
                        <span className={isExpired ? 'text-destructive' : 'text-muted-foreground'}>
                          {isExpired ? 'Expired' : expiresAt.toLocaleString()}
                        </span>
                      </TableCell>
                      <TableCell>
                        {isMyBid && isExpired && (
                          <Button size="sm" variant="gold" onClick={() => claimAthlete(bid)}>
                            Claim
                          </Button>
                        )}
                        {!isMyBid && (
                          <div className="flex items-center gap-2">
                            <Input
                              type="number"
                              min={bid.bid_amount + 1}
                              placeholder={`${bid.bid_amount + 1}+`}
                              className="w-20 h-8"
                              onChange={(e) => setBidAmounts({ ...bidAmounts, [bid.athlete_id]: parseInt(e.target.value) })}
                            />
                            <Button size="sm" onClick={() => placeBid(bid.athlete_id)}>
                              Outbid
                            </Button>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Available Athletes */}
        <div className="card-elevated rounded-xl border border-border/50 overflow-hidden">
          <div className="p-6 border-b border-border/50">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl tracking-wide">AVAILABLE ATHLETES</h2>
              <div className="relative w-64">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search athletes..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9"
                />
              </div>
            </div>
          </div>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Team</TableHead>
                <TableHead>Belt</TableHead>
                <TableHead>Weight</TableHead>
                <TableHead>Bid Amount</TableHead>
                <TableHead></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAthletes.map((athlete) => {
                const existingBid = activeBids.find(b => b.athlete_id === athlete.id);

                return (
                  <TableRow key={athlete.id}>
                    <TableCell className="font-medium">{athlete.name}</TableCell>
                    <TableCell>{athlete.team || '-'}</TableCell>
                    <TableCell>
                      <span className={`px-2 py-1 rounded text-xs ${
                        athlete.belt === 'Black' ? 'bg-foreground text-background' :
                        athlete.belt === 'Brown' ? 'bg-amber-900 text-white' :
                        athlete.belt === 'Purple' ? 'bg-purple-600 text-white' :
                        'bg-muted text-muted-foreground'
                      }`}>
                        {athlete.belt || 'Unknown'}
                      </span>
                    </TableCell>
                    <TableCell>{athlete.weight_class || '-'}</TableCell>
                    <TableCell>
                      {existingBid ? (
                        <span className="text-muted-foreground">Bidding active</span>
                      ) : (
                        <Input
                          type="number"
                          min={1}
                          max={currentMember?.budget_remaining || 0}
                          placeholder="1"
                          className="w-20 h-8"
                          onChange={(e) => setBidAmounts({ ...bidAmounts, [athlete.id]: parseInt(e.target.value) || 1 })}
                        />
                      )}
                    </TableCell>
                    <TableCell>
                      {!existingBid && (
                        <Button size="sm" onClick={() => placeBid(athlete.id)}>
                          Place Bid
                        </Button>
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      </main>
    </div>
  );
};

export default FreeAgency;