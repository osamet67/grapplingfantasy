import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { useToast } from '@/hooks/use-toast';
import { Trophy, ArrowLeft } from 'lucide-react';

type SeasonType = 'full' | 'half' | 'event_arc';

const CreateLeague = () => {
  const { user } = useAuth();
  const [name, setName] = useState('');
  const [seasonType, setSeasonType] = useState<SeasonType>('full');
  const [eventArcDescription, setEventArcDescription] = useState('');
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!name.trim()) {
      toast({
        title: "Name required",
        description: "Please enter a league name.",
        variant: "destructive",
      });
      return;
    }

    if (!user) {
      navigate('/auth');
      return;
    }

    setLoading(true);

    try {
      // Create the league
      const { data: league, error: leagueError } = await supabase
        .from('leagues')
        .insert({
          name: name.trim(),
          season_type: seasonType,
          event_arc_description: seasonType === 'event_arc' ? eventArcDescription : null,
          commissioner_id: user.id,
        })
        .select()
        .single();

      if (leagueError) throw leagueError;

      // Add commissioner as first member
      const { error: memberError } = await supabase
        .from('league_members')
        .insert({
          league_id: league.id,
          user_id: user.id,
          role: 'commissioner',
          team_name: `${user.email?.split('@')[0]}'s Team`,
        });

      if (memberError) throw memberError;

      toast({
        title: "League created!",
        description: "Now invite your friends to join.",
      });

      navigate(`/league/${league.id}`);
    } catch (error: any) {
      toast({
        title: "Error creating league",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-lg">
        <div className="container mx-auto px-6 h-16 flex items-center">
          <Link to="/dashboard" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to Dashboard
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12">
        <div className="max-w-xl mx-auto">
          <div className="text-center mb-8">
            <div className="w-16 h-16 bg-gradient-gold rounded-xl flex items-center justify-center mx-auto mb-4 shadow-gold">
              <Trophy className="w-8 h-8 text-primary-foreground" />
            </div>
            <h1 className="font-display text-4xl tracking-wider mb-2">CREATE LEAGUE</h1>
            <p className="text-muted-foreground">Set up your new fantasy BJJ league</p>
          </div>

          <form onSubmit={handleSubmit} className="card-elevated rounded-xl p-8 border border-border/50 space-y-6">
            <div className="space-y-2">
              <Label htmlFor="name">League Name</Label>
              <Input
                id="name"
                placeholder="e.g. ADCC Dream Team League"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="h-12 bg-secondary border-border"
                maxLength={50}
              />
            </div>

            <div className="space-y-3">
              <Label>Season Type</Label>
              <RadioGroup
                value={seasonType}
                onValueChange={(v) => setSeasonType(v as SeasonType)}
                className="space-y-3"
              >
                <div className="flex items-center space-x-3 p-4 rounded-lg bg-secondary/50 border border-border hover:border-primary/30 transition-colors cursor-pointer">
                  <RadioGroupItem value="full" id="full" />
                  <div className="flex-1">
                    <Label htmlFor="full" className="cursor-pointer font-medium">Full Season</Label>
                    <p className="text-sm text-muted-foreground">January to December (12 months)</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3 p-4 rounded-lg bg-secondary/50 border border-border hover:border-primary/30 transition-colors cursor-pointer">
                  <RadioGroupItem value="half" id="half" />
                  <div className="flex-1">
                    <Label htmlFor="half" className="cursor-pointer font-medium">Half Season</Label>
                    <p className="text-sm text-muted-foreground">6 month competition period</p>
                  </div>
                </div>
                <div className="flex items-center space-x-3 p-4 rounded-lg bg-secondary/50 border border-border hover:border-primary/30 transition-colors cursor-pointer">
                  <RadioGroupItem value="event_arc" id="event_arc" />
                  <div className="flex-1">
                    <Label htmlFor="event_arc" className="cursor-pointer font-medium">Event Arc</Label>
                    <p className="text-sm text-muted-foreground">Custom event series (e.g., ADCC cycle)</p>
                  </div>
                </div>
              </RadioGroup>
            </div>

            {seasonType === 'event_arc' && (
              <div className="space-y-2 animate-fade-in">
                <Label htmlFor="eventArc">Event Arc Description</Label>
                <Textarea
                  id="eventArc"
                  placeholder="Describe the events included in this arc..."
                  value={eventArcDescription}
                  onChange={(e) => setEventArcDescription(e.target.value)}
                  className="bg-secondary border-border min-h-[100px]"
                />
              </div>
            )}

            <Button
              type="submit"
              variant="gold"
              size="lg"
              className="w-full"
              disabled={loading}
            >
              {loading ? 'Creating...' : 'Create League'}
            </Button>
          </form>
        </div>
      </main>
    </div>
  );
};

export default CreateLeague;
