import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { supabase } from '@/integrations/supabase/client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToast } from '@/hooks/use-toast';
import { Trophy, ArrowLeft, Users, Crown, Mail, Copy, Play, Book, UserPlus, ArrowLeftRight, Pencil, X, Check, UserMinus, ChevronDown, ChevronRight } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { LeagueComments } from '@/components/LeagueComments';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

interface League {
  id: string;
  name: string;
  season_type: string;
  event_arc_description: string | null;
  status: string;
  commissioner_id: string;
}

interface Member {
  id: string;
  user_id: string;
  role: string;
  team_name: string;
  budget_remaining: number;
  profiles: {
    name: string | null;
    email: string;
  };
}

interface RosterSlot {
  league_member_id: string;
  athletes: {
    id: string;
    name: string;
  };
}

interface MemberRoster {
  [memberId: string]: { id: string; name: string }[];
}

const LeagueLobby = () => {
  const { id } = useParams<{ id: string }>();
  const { user } = useAuth();
  const [league, setLeague] = useState<League | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [inviteEmail, setInviteEmail] = useState('');
  const [loading, setLoading] = useState(true);
  const [inviting, setInviting] = useState(false);
  const [editingTeamId, setEditingTeamId] = useState<string | null>(null);
  const [editingTeamName, setEditingTeamName] = useState('');
  const [editingProfileName, setEditingProfileName] = useState(false);
  const [newProfileName, setNewProfileName] = useState('');
  const [memberToKick, setMemberToKick] = useState<Member | null>(null);
  const [memberRosters, setMemberRosters] = useState<MemberRoster>({});
  const [expandedMembers, setExpandedMembers] = useState<Set<string>>(new Set());
  const navigate = useNavigate();
  const { toast } = useToast();

  const MAX_ROSTER_SIZE = 6; // 5 active + 1 reserve

  const isCommissioner = league?.commissioner_id === user?.id;
  const currentUserMember = members.find(m => m.user_id === user?.id);

  useEffect(() => {
    if (id) {
      fetchLeagueData();
    }
  }, [id]);

  const fetchLeagueData = async () => {
    try {
      const { data: leagueData, error: leagueError } = await supabase
        .from('leagues')
        .select('*')
        .eq('id', id)
        .single();

      if (leagueError) throw leagueError;
      setLeague(leagueData);

      const { data: membersData, error: membersError } = await supabase
        .from('league_members')
        .select(`
          id,
          user_id,
          role,
          team_name,
          budget_remaining,
          profiles (
            name,
            email
          )
        `)
        .eq('league_id', id);

      if (membersError) throw membersError;
      setMembers(membersData as Member[]);

      // Fetch roster slots with athlete names for each member
      if (membersData.length > 0) {
        const { data: rosterData } = await supabase
          .from('roster_slots')
          .select('league_member_id, athletes(id, name)')
          .in('league_member_id', membersData.map(m => m.id));

        if (rosterData) {
          const rosters: MemberRoster = {};
          (rosterData as RosterSlot[]).forEach(slot => {
            if (!rosters[slot.league_member_id]) {
              rosters[slot.league_member_id] = [];
            }
            rosters[slot.league_member_id].push(slot.athletes);
          });
          setMemberRosters(rosters);
        }
      }
    } catch (error: any) {
      toast({
        title: "Error loading league",
        description: error.message,
        variant: "destructive",
      });
      navigate('/dashboard');
    } finally {
      setLoading(false);
    }
  };

  const handleInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim() || !user || !league) return;

    setInviting(true);
    try {
      const { data, error } = await supabase
        .from('invitations')
        .insert({
          league_id: league.id,
          email: inviteEmail.trim().toLowerCase(),
          invited_by_user_id: user.id,
        })
        .select('token')
        .single();

      if (error) throw error;

      // Copy personalized invite link to clipboard
      const baseUrl = import.meta.env.VITE_APP_URL || window.location.origin;
      const personalizedLink = `${baseUrl}/join/${league.id}?token=${data.token}`;
      navigator.clipboard.writeText(personalizedLink);

      toast({
        title: "Invitation created!",
        description: `Personalized invite link for ${inviteEmail} copied to clipboard.`,
      });
      setInviteEmail('');
    } catch (error: any) {
      toast({
        title: "Error sending invitation",
        description: error.message,
        variant: "destructive",
      });
    } finally {
      setInviting(false);
    }
  };

  const copyInviteLink = () => {
    // Use production URL if available, otherwise fall back to current origin
    const baseUrl = import.meta.env.VITE_APP_URL || window.location.origin;
    const link = `${baseUrl}/join/${league?.id}`;
    navigator.clipboard.writeText(link);
    toast({
      title: "Link copied!",
      description: "Share this link with your friends.",
    });
  };

  const startDraft = async () => {
    if (members.length < 4) {
      toast({
        title: "Not enough players",
        description: "You need at least 4 players to start the draft.",
        variant: "destructive",
      });
      return;
    }

    try {
      const { error } = await supabase
        .from('leagues')
        .update({ status: 'drafting' })
        .eq('id', league?.id);

      if (error) throw error;

      // Send notification to league members (don't block navigation)
      supabase.functions.invoke('send-notification', {
        body: {
          type: 'draft_started',
          league_id: league?.id,
          exclude_user_id: user?.id,
        },
      }).catch(console.error);

      navigate(`/draft/${league?.id}`);
    } catch (error: any) {
      toast({
        title: "Error starting draft",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleUpdateTeamName = async (memberId: string) => {
    if (!editingTeamName.trim()) return;
    
    try {
      const { error } = await supabase
        .from('league_members')
        .update({ team_name: editingTeamName.trim() })
        .eq('id', memberId);

      if (error) throw error;

      setMembers(members.map(m => 
        m.id === memberId ? { ...m, team_name: editingTeamName.trim() } : m
      ));
      setEditingTeamId(null);
      toast({ title: "Team name updated" });
    } catch (error: any) {
      toast({
        title: "Error updating team name",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleUpdateProfileName = async () => {
    if (!newProfileName.trim() || !user) return;
    
    try {
      const { error } = await supabase
        .from('profiles')
        .update({ name: newProfileName.trim() })
        .eq('id', user.id);

      if (error) throw error;

      setMembers(members.map(m => 
        m.user_id === user.id 
          ? { ...m, profiles: { ...m.profiles, name: newProfileName.trim() } } 
          : m
      ));
      setEditingProfileName(false);
      toast({ title: "Profile name updated" });
    } catch (error: any) {
      toast({
        title: "Error updating profile name",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleKickMember = async () => {
    if (!memberToKick) return;
    
    try {
      const { error } = await supabase
        .from('league_members')
        .delete()
        .eq('id', memberToKick.id);

      if (error) throw error;

      setMembers(members.filter(m => m.id !== memberToKick.id));
      setMemberToKick(null);
      toast({ title: "Member removed from league" });
    } catch (error: any) {
      toast({
        title: "Error removing member",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 bg-gradient-gold rounded-lg flex items-center justify-center mx-auto mb-4 animate-pulse">
            <Trophy className="w-6 h-6 text-primary-foreground" />
          </div>
          <p className="text-muted-foreground">Loading league...</p>
        </div>
      </div>
    );
  }

  if (!league) return null;

  const getStatusInfo = () => {
    switch (league.status) {
      case 'pre_draft':
        return { label: 'PRE-DRAFT', color: 'bg-blue-500/20 text-blue-400' };
      case 'drafting':
        return { label: 'DRAFTING', color: 'bg-primary/20 text-primary' };
      case 'active':
        return { label: 'ACTIVE', color: 'bg-green-500/20 text-green-400' };
      case 'completed':
        return { label: 'COMPLETED', color: 'bg-muted text-muted-foreground' };
      default:
        return { label: league.status, color: 'bg-muted text-muted-foreground' };
    }
  };

  const statusInfo = getStatusInfo();

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-lg sticky top-0 z-50">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Dashboard
          </Link>
          <div className="flex items-center gap-2">
            <Link to={`/league/${id}/standings`}>
              <Button variant="ghost" size="sm">
                <Trophy className="w-4 h-4 mr-2" />
                Standings
              </Button>
            </Link>
            {/* Free Agency hidden for now
            <Link to={`/league/${id}/free-agency`}>
              <Button variant="ghost" size="sm">
                <UserPlus className="w-4 h-4 mr-2" />
                Free Agency
              </Button>
            </Link>
            */}
            <Link to={`/league/${id}/trades`}>
              <Button variant="ghost" size="sm">
                <ArrowLeftRight className="w-4 h-4 mr-2" />
                Trades
              </Button>
            </Link>
            <Link to="/rulebook">
              <Button variant="ghost" size="sm">
                <Book className="w-4 h-4 mr-2" />
                Rulebook
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-6 py-8">
        {/* League Header */}
        <div className="mb-8">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-3 mb-2">
                <h1 className="font-display text-4xl tracking-wider">{league.name}</h1>
                <span className={`px-3 py-1 rounded text-xs font-medium ${statusInfo.color}`}>
                  {statusInfo.label}
                </span>
              </div>
              <p className="text-muted-foreground">
                {league.season_type === 'full' && 'Full Season'}
                {league.season_type === 'half' && 'Half Season'}
                {league.season_type === 'event_arc' && `Event Arc: ${league.event_arc_description || 'Custom'}`}
              </p>
            </div>
            {isCommissioner && league.status === 'pre_draft' && (
              <Button variant="gold" size="lg" onClick={startDraft}>
                <Play className="w-4 h-4 mr-2" />
                Start Draft
              </Button>
            )}
            {league.status === 'drafting' && (
              <Link to={`/draft/${league.id}`}>
                <Button variant="gold" size="lg">
                  <Play className="w-4 h-4 mr-2" />
                  Join Draft Room
                </Button>
              </Link>
            )}
          </div>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          {/* Members List */}
          <div className="lg:col-span-2">
            <div className="card-elevated rounded-xl border border-border/50 overflow-hidden">
              <div className="p-6 border-b border-border/50">
                <div className="flex items-center gap-2">
                  <Users className="w-5 h-5 text-primary" />
                  <h2 className="font-display text-xl tracking-wide">LEAGUE MEMBERS</h2>
                  <span className="text-muted-foreground text-sm">({members.length}/20)</span>
                </div>
              </div>
              <div>
              {members.map((member) => {
                  const isOwnMember = member.user_id === user?.id;
                  const canKick = isCommissioner && league.status === 'pre_draft' && !isOwnMember;
                  const roster = memberRosters[member.id] || [];
                  const drafted = roster.length;
                  const isExpanded = expandedMembers.has(member.id);
                  
                  return (
                    <div key={member.id} className="border-b border-border/50 last:border-b-0">
                      <div className="p-4 flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 bg-secondary rounded-full flex items-center justify-center">
                            <span className="text-sm font-medium">
                              {(member.profiles?.name || member.profiles?.email || '?')[0].toUpperCase()}
                            </span>
                          </div>
                          <div>
                            {editingTeamId === member.id ? (
                              <div className="flex items-center gap-2">
                                <Input
                                  value={editingTeamName}
                                  onChange={(e) => setEditingTeamName(e.target.value)}
                                  className="h-7 w-40 bg-secondary"
                                  autoFocus
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleUpdateTeamName(member.id);
                                    if (e.key === 'Escape') setEditingTeamId(null);
                                  }}
                                />
                                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => handleUpdateTeamName(member.id)}>
                                  <Check className="w-4 h-4 text-green-500" />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditingTeamId(null)}>
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2">
                                <span className="font-medium">{member.team_name}</span>
                                {member.role === 'commissioner' && (
                                  <Crown className="w-4 h-4 text-primary" />
                                )}
                                {isOwnMember && (
                                  <Button 
                                    size="icon" 
                                    variant="ghost" 
                                    className="h-6 w-6 opacity-50 hover:opacity-100"
                                    onClick={() => {
                                      setEditingTeamId(member.id);
                                      setEditingTeamName(member.team_name);
                                    }}
                                  >
                                    <Pencil className="w-3 h-3" />
                                  </Button>
                                )}
                              </div>
                            )}
                            <div className="flex items-center gap-1">
                              <span className="text-sm text-muted-foreground">
                                {member.profiles?.name || member.profiles?.email}
                              </span>
                              {isOwnMember && !editingProfileName && (
                                <Button 
                                  size="icon" 
                                  variant="ghost" 
                                  className="h-5 w-5 opacity-50 hover:opacity-100"
                                  onClick={() => {
                                    setEditingProfileName(true);
                                    setNewProfileName(member.profiles?.name || '');
                                  }}
                                >
                                  <Pencil className="w-2.5 h-2.5" />
                                </Button>
                              )}
                            </div>
                            {isOwnMember && editingProfileName && (
                              <div className="flex items-center gap-2 mt-1">
                                <Input
                                  value={newProfileName}
                                  onChange={(e) => setNewProfileName(e.target.value)}
                                  placeholder="Your name"
                                  className="h-7 w-40 bg-secondary"
                                  autoFocus
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleUpdateProfileName();
                                    if (e.key === 'Escape') setEditingProfileName(false);
                                  }}
                                />
                                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={handleUpdateProfileName}>
                                  <Check className="w-4 h-4 text-green-500" />
                                </Button>
                                <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => setEditingProfileName(false)}>
                                  <X className="w-4 h-4" />
                                </Button>
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-4">
                          <div className="text-right">
                            <div className="text-sm font-medium text-primary">
                              {member.budget_remaining} FC
                            </div>
                            {drafted > 0 ? (
                              <button
                                onClick={() => {
                                  const newExpanded = new Set(expandedMembers);
                                  if (isExpanded) {
                                    newExpanded.delete(member.id);
                                  } else {
                                    newExpanded.add(member.id);
                                  }
                                  setExpandedMembers(newExpanded);
                                }}
                                className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
                              >
                                {drafted}/{MAX_ROSTER_SIZE} athletes
                                {isExpanded ? <ChevronDown className="w-3 h-3" /> : <ChevronRight className="w-3 h-3" />}
                              </button>
                            ) : (
                              <div className="text-xs text-muted-foreground">
                                {drafted}/{MAX_ROSTER_SIZE} athletes
                              </div>
                            )}
                          </div>
                          {canKick && (
                            <Button 
                              size="icon" 
                              variant="ghost" 
                              className="h-8 w-8 text-destructive hover:text-destructive hover:bg-destructive/10"
                              onClick={() => setMemberToKick(member)}
                            >
                              <UserMinus className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </div>
                      {isExpanded && roster.length > 0 && (
                        <div className="px-4 pb-4 pl-16">
                          <div className="bg-secondary/30 rounded-lg p-3">
                            <div className="text-xs text-muted-foreground mb-2">Roster</div>
                            <div className="space-y-1">
                              {roster.map((athlete) => (
                                <div key={athlete.id} className="text-sm">
                                  {athlete.name}
                                </div>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
            </div>

            {/* Comments Section */}
            <LeagueComments leagueId={id!} currentMemberId={currentUserMember?.id} currentMemberTeamName={currentUserMember?.team_name} />
          </div>
          </div>

          {/* Invite Panel */}
          {isCommissioner && league.status === 'pre_draft' && (
            <div className="space-y-6">
              <div className="card-elevated rounded-xl p-6 border border-border/50">
                <div className="flex items-center gap-2 mb-4">
                  <Mail className="w-5 h-5 text-primary" />
                  <h2 className="font-display text-xl tracking-wide">INVITE PLAYERS</h2>
                </div>
                <form onSubmit={handleInvite} className="space-y-4">
                  <Input
                    type="email"
                    placeholder="friend@email.com"
                    value={inviteEmail}
                    onChange={(e) => setInviteEmail(e.target.value)}
                    className="bg-secondary border-border"
                  />
                  <Button
                    type="submit"
                    variant="gold"
                    className="w-full"
                    disabled={inviting}
                  >
                    {inviting ? 'Sending...' : 'Send Invitation'}
                  </Button>
                </form>
                <div className="mt-4 pt-4 border-t border-border/50">
                  <p className="text-sm text-muted-foreground mb-2">Or share invite link:</p>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={copyInviteLink}
                  >
                    <Copy className="w-4 h-4 mr-2" />
                    Copy Invite Link
                  </Button>
                </div>
              </div>

              <div className="card-elevated rounded-xl p-6 border border-border/50">
                <h3 className="font-display text-lg tracking-wide mb-3">DRAFT REQUIREMENTS</h3>
                <ul className="space-y-2 text-sm">
                  <li className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${members.length >= 4 ? 'bg-green-500' : 'bg-muted'}`} />
                    <span className={members.length >= 4 ? 'text-foreground' : 'text-muted-foreground'}>
                      Minimum 4 players ({members.length}/4)
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${members.length <= 20 ? 'bg-green-500' : 'bg-destructive'}`} />
                    <span className="text-foreground">Maximum 20 players</span>
                  </li>
                </ul>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Kick Member Confirmation Dialog */}
      <AlertDialog open={!!memberToKick} onOpenChange={() => setMemberToKick(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Member</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove <span className="font-medium text-foreground">{memberToKick?.team_name}</span> from the league? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={handleKickMember} className="bg-destructive hover:bg-destructive/90">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
};

export default LeagueLobby;
