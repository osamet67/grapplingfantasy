import { useState, useEffect } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { useToast } from '@/hooks/use-toast';
import { 
  ArrowLeft, FileText, CheckCircle2, AlertCircle, 
  Trophy, Zap, Medal, HelpCircle 
} from 'lucide-react';
import { parseMatchResults, calculateScore, MatchData, ScoreBreakdown, getResultLabel, getMethodLabel, getTierLabel } from '@/lib/scoring';

interface ParsedResult {
  match: MatchData;
  score: ScoreBreakdown;
  athleteId?: string;
  athleteFound: boolean;
}

interface League {
  id: string;
  name: string;
  commissioner_id: string;
}

const ScoreImport = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [league, setLeague] = useState<League | null>(null);
  const [rawText, setRawText] = useState('');
  const [parsedResults, setParsedResults] = useState<ParsedResult[]>([]);
  const [athletes, setAthletes] = useState<Record<string, string>>({});
  const [isParsing, setIsParsing] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showFormat, setShowFormat] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();

  useEffect(() => {
    if (id) fetchData();
  }, [id]);

  const fetchData = async () => {
    const { data: leagueData } = await supabase
      .from('leagues')
      .select('id, name, commissioner_id')
      .eq('id', id)
      .single();

    if (leagueData) setLeague(leagueData);

    // Fetch all athletes for name matching
    const { data: athletesData } = await supabase
      .from('athletes')
      .select('id, name');

    if (athletesData) {
      const map: Record<string, string> = {};
      athletesData.forEach(a => {
        map[a.name.toLowerCase()] = a.id;
      });
      setAthletes(map);
    }
  };

  const handleParse = () => {
    setIsParsing(true);
    
    try {
      const matches = parseMatchResults(rawText);
      const results: ParsedResult[] = matches.map(match => {
        const score = calculateScore(match);
        const athleteId = athletes[match.athleteName.toLowerCase()];
        return {
          match,
          score,
          athleteId,
          athleteFound: !!athleteId,
        };
      });
      setParsedResults(results);

      if (results.length === 0) {
        toast({
          title: "No results parsed",
          description: "Check the format of your input text.",
          variant: "destructive",
        });
      }
    } catch (error: any) {
      toast({
        title: "Parse error",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsParsing(false);
    }
  };

  const handleSubmit = async () => {
    if (!league || parsedResults.length === 0) return;

    const validResults = parsedResults.filter(r => r.athleteFound);
    if (validResults.length === 0) {
      toast({
        title: "No valid results",
        description: "None of the athletes were found in the database.",
        variant: "destructive",
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Create event
      const eventName = validResults[0].match.eventName;
      const eventTier = validResults[0].match.eventTier;
      
      const { data: eventData, error: eventError } = await supabase
        .from('events')
        .insert({
          name: eventName,
          tier: eventTier,
          multiplier: eventTier === 'major' ? 2.0 : eventTier === 'regional' ? 1.5 : 1.0,
        } as any)
        .select()
        .single();

      if (eventError) throw eventError;

      // Create matches and score entries
      for (const result of validResults) {
        // Create match
        const { data: matchData, error: matchError } = await supabase
          .from('matches')
          .insert({
            event_id: eventData.id,
            athlete_id: result.athleteId,
            result: result.match.result,
            method: result.match.method || 'none',
            opponent_tier: result.match.opponentTier,
            is_podium_gold: result.match.isPodiumGold || false,
            is_podium_silver: result.match.isPodiumSilver || false,
            is_podium_bronze: result.match.isPodiumBronze || false,
            raw_points: result.score.total,
          } as any)
          .select()
          .single();

        if (matchError) throw matchError;

        // Create score entry
        const { error: scoreError } = await supabase
          .from('score_entries')
          .insert({
            league_id: league.id,
            athlete_id: result.athleteId!,
            match_id: matchData.id,
            points_earned: result.score.total,
            breakdown: result.score as any,
          } as any);

        if (scoreError) throw scoreError;
      }

      // Save the import record
      await supabase
        .from('score_imports')
        .insert({
          league_id: league.id,
          imported_by_user_id: user?.id,
          raw_text: rawText,
          status: 'completed',
          parsed_results: validResults.map(r => ({ ...r.match, points: r.score.total })),
        } as any);

      toast({
        title: "Scores imported!",
        description: `${validResults.length} match results have been recorded.`,
      });

      // Send notification to league members (don't block navigation)
      supabase.functions.invoke('send-notification', {
        body: {
          type: 'results_posted',
          league_id: league.id,
          exclude_user_id: user?.id,
        },
      }).catch(console.error);

      navigate(`/league/${id}/standings`);
    } catch (error: any) {
      toast({
        title: "Error importing scores",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const foundCount = parsedResults.filter(r => r.athleteFound).length;
  const totalPoints = parsedResults.filter(r => r.athleteFound).reduce((sum, r) => sum + r.score.total, 0);

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-lg sticky top-0 z-50">
        <div className="container mx-auto px-6 h-16 flex items-center">
          <Link to={`/league/${id}/standings`} className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Standings
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8 max-w-4xl">
        <div className="mb-8">
          <div className="flex items-center gap-3 mb-2">
            <FileText className="w-8 h-8 text-primary" />
            <h1 className="font-display text-4xl tracking-wider">IMPORT SCORES</h1>
          </div>
          <p className="text-muted-foreground">{league?.name}</p>
        </div>

        <div className="space-y-6">
          {/* Format Help */}
          <div className="card-elevated rounded-xl border border-border/50 p-6">
            <button
              onClick={() => setShowFormat(!showFormat)}
              className="flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors w-full"
            >
              <HelpCircle className="w-4 h-4" />
              <span>View expected format</span>
            </button>
            {showFormat && (
              <pre className="mt-4 p-4 bg-secondary/50 rounded-lg text-xs overflow-x-auto">
{`ATHLETE: Gordon Ryan
EVENT: ADCC 2024 (MAJOR)
RESULT: WIN by SUBMISSION vs higher seed
PODIUM: GOLD
---
ATHLETE: Mica Galvao
EVENT: ADCC 2024 (MAJOR)
RESULT: WIN by POINTS vs same tier
PODIUM: SILVER
---
ATHLETE: Felipe Pena
EVENT: ADCC 2024 (MAJOR)
RESULT: LOSS
PODIUM: BRONZE`}
              </pre>
            )}
          </div>

          {/* Input Area */}
          <div className="card-elevated rounded-xl border border-border/50 p-6">
            <label className="block text-sm font-medium mb-2">Raw Match Results</label>
            <Textarea
              placeholder="Paste match results here..."
              value={rawText}
              onChange={(e) => setRawText(e.target.value)}
              className="min-h-[200px] bg-secondary border-border font-mono text-sm"
            />
            <div className="flex justify-end mt-4">
              <Button 
                variant="outline" 
                onClick={handleParse}
                disabled={!rawText.trim() || isParsing}
              >
                <Zap className="w-4 h-4 mr-2" />
                {isParsing ? 'Parsing...' : 'Parse Results'}
              </Button>
            </div>
          </div>

          {/* Parsed Results Preview */}
          {parsedResults.length > 0 && (
            <div className="card-elevated rounded-xl border border-border/50 overflow-hidden">
              <div className="p-6 border-b border-border/50 flex items-center justify-between">
                <div>
                  <h2 className="font-display text-xl tracking-wide">PARSED RESULTS</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    {foundCount} of {parsedResults.length} athletes found • {totalPoints} total points
                  </p>
                </div>
                <Button 
                  variant="gold" 
                  onClick={handleSubmit}
                  disabled={foundCount === 0 || isSubmitting}
                >
                  {isSubmitting ? 'Importing...' : 'Import Scores'}
                </Button>
              </div>
              <div className="divide-y divide-border/50 max-h-96 overflow-y-auto">
                {parsedResults.map((result, i) => (
                  <div key={i} className={`p-4 ${result.athleteFound ? '' : 'bg-destructive/5'}`}>
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-3">
                        {result.athleteFound ? (
                          <CheckCircle2 className="w-5 h-5 text-green-500 mt-0.5" />
                        ) : (
                          <AlertCircle className="w-5 h-5 text-destructive mt-0.5" />
                        )}
                        <div>
                          <div className="font-semibold">{result.match.athleteName}</div>
                          <div className="text-sm text-muted-foreground">
                            {result.match.eventName} • {getTierLabel(result.match.eventTier)}
                          </div>
                          <div className="flex items-center gap-3 mt-2 text-xs">
                            <span className={`px-2 py-0.5 rounded ${
                              result.match.result === 'win' ? 'bg-green-500/20 text-green-400' :
                              result.match.result === 'loss' ? 'bg-red-500/20 text-red-400' :
                              'bg-muted text-muted-foreground'
                            }`}>
                              {getResultLabel(result.match.result)}
                            </span>
                            {result.match.method && result.match.method !== 'none' && (
                              <span className="text-muted-foreground">{getMethodLabel(result.match.method)}</span>
                            )}
                            {result.match.opponentTier && (
                              <span className="text-muted-foreground">vs {result.match.opponentTier}</span>
                            )}
                            {result.match.isPodiumGold && <Medal className="w-4 h-4 text-yellow-400" />}
                            {result.match.isPodiumSilver && <Medal className="w-4 h-4 text-gray-400" />}
                            {result.match.isPodiumBronze && <Medal className="w-4 h-4 text-orange-400" />}
                          </div>
                          {!result.athleteFound && (
                            <div className="text-xs text-destructive mt-2">
                              Athlete not found in database
                            </div>
                          )}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-display text-2xl text-primary">{result.score.total}</div>
                        <div className="text-xs text-muted-foreground">points</div>
                      </div>
                    </div>
                    <div className="mt-3 pt-3 border-t border-border/30 grid grid-cols-5 gap-2 text-xs text-center">
                      <div>
                        <div className="text-muted-foreground">Base</div>
                        <div className="font-medium">{result.score.base}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Method</div>
                        <div className="font-medium">+{result.score.methodBonus}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Opponent</div>
                        <div className="font-medium">+{result.score.opponentBonus}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Multiplier</div>
                        <div className="font-medium">×{result.score.multiplier}</div>
                      </div>
                      <div>
                        <div className="text-muted-foreground">Podium</div>
                        <div className="font-medium">+{result.score.podiumBonus}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};

export default ScoreImport;
