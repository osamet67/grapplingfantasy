import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { Trophy, Users, Zap, Shield, ChevronRight } from 'lucide-react';

const Index = () => {
  const { user } = useAuth();

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 border-b border-border/50 bg-background/80 backdrop-blur-lg">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <div className="w-10 h-10 bg-gradient-gold rounded-lg flex items-center justify-center">
              <Trophy className="w-6 h-6 text-primary-foreground" />
            </div>
            <span className="font-display text-2xl tracking-wider">FANTASY BJJ</span>
          </Link>
          <div className="flex items-center gap-4">
            <Link to="/rulebook">
              <Button variant="ghost" size="sm">Rulebook</Button>
            </Link>
            {user ? (
              <Link to="/dashboard">
                <Button variant="gold" size="sm">Dashboard</Button>
              </Link>
            ) : (
              <Link to="/auth">
                <Button variant="gold" size="sm">Get Started</Button>
              </Link>
            )}
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-32 pb-24 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/10 rounded-full blur-[120px] opacity-50" />
        
        <div className="container mx-auto px-6 relative z-10">
          <div className="max-w-4xl mx-auto text-center">
            <h1 className="font-display text-6xl md:text-8xl tracking-wider mb-6 animate-fade-in">
              <span className="text-gradient-gold">DOMINATE</span>
              <br />
              THE MATS
            </h1>
            <p className="text-xl md:text-2xl text-muted-foreground mb-10 max-w-2xl mx-auto animate-fade-in" style={{ animationDelay: '0.2s' }}>
              Build your dream team of professional grapplers. Compete against friends. 
              Rise to champion status.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center animate-fade-in" style={{ animationDelay: '0.4s' }}>
              <Link to={user ? "/dashboard" : "/auth"}>
                <Button variant="hero" size="xl">
                  {user ? "Go to Dashboard" : "Start Your League"}
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </Link>
              <Link to="/rulebook">
                <Button variant="outline" size="xl">
                  View Rulebook
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-24 border-t border-border/50">
        <div className="container mx-auto px-6">
          <h2 className="font-display text-4xl md:text-5xl text-center mb-16 tracking-wider">
            HOW IT <span className="text-gradient-gold">WORKS</span>
          </h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: Users,
                title: "Create a League",
                description: "Start your own league and invite friends. Choose full season, half season, or custom event arcs."
              },
              {
                icon: Zap,
                title: "Auction Draft",
                description: "100 fantasy credits to build your roster. Bid on the best grapplers in strategic real-time auctions."
              },
              {
                icon: Trophy,
                title: "Score Points",
                description: "Earn points from real competitions. Submissions, dominant wins, and tournament placements all count."
              },
              {
                icon: Shield,
                title: "Claim Victory",
                description: "Manage your roster through the season. Trade athletes and make moves to secure the championship."
              }
            ].map((feature, i) => (
              <div 
                key={feature.title}
                className="card-elevated p-6 rounded-xl border border-border/50 hover:border-primary/30 transition-all duration-300 animate-fade-in"
                style={{ animationDelay: `${0.1 * i}s` }}
              >
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                  <feature.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-display text-xl tracking-wide mb-2">{feature.title}</h3>
                <p className="text-muted-foreground text-sm">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-24 border-t border-border/50">
        <div className="container mx-auto px-6">
          <div className="card-elevated rounded-2xl p-12 text-center border border-border/50 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5" />
            <div className="relative z-10">
              <h2 className="font-display text-4xl md:text-5xl tracking-wider mb-4">
                READY TO <span className="text-gradient-gold">COMPETE</span>?
              </h2>
              <p className="text-muted-foreground text-lg mb-8 max-w-xl mx-auto">
                Join thousands of BJJ fans building their fantasy empires.
              </p>
              <Link to={user ? "/dashboard" : "/auth"}>
                <Button variant="hero" size="xl">
                  {user ? "View Your Leagues" : "Create Free Account"}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="py-8 border-t border-border/50">
        <div className="container mx-auto px-6">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-gradient-gold rounded flex items-center justify-center">
                <Trophy className="w-4 h-4 text-primary-foreground" />
              </div>
              <span className="font-display text-lg tracking-wider">FANTASY BJJ</span>
            </div>
            <div className="flex items-center gap-6 text-sm text-muted-foreground">
              <Link to="/rulebook" className="hover:text-foreground transition-colors">Rulebook</Link>
              <Link to="/admin/login" className="hover:text-foreground transition-colors">Admin</Link>
              <span>© 2024 Fantasy BJJ</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;
