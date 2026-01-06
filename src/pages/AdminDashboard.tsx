import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { supabase } from "@/integrations/supabase/client";
import { Shield, LogOut, Users, Trophy } from "lucide-react";

interface LeagueWithCount {
  id: string;
  name: string;
  status: string;
  season_type: string;
  created_at: string;
  member_count: number;
}

export default function AdminDashboard() {
  const [leagues, setLeagues] = useState<LeagueWithCount[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    // SECURITY: Verify admin session server-side using JWT
    const verifySession = async () => {
      try {
        const { data, error } = await supabase.functions.invoke('verify-admin');

        if (error || !data?.valid) {
          console.log('Admin session invalid, redirecting to login');
          navigate('/admin/login');
          return;
        }

        // Session is valid, fetch leagues
        fetchLeagues();
      } catch (error) {
        console.error('Session verification error:', error);
        navigate('/admin/login');
      }
    };

    verifySession();
  }, [navigate]);

  const fetchLeagues = async () => {
    try {
      const { data: leaguesData, error: leaguesError } = await supabase
        .from('leagues')
        .select('id, name, status, season_type, created_at')
        .order('created_at', { ascending: false });

      if (leaguesError) throw leaguesError;

      // Use SECURITY DEFINER function to get member counts (bypasses RLS)
      const { data: countsData, error: countsError } = await supabase
        .rpc('get_league_member_counts');

      if (countsError) throw countsError;

      const memberCounts = (countsData || []).reduce((acc: Record<string, number>, row: { league_id: string; member_count: number }) => {
        acc[row.league_id] = row.member_count;
        return acc;
      }, {} as Record<string, number>);

      const leaguesWithCounts = (leaguesData || []).map(league => ({
        ...league,
        member_count: memberCounts[league.id] || 0
      }));

      setLeagues(leaguesWithCounts);
    } catch (error) {
      console.error('Error fetching leagues:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    // Clear the HTTP-only cookie by calling a logout endpoint would be ideal
    // For now, just navigate away - the cookie will expire on its own
    document.cookie = 'admin_session=; expires=Thu, 01 Jan 1970 00:00:00 UTC; path=/;';
    navigate('/admin/login');
  };

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "outline"> = {
      pre_draft: "secondary",
      drafting: "default",
      active: "default",
      completed: "outline"
    };
    return <Badge variant={variants[status] || "secondary"}>{status.replace('_', ' ')}</Badge>;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Shield className="w-6 h-6 text-primary" />
            <h1 className="text-xl font-bold">Admin Dashboard</h1>
          </div>
          <Button variant="outline" onClick={handleLogout}>
            <LogOut className="w-4 h-4 mr-2" />
            Logout
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="grid gap-6 md:grid-cols-2 mb-8">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Leagues</CardTitle>
              <Trophy className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{leagues.length}</div>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Participants</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">
                {leagues.reduce((sum, l) => sum + l.member_count, 0)}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>All Leagues</CardTitle>
            <CardDescription>Overview of all created leagues and their participants</CardDescription>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>League Name</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Season Type</TableHead>
                  <TableHead className="text-right">Participants</TableHead>
                  <TableHead>Created</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {leagues.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground">
                      No leagues created yet
                    </TableCell>
                  </TableRow>
                ) : (
                  leagues.map((league) => (
                    <TableRow key={league.id}>
                      <TableCell className="font-medium">{league.name}</TableCell>
                      <TableCell>{getStatusBadge(league.status)}</TableCell>
                      <TableCell className="capitalize">{league.season_type.replace('_', ' ')}</TableCell>
                      <TableCell className="text-right">{league.member_count}</TableCell>
                      <TableCell>{new Date(league.created_at).toLocaleDateString()}</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
