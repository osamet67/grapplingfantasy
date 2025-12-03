import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Trophy, Users, ArrowLeft } from 'lucide-react';

interface League {
  id: string;
  name: string;
  season_type: string;
  event_arc_description: string | null;
  status: string;
}

const JoinLeague = () => {
  const { id } = useParams<{ id: string }>();
  const { user, loading: authLoading } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  
  const [league, setLeague] = useState<League | null>(null);
  const [teamName, setTeamName] = useState('');
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [alreadyMember, setAlreadyMember] = useState(false);

  useEffect(() => {
    if (!authLoading && id) {
      fetchLeagueData();
    }
  }, [id, authLoading, user]);

  const fetchLeagueData = async () => {
    try {
      // First check if league exists (public query)
      const { data: leagueData, error: leagueError } = await supabase
        .from('leagues')
        .select('id, name, season_type, event_arc_description, status')
        .eq('id', id)
        .maybeSingle();

      if (leagueError || !leagueData) {
        toast({
          title: "League not found",
          description: "This invite link may be invalid or expired.",
          variant: "destructive",
        });
        setLoading(false);
        return;
      }

      setLeague(leagueData);

      // Check if user is already a member
      if (user) {
        const { data: memberData } = await supabase
          .from('league_members')
          .select('id')
          .eq('league_id', id)
          .eq('user_id', user.id)
          .maybeSingle();

        if (memberData) {
          setAlreadyMember(true);
        }
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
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

  if (authLoading || loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-gradient-gold rounded-lg flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Trophy className="w-6 h-6 text-primary-foreground" />
          </div>
          <p className="text-muted-foreground">Loading...</p>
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

  if (!user) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center max-w-md mx-auto px-6">
          <div className="w-16 h-16 bg-gradient-gold rounded-full flex items-center justify-center mx-auto mb-4">
            <Users className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="font-display text-2xl mb-2">Join {league.name}</h1>
          <p className="text-muted-foreground mb-6">
            Sign in or create an account to join this league.
          </p>
          <Link to={`/auth?redirect=/join/${id}`}>
            <Button variant="gold" size="lg">
              Sign In to Join
            </Button>
          </Link>
        </div>
      </div>
    );
  }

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
              {league.season_type === 'full' && 'Full Season'}
              {league.season_type === 'half' && 'Half Season'}
              {league.season_type === 'event_arc' && `Event Arc: ${league.event_arc_description || 'Custom'}`}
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
