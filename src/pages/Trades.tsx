import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Trophy, ArrowLeft, ArrowLeftRight, Check, X, Plus, Trash2, ThumbsUp, ThumbsDown } from 'lucide-react';

interface Athlete {
  id: string;
  name: string;
}

interface RosterSlot {
  id: string;
  athlete_id: string;
  athletes: Athlete;
}

interface Member {
  id: string;
  user_id: string;
  team_name: string;
  budget_remaining: number;
  roster_slots?: RosterSlot[];
}

interface TradeAthlete {
  id: string;
  athlete_id: string;
  from_member_id: string;
  athletes: Athlete;
}

interface TradeVote {
  id: string;
  voter_member_id: string;
  vote: boolean;
}

interface TradeProposal {
  id: string;
  proposer_member_id: string;
  target_member_id: string;
  credits_from_proposer: number;
  credits_from_target: number;
  status: string;
  created_at: string;
  expires_at: string;
  proposer: { team_name: string };
  target: { team_name: string };
  trade_athletes: TradeAthlete[];
  trade_votes: TradeVote[];
}

const Trades = () => {
  const { id: leagueId } = useParams<{ id: string }>();
  const { user } = useAuth();
  const { toast } = useToast();
  const [members, setMembers] = useState<Member[]>([]);
  const [currentMember, setCurrentMember] = useState<Member | null>(null);
  const [trades, setTrades] = useState<TradeProposal[]>([]);
  const [loading, setLoading] = useState(true);

  // New trade form state
  const [showNewTrade, setShowNewTrade] = useState(false);
  const [targetMemberId, setTargetMemberId] = useState('');
  const [myAthletesToTrade, setMyAthletesToTrade] = useState<string[]>([]);
  const [theirAthletesToTrade, setTheirAthletesToTrade] = useState<string[]>([]);
  const [creditsOffered, setCreditsOffered] = useState(0);
  const [creditsRequested, setCreditsRequested] = useState(0);

  useEffect(() => {
    if (leagueId && user) {
      fetchData();
    }
  }, [leagueId, user]);

  const fetchData = async () => {
    try {
      // Get all members with their rosters
      const { data: membersData } = await supabase
        .from('league_members')
        .select(`
          *,
          roster_slots (
            id,
            athlete_id,
            athletes (id, name)
          )
        `)
        .eq('league_id', leagueId);

      setMembers(membersData as any || []);
      const current = membersData?.find(m => m.user_id === user?.id);
      setCurrentMember(current as any);

      // Get trade proposals
      const { data: tradesData } = await supabase
        .from('trade_proposals')
        .select(`
          *,
          proposer:league_members!trade_proposals_proposer_member_id_fkey(team_name),
          target:league_members!trade_proposals_target_member_id_fkey(team_name),
          trade_athletes (
            id,
            athlete_id,
            from_member_id,
            athletes (id, name)
          ),
          trade_votes (id, voter_member_id, vote)
        `)
        .eq('league_id', leagueId)
        .order('created_at', { ascending: false });

      setTrades(tradesData as any || []);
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

  const createTrade = async () => {
    if (!currentMember || !targetMemberId) return;
    if (myAthletesToTrade.length === 0 && theirAthletesToTrade.length === 0 && creditsOffered === 0 && creditsRequested === 0) {
      toast({
        title: "Invalid trade",
        description: "You must include at least one athlete or credits in the trade.",
        variant: "destructive",
      });
      return;
    }

    try {
      // Create trade proposal
      const { data: proposal, error: proposalError } = await supabase
        .from('trade_proposals')
        .insert({
          league_id: leagueId,
          proposer_member_id: currentMember.id,
          target_member_id: targetMemberId,
          credits_from_proposer: creditsOffered,
          credits_from_target: creditsRequested,
        } as any)
        .select()
        .single();

      if (proposalError) throw proposalError;

      // Add athletes to trade
      const athleteInserts = [
        ...myAthletesToTrade.map(id => ({
          trade_proposal_id: proposal.id,
          athlete_id: id,
          from_member_id: currentMember.id,
        })),
        ...theirAthletesToTrade.map(id => ({
          trade_proposal_id: proposal.id,
          athlete_id: id,
          from_member_id: targetMemberId,
        })),
      ];

      if (athleteInserts.length > 0) {
        const { error: athletesError } = await supabase
          .from('trade_athletes')
          .insert(athleteInserts as any);

        if (athletesError) throw athletesError;
      }

      toast({
        title: "Trade proposed!",
        description: "Waiting for league members to vote.",
      });

      setShowNewTrade(false);
      setTargetMemberId('');
      setMyAthletesToTrade([]);
      setTheirAthletesToTrade([]);
      setCreditsOffered(0);
      setCreditsRequested(0);
      fetchData();
    } catch (error: any) {
      toast({
        title: "Error creating trade",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const vote = async (tradeId: string, approve: boolean) => {
    if (!currentMember) return;

    try {
      const { error } = await supabase
        .from('trade_votes')
        .insert({
          trade_proposal_id: tradeId,
          voter_member_id: currentMember.id,
          vote: approve,
        } as any);

      if (error) throw error;

      toast({
        title: approve ? "Vote: Approve" : "Vote: Reject",
        description: "Your vote has been recorded.",
      });

      fetchData();
    } catch (error: any) {
      toast({
        title: "Error voting",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const executeTrade = async (trade: TradeProposal) => {
    // Check if majority approved
    const approvals = trade.trade_votes.filter(v => v.vote).length;
    const rejections = trade.trade_votes.filter(v => !v.vote).length;
    const totalMembers = members.length;
    const majority = Math.floor(totalMembers / 2) + 1;

    if (approvals < majority) {
      toast({
        title: "Not enough votes",
        description: `Need ${majority} approvals, currently have ${approvals}.`,
        variant: "destructive",
      });
      return;
    }

    try {
      // Update roster slots for each athlete
      for (const ta of trade.trade_athletes) {
        const newOwner = ta.from_member_id === trade.proposer_member_id
          ? trade.target_member_id
          : trade.proposer_member_id;

        await supabase
          .from('roster_slots')
          .update({ league_member_id: newOwner, acquired_via: 'trade' })
          .eq('athlete_id', ta.athlete_id)
          .eq('league_member_id', ta.from_member_id);
      }

      // Update budgets
      const proposer = members.find(m => m.id === trade.proposer_member_id);
      const target = members.find(m => m.id === trade.target_member_id);

      if (proposer && target) {
        await supabase
          .from('league_members')
          .update({ budget_remaining: proposer.budget_remaining - trade.credits_from_proposer + trade.credits_from_target })
          .eq('id', proposer.id);

        await supabase
          .from('league_members')
          .update({ budget_remaining: target.budget_remaining - trade.credits_from_target + trade.credits_from_proposer })
          .eq('id', target.id);
      }

      // Mark trade as approved
      await supabase
        .from('trade_proposals')
        .update({ status: 'approved' })
        .eq('id', trade.id);

      toast({
        title: "Trade executed!",
        description: "The trade has been completed.",
      });

      fetchData();
    } catch (error: any) {
      toast({
        title: "Error executing trade",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const cancelTrade = async (tradeId: string) => {
    try {
      await supabase
        .from('trade_proposals')
        .update({ status: 'cancelled' })
        .eq('id', tradeId);

      toast({ title: "Trade cancelled" });
      fetchData();
    } catch (error: any) {
      toast({
        title: "Error cancelling trade",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const targetMember = members.find(m => m.id === targetMemberId);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="w-12 h-12 bg-gradient-gold rounded-lg flex items-center justify-center animate-pulse">
          <Trophy className="w-6 h-6 text-primary-foreground" />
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
          <Button variant="gold" onClick={() => setShowNewTrade(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Propose Trade
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <ArrowLeftRight className="w-8 h-8 text-primary" />
            <h1 className="font-display text-4xl tracking-wider">TRADES</h1>
          </div>
          <p className="text-muted-foreground">Propose and vote on trades with other teams</p>
        </div>

        {/* New Trade Form */}
        {showNewTrade && (
          <div className="card-elevated rounded-xl border border-primary/50 p-6 mb-8">
            <h2 className="font-display text-xl tracking-wide mb-4">PROPOSE NEW TRADE</h2>

            <div className="grid md:grid-cols-2 gap-6">
              {/* My Side */}
              <div className="space-y-4">
                <h3 className="font-medium text-primary">YOU GIVE</h3>
                <div className="space-y-2">
                  <label className="text-sm text-muted-foreground">Athletes</label>
                  {currentMember?.roster_slots?.map((slot) => (
                    <label key={slot.id} className="flex items-center gap-2 p-2 rounded hover:bg-secondary cursor-pointer">
                      <input
                        type="checkbox"
                        checked={myAthletesToTrade.includes(slot.athlete_id)}
                        onChange={(e) => {
                          if (e.target.checked) {
                            setMyAthletesToTrade([...myAthletesToTrade, slot.athlete_id]);
                          } else {
                            setMyAthletesToTrade(myAthletesToTrade.filter(id => id !== slot.athlete_id));
                          }
                        }}
                        className="rounded"
                      />
                      <span>{slot.athletes.name}</span>
                    </label>
                  ))}
                </div>
                <div>
                  <label className="text-sm text-muted-foreground">Credits Offered</label>
                  <Input
                    type="number"
                    min={0}
                    max={currentMember?.budget_remaining || 0}
                    value={creditsOffered}
                    onChange={(e) => setCreditsOffered(parseInt(e.target.value) || 0)}
                  />
                </div>
              </div>

              {/* Their Side */}
              <div className="space-y-4">
                <h3 className="font-medium text-primary">YOU RECEIVE</h3>
                <div className="space-y-2">
                  <label className="text-sm text-muted-foreground">Trade Partner</label>
                  <Select value={targetMemberId} onValueChange={setTargetMemberId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select team" />
                    </SelectTrigger>
                    <SelectContent>
                      {members.filter(m => m.id !== currentMember?.id).map(m => (
                        <SelectItem key={m.id} value={m.id}>{m.team_name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {targetMember && (
                  <div className="space-y-2">
                    <label className="text-sm text-muted-foreground">Their Athletes</label>
                    {targetMember.roster_slots?.map((slot) => (
                      <label key={slot.id} className="flex items-center gap-2 p-2 rounded hover:bg-secondary cursor-pointer">
                        <input
                          type="checkbox"
                          checked={theirAthletesToTrade.includes(slot.athlete_id)}
                          onChange={(e) => {
                            if (e.target.checked) {
                              setTheirAthletesToTrade([...theirAthletesToTrade, slot.athlete_id]);
                            } else {
                              setTheirAthletesToTrade(theirAthletesToTrade.filter(id => id !== slot.athlete_id));
                            }
                          }}
                          className="rounded"
                        />
                        <span>{slot.athletes.name}</span>
                      </label>
                    ))}
                  </div>
                )}
                <div>
                  <label className="text-sm text-muted-foreground">Credits Requested</label>
                  <Input
                    type="number"
                    min={0}
                    max={targetMember?.budget_remaining || 0}
                    value={creditsRequested}
                    onChange={(e) => setCreditsRequested(parseInt(e.target.value) || 0)}
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 mt-6">
              <Button variant="outline" onClick={() => setShowNewTrade(false)}>Cancel</Button>
              <Button variant="gold" onClick={createTrade}>Submit Proposal</Button>
            </div>
          </div>
        )}

        {/* Trade List */}
        <div className="space-y-4">
          {trades.length === 0 ? (
            <div className="card-elevated rounded-xl border border-border/50 p-8 text-center">
              <ArrowLeftRight className="w-12 h-12 text-muted-foreground mx-auto mb-4" />
              <p className="text-muted-foreground">No trade proposals yet</p>
            </div>
          ) : (
            trades.map((trade) => {
              const isProposer = trade.proposer_member_id === currentMember?.id;
              const isTarget = trade.target_member_id === currentMember?.id;
              const hasVoted = trade.trade_votes.some(v => v.voter_member_id === currentMember?.id);
              const approvals = trade.trade_votes.filter(v => v.vote).length;
              const rejections = trade.trade_votes.filter(v => !v.vote).length;
              const majority = Math.floor(members.length / 2) + 1;

              const proposerAthletes = trade.trade_athletes.filter(ta => ta.from_member_id === trade.proposer_member_id);
              const targetAthletes = trade.trade_athletes.filter(ta => ta.from_member_id === trade.target_member_id);

              return (
                <div key={trade.id} className={`card-elevated rounded-xl border p-6 ${
                  trade.status === 'pending' ? 'border-primary/50' :
                  trade.status === 'approved' ? 'border-green-500/50' :
                  'border-border/50'
                }`}>
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-1 rounded text-xs font-medium ${
                        trade.status === 'pending' ? 'bg-primary/20 text-primary' :
                        trade.status === 'approved' ? 'bg-green-500/20 text-green-400' :
                        trade.status === 'rejected' ? 'bg-destructive/20 text-destructive' :
                        'bg-muted text-muted-foreground'
                      }`}>
                        {trade.status.toUpperCase()}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {new Date(trade.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <div className="text-sm">
                      <span className="text-green-400">{approvals} approve</span>
                      <span className="text-muted-foreground mx-2">•</span>
                      <span className="text-destructive">{rejections} reject</span>
                      <span className="text-muted-foreground mx-2">•</span>
                      <span className="text-muted-foreground">need {majority}</span>
                    </div>
                  </div>

                  <div className="grid md:grid-cols-3 gap-4">
                    {/* Proposer gives */}
                    <div className="bg-secondary/50 rounded-lg p-4">
                      <div className="text-sm text-muted-foreground mb-2">{trade.proposer.team_name} gives:</div>
                      {proposerAthletes.map(ta => (
                        <div key={ta.id} className="font-medium">{ta.athletes.name}</div>
                      ))}
                      {trade.credits_from_proposer > 0 && (
                        <div className="text-primary font-medium">{trade.credits_from_proposer} FC</div>
                      )}
                    </div>

                    {/* Arrow */}
                    <div className="flex items-center justify-center">
                      <ArrowLeftRight className="w-8 h-8 text-primary" />
                    </div>

                    {/* Target gives */}
                    <div className="bg-secondary/50 rounded-lg p-4">
                      <div className="text-sm text-muted-foreground mb-2">{trade.target.team_name} gives:</div>
                      {targetAthletes.map(ta => (
                        <div key={ta.id} className="font-medium">{ta.athletes.name}</div>
                      ))}
                      {trade.credits_from_target > 0 && (
                        <div className="text-primary font-medium">{trade.credits_from_target} FC</div>
                      )}
                    </div>
                  </div>

                  {trade.status === 'pending' && (
                    <div className="flex items-center justify-end gap-2 mt-4 pt-4 border-t border-border/50">
                      {isProposer && (
                        <Button variant="outline" size="sm" onClick={() => cancelTrade(trade.id)}>
                          <Trash2 className="w-4 h-4 mr-2" />
                          Cancel
                        </Button>
                      )}
                      {!isProposer && !isTarget && !hasVoted && (
                        <>
                          <Button variant="outline" size="sm" onClick={() => vote(trade.id, false)}>
                            <ThumbsDown className="w-4 h-4 mr-2" />
                            Reject
                          </Button>
                          <Button variant="default" size="sm" onClick={() => vote(trade.id, true)}>
                            <ThumbsUp className="w-4 h-4 mr-2" />
                            Approve
                          </Button>
                        </>
                      )}
                      {hasVoted && <span className="text-sm text-muted-foreground">You voted</span>}
                      {(isProposer || isTarget) && approvals >= majority && (
                        <Button variant="gold" size="sm" onClick={() => executeTrade(trade)}>
                          <Check className="w-4 h-4 mr-2" />
                          Execute Trade
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      </main>
    </div>
  );
};

export default Trades;