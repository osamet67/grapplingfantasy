import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Trophy, Users, ArrowLeft, Zap, Target, Medal, Crown, Calendar } from 'lucide-react';

interface League {
  id: string;
  name: string;
  season_type: string;
  event_arc_description: string | null;
  status: string;
  commissioner_id: string;
}

const JoinLeague = () => {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [league, setLeague] = useState<League | null>(null);
  const [teamName, setTeamName] = useState('');
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [alreadyMember, setAlreadyMember] = useState(false);
  const [memberCount, setMemberCount] = useState(0);
  const [invitedEmail, setInvitedEmail] = useState<string | null>(null);
  const [hasValidInvitation, setHasValidInvitation] = useState(false);
  const [isCommissioner, setIsCommissioner] = useState(false);
  
  const token = searchParams.get('token');

  useEffect(() => {
    if (id) {
      fetchLeagueData();
    }
  }, [id, user]);

  const fetchLeagueData = async () => {
    try {
      // Fetch league (public query now)
      const { data: leagueData, error: leagueError } = await supabase
        .from('leagues')
        .select('id, name, season_type, event_arc_description, status, commissioner_id')
        .eq('id', id)
        .maybeSingle();

      if (leagueError || !leagueData) {
        setLoading(false);
        return;
      }

      setLeague(leagueData);

      // If there's a token, use secure function to get invitation
      if (token) {
        const { data: inviteData } = await supabase
          .rpc('get_invitation_by_token', { _token: token });
        
        if (inviteData && inviteData.length > 0 && inviteData[0].league_id === id && inviteData[0].status === 'pending') {
          setInvitedEmail(inviteData[0].email);
        }
      }

      // Check if user is already a member and has valid invitation (only if authenticated)
      if (user) {
        // Check if user is commissioner
        if (leagueData.commissioner_id === user.id) {
          setIsCommissioner(true);
          setHasValidInvitation(true);
        }

        // Allow open join for pre_draft leagues via invite link
        if (leagueData.status === 'pre_draft') {
          setHasValidInvitation(true);
        }

        const { data: memberData } = await supabase
          .from('league_members')
          .select('id')
          .eq('league_id', id)
          .eq('user_id', user.id)
          .maybeSingle();

        if (memberData) {
          setAlreadyMember(true);
        }

        // Check if user has a valid invitation (by email match)
        const { data: profileData } = await supabase
          .from('profiles')
          .select('email')
          .eq('id', user.id)
          .maybeSingle();

        if (profileData?.email) {
          const { data: invitationData } = await supabase
            .from('invitations')
            .select('id')
            .eq('league_id', id)
            .eq('email', profileData.email)
            .eq('status', 'pending')
            .gt('expires_at', new Date().toISOString())
            .maybeSingle();

          if (invitationData) {
            setHasValidInvitation(true);
          }
        }

        // Get member count using the public function
        const { data: countsData } = await supabase.rpc('get_league_member_counts');
        const leagueCount = countsData?.find((c: { league_id: string; member_count: number }) => c.league_id === id);
        setMemberCount(leagueCount?.member_count || 0);
      }
    } catch (error: any) {
      console.error('Error fetching league:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleJoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !league || !teamName.trim()) return;

    setJoining(true);
    try {
      const { error } = await supabase
        .from('league_members')
        .insert({
          league_id: league.id,
          user_id: user.id,
          team_name: teamName.trim(),
          role: 'player',
        });

      if (error) throw error;

      toast({
        title: "Welcome to the league!",
        description: `You've joined ${league.name}.`,
      });
      navigate(`/league/${league.id}`);
    } catch (error: any) {
      toast({
        title: "Error joining league",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setJoining(false);
    }
  };

  const getSeasonLabel = () => {
    if (!league) return '';
    switch (league.season_type) {
      case 'full': return 'Full Season';
      case 'half': return 'Half Season';
      case 'event_arc': return league.event_arc_description || 'Event Arc';
      default: return league.season_type;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-gradient-gold rounded-lg flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Trophy className="w-6 h-6 text-primary-foreground" />
          </div>
          <p className="text-muted-foreground">Loading invitation...</p>
        </div>
      </div>
    );
  }

  if (!league) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-6">
          <div className="w-16 h-16 bg-destructive/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Trophy className="w-8 h-8 text-destructive" />
          </div>
          <h1 className="font-display text-2xl mb-2">League Not Found</h1>
          <p className="text-muted-foreground mb-6">
            This invite link may be invalid or the league no longer exists.
          </p>
          <Link to="/">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Go Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Unauthenticated user - show hype landing page
  if (!user) {
    return (
      <div className="min-h-screen bg-background">
        {/* Hero Section */}
        <div className="relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-primary/10 via-transparent to-transparent" />
          <div className="absolute top-20 left-1/4 w-64 h-64 bg-primary/20 rounded-full blur-3xl" />
          <div className="absolute top-40 right-1/4 w-48 h-48 bg-primary/10 rounded-full blur-2xl" />
          
          <div className="relative container mx-auto px-6 py-16 text-center">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/20 rounded-full text-primary text-sm font-medium mb-6">
              <Trophy className="w-4 h-4" />
              You've Been Invited
            </div>
            
            <h1 className="font-display text-5xl md:text-6xl tracking-wider mb-4">
              JOIN THE <span className="text-primary">BATTLE</span>
            </h1>
            
            <p className="text-xl text-muted-foreground max-w-2xl mx-auto mb-8">
              You've been invited to compete in <span className="text-foreground font-semibold">{league.name}</span>. 
              Draft elite grapplers, track their performances, and dominate your league.
            </p>

            {/* League Card */}
            <div className="max-w-md mx-auto mb-12">
              <div className="card-elevated rounded-2xl p-8 border border-primary/30 bg-gradient-to-br from-card to-card/50">
                <div className="w-20 h-20 bg-gradient-gold rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-gold">
                  <Crown className="w-10 h-10 text-primary-foreground" />
                </div>
                <h2 className="font-display text-3xl tracking-wide mb-2">{league.name}</h2>
                <div className="inline-flex items-center gap-2 px-3 py-1 bg-secondary rounded-full text-sm text-muted-foreground mb-4">
                  <Calendar className="w-3 h-3" />
                  {getSeasonLabel()}
                </div>
                {league.status === 'pre_draft' && (
                  <p className="text-green-400 text-sm font-medium">
                    ✨ Draft hasn't started yet - perfect timing!
                  </p>
                )}
              </div>
            </div>

            <Link to={`/auth?mode=signup&redirect=${encodeURIComponent(`/join/${id}${token ? `?token=${token}` : ''}`)}${invitedEmail ? `&email=${encodeURIComponent(invitedEmail)}` : ''}`}>
              <Button variant="gold" size="lg" className="text-lg px-8 py-6">
                Sign Up to Join League
              </Button>
            </Link>
            <p className="text-sm text-muted-foreground mt-4">
              Already have an account? <Link to={`/auth?mode=signin&redirect=${encodeURIComponent(`/join/${id}${token ? `?token=${token}` : ''}`)}${invitedEmail ? `&email=${encodeURIComponent(invitedEmail)}` : ''}`} className="text-primary hover:underline">Sign in</Link>
            </p>
          </div>
        </div>

        {/* Features Section */}
        <div className="container mx-auto px-6 py-16">
          <h2 className="font-display text-2xl tracking-wide text-center mb-12">
            WHY <span className="text-primary">FANTASY BJJ</span>?
          </h2>
          
          <div className="grid md:grid-cols-3 gap-8 max-w-4xl mx-auto">
            <div className="text-center">
              <div className="w-14 h-14 bg-primary/20 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Target className="w-7 h-7 text-primary" />
              </div>
              <h3 className="font-display text-lg mb-2">DRAFT ELITE ATHLETES</h3>
              <p className="text-muted-foreground text-sm">
                Build your dream team from the world's best BJJ competitors in an exciting auction draft.
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-14 h-14 bg-primary/20 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Zap className="w-7 h-7 text-primary" />
              </div>
              <h3 className="font-display text-lg mb-2">REAL-TIME SCORING</h3>
              <p className="text-muted-foreground text-sm">
                Earn points for submissions, decisions, and podium finishes at major events.
              </p>
            </div>
            
            <div className="text-center">
              <div className="w-14 h-14 bg-primary/20 rounded-xl flex items-center justify-center mx-auto mb-4">
                <Medal className="w-7 h-7 text-primary" />
              </div>
              <h3 className="font-display text-lg mb-2">COMPETE FOR GLORY</h3>
              <p className="text-muted-foreground text-sm">
                Trade athletes, manage your roster, and climb the standings to claim victory.
              </p>
            </div>
          </div>
        </div>

        {/* CTA Footer */}
        <div className="container mx-auto px-6 py-16 text-center border-t border-border/50">
          <h2 className="font-display text-3xl tracking-wide mb-4">
            READY TO <span className="text-primary">COMPETE</span>?
          </h2>
          <p className="text-muted-foreground mb-8 max-w-xl mx-auto">
            Join {league.name} and prove you have what it takes to build a championship roster.
          </p>
          <Link to={`/auth?mode=signup&redirect=${encodeURIComponent(`/join/${id}${token ? `?token=${token}` : ''}`)}${invitedEmail ? `&email=${encodeURIComponent(invitedEmail)}` : ''}`}>
            <Button variant="gold" size="lg">
              Create Your Account
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Already a member
  if (alreadyMember) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-6">
          <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-green-500" />
          </div>
          <h1 className="font-display text-2xl mb-2">Already a Member</h1>
          <p className="text-muted-foreground mb-6">
            You're already a member of {league.name}.
          </p>
          <Link to={`/league/${league.id}`}>
            <Button variant="gold" size="lg">
              Go to League
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // League already started
  if (league.status !== 'pre_draft') {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-6">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
            <Trophy className="w-8 h-8 text-muted-foreground" />
          </div>
          <h1 className="font-display text-2xl mb-2">League Already Started</h1>
          <p className="text-muted-foreground mb-6">
            {league.name} has already started and is no longer accepting new members.
          </p>
          <Link to="/dashboard">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Go to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // No valid invitation
  if (!hasValidInvitation) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-6">
          <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-muted-foreground" />
          </div>
          <h1 className="font-display text-2xl mb-2">Invitation Required</h1>
          <p className="text-muted-foreground mb-6">
            You need an invitation to join {league.name}. Contact the league commissioner to request access.
          </p>
          <Link to="/dashboard">
            <Button variant="outline">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Go to Dashboard
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  // Authenticated user - show join form
  return (
    <div className="min-h-screen bg-background flex items-center justify-center">
      <div className="w-full max-w-md mx-auto px-6">
        <div className="card-elevated rounded-xl p-8 border border-border/50">
          <div className="text-center mb-6">
            <div className="w-16 h-16 bg-gradient-gold rounded-full flex items-center justify-center mx-auto mb-4">
              <Users className="w-8 h-8 text-primary-foreground" />
            </div>
            <h1 className="font-display text-2xl mb-2">Join {league.name}</h1>
            <p className="text-muted-foreground text-sm">
              {getSeasonLabel()}
              {memberCount > 0 && ` • ${memberCount} member${memberCount !== 1 ? 's' : ''}`}
            </p>
          </div>

          <form onSubmit={handleJoin} className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">Your Team Name</label>
              <Input
                type="text"
                placeholder="e.g., The Grapplers"
                value={teamName}
                onChange={(e) => setTeamName(e.target.value)}
                className="bg-secondary border-border"
                required
                minLength={2}
                maxLength={50}
              />
              <p className="text-xs text-muted-foreground mt-1">
                This is how other players will see you in the league.
              </p>
            </div>
            <Button
              type="submit"
              variant="gold"
              className="w-full"
              disabled={joining || !teamName.trim()}
            >
              {joining ? 'Joining...' : 'Join League'}
            </Button>
          </form>
        </div>
      </div>
    </div>
  );
};

export default JoinLeague;
