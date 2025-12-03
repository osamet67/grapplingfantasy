import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Trophy, ArrowLeft, Award, Users, Zap, Target, Scale } from 'lucide-react';

const Rulebook = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border/50 bg-card/50 backdrop-blur-lg sticky top-0 z-50">
        <div className="container mx-auto px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2 text-muted-foreground hover:text-foreground transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
          <Link to="/dashboard">
            <Button variant="gold" size="sm">My Leagues</Button>
          </Link>
        </div>
      </header>

      <main className="container mx-auto px-6 py-12 max-w-4xl">
        {/* Title */}
        <div className="text-center mb-12">
          <div className="w-16 h-16 bg-gradient-gold rounded-xl flex items-center justify-center mx-auto mb-4 shadow-gold">
            <Trophy className="w-8 h-8 text-primary-foreground" />
          </div>
          <h1 className="font-display text-5xl tracking-wider mb-2">
            FANTASY BJJ <span className="text-gradient-gold">RULEBOOK</span>
          </h1>
          <p className="text-xl text-muted-foreground">Official League Rules v2.0</p>
        </div>

        {/* Content */}
        <div className="space-y-8">
          {/* Overview */}
          <section className="card-elevated rounded-xl p-8 border border-border/50">
            <div className="flex items-center gap-3 mb-4">
              <Target className="w-6 h-6 text-primary" />
              <h2 className="font-display text-2xl tracking-wide">1. OVERVIEW</h2>
            </div>
            <p className="text-muted-foreground mb-4">
              Players draft professional grapplers. Real-world results equal points.
            </p>
            <div className="bg-secondary/50 rounded-lg p-4">
              <h3 className="font-semibold mb-2">Approved Circuits:</h3>
              <ul className="grid grid-cols-2 md:grid-cols-3 gap-2 text-sm text-muted-foreground">
                <li>• IBJJF</li>
                <li>• AJP</li>
                <li>• ADCC</li>
                <li>• WNO</li>
                <li>• Polaris</li>
                <li>• ONE Championship</li>
                <li>• Fury Pro</li>
                <li>• Commissioner approved events</li>
              </ul>
            </div>
          </section>

          {/* League Setup */}
          <section className="card-elevated rounded-xl p-8 border border-border/50">
            <div className="flex items-center gap-3 mb-4">
              <Users className="w-6 h-6 text-primary" />
              <h2 className="font-display text-2xl tracking-wide">2. LEAGUE SETUP</h2>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold mb-2">Recommended Size</h3>
                <p className="text-muted-foreground">6-10 players per league</p>
              </div>
              <div>
                <h3 className="font-semibold mb-2">Season Options</h3>
                <ul className="text-muted-foreground space-y-1">
                  <li>• Full Season (Jan-Dec)</li>
                  <li>• Half Season (6 months)</li>
                  <li>• Event Arc (custom)</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Team Structure */}
          <section className="card-elevated rounded-xl p-8 border border-border/50">
            <div className="flex items-center gap-3 mb-4">
              <Users className="w-6 h-6 text-primary" />
              <h2 className="font-display text-2xl tracking-wide">3. TEAM STRUCTURE</h2>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-secondary/50 rounded-lg p-4 text-center">
                <div className="font-display text-4xl text-primary mb-1">5</div>
                <div className="text-sm text-muted-foreground">Active Athletes</div>
              </div>
              <div className="bg-secondary/50 rounded-lg p-4 text-center">
                <div className="font-display text-4xl text-primary mb-1">1</div>
                <div className="text-sm text-muted-foreground">Reserve Athlete</div>
              </div>
            </div>
            <p className="text-muted-foreground mt-4">
              Any belt, weight class, or rule set is allowed.
            </p>
          </section>

          {/* Auction Draft */}
          <section className="card-elevated rounded-xl p-8 border border-border/50">
            <div className="flex items-center gap-3 mb-4">
              <Zap className="w-6 h-6 text-primary" />
              <h2 className="font-display text-2xl tracking-wide">4. AUCTION DRAFT</h2>
            </div>
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <div className="w-24 h-24 bg-gradient-gold rounded-xl flex items-center justify-center shadow-gold">
                  <span className="font-display text-3xl text-primary-foreground">100</span>
                </div>
                <div>
                  <h3 className="font-semibold">Fantasy Credits</h3>
                  <p className="text-muted-foreground">Starting budget for each manager</p>
                </div>
              </div>
              <ul className="space-y-2 text-muted-foreground">
                <li>• 1 FC minimum nomination</li>
                <li>• Round-robin nomination order</li>
                <li>• Highest bid wins the athlete</li>
                <li>• Undrafted athletes go to Free Agency</li>
              </ul>
            </div>
          </section>

          {/* Scoring System */}
          <section className="card-elevated rounded-xl p-8 border border-border/50">
            <div className="flex items-center gap-3 mb-4">
              <Award className="w-6 h-6 text-primary" />
              <h2 className="font-display text-2xl tracking-wide">5. SCORING SYSTEM</h2>
            </div>

            <div className="space-y-6">
              {/* Base Points */}
              <div>
                <h3 className="font-semibold mb-3">5.1 Base Points</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: 'Win', points: '+10' },
                    { label: 'Loss', points: '0' },
                    { label: 'DQ/Walkover Win', points: '+5' },
                    { label: 'Bye/No-Show', points: '0' },
                  ].map((item) => (
                    <div key={item.label} className="bg-secondary/50 rounded-lg p-3 text-center">
                      <div className="font-display text-xl text-primary">{item.points}</div>
                      <div className="text-xs text-muted-foreground">{item.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Method Bonus */}
              <div>
                <h3 className="font-semibold mb-3">5.2 Method Bonus</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                  {[
                    { label: 'Submission', points: '+8' },
                    { label: 'Win ≥10 pts', points: '+5' },
                    { label: 'Win 2-9 pts', points: '+2' },
                    { label: 'Advantages Only', points: '+1' },
                  ].map((item) => (
                    <div key={item.label} className="bg-secondary/50 rounded-lg p-3 text-center">
                      <div className="font-display text-xl text-primary">{item.points}</div>
                      <div className="text-xs text-muted-foreground">{item.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Strength of Opponent */}
              <div>
                <h3 className="font-semibold mb-3">5.3 Strength-of-Opponent Bonus</h3>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {[
                    { label: 'Beat Higher Seed', points: '+6' },
                    { label: 'Beat Same Tier', points: '+2' },
                    { label: 'Beat Lower Seed', points: '0' },
                  ].map((item) => (
                    <div key={item.label} className="bg-secondary/50 rounded-lg p-3 text-center">
                      <div className="font-display text-xl text-primary">{item.points}</div>
                      <div className="text-xs text-muted-foreground">{item.label}</div>
                    </div>
                  ))}
                </div>
                <p className="text-sm text-muted-foreground mt-2">
                  +4 bonus for beating a pre-season famous athlete
                </p>
              </div>

              {/* Tournament Multiplier */}
              <div>
                <h3 className="font-semibold mb-3">5.4 Tournament Multiplier</h3>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Major (Worlds, ADCC, Euros, Pans)', mult: '×2.0' },
                    { label: 'Regional Major (Grand Slams)', mult: '×1.5' },
                    { label: 'Minor / Superfights', mult: '×1.0' },
                  ].map((item) => (
                    <div key={item.label} className="bg-secondary/50 rounded-lg p-3 text-center">
                      <div className="font-display text-xl text-primary">{item.mult}</div>
                      <div className="text-xs text-muted-foreground">{item.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Podium Bonuses */}
              <div>
                <h3 className="font-semibold mb-3">5.5 Podium Bonuses</h3>
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Gold', points: '+15', color: 'text-yellow-400' },
                    { label: 'Silver', points: '+10', color: 'text-gray-400' },
                    { label: 'Bronze', points: '+5', color: 'text-orange-400' },
                  ].map((item) => (
                    <div key={item.label} className="bg-secondary/50 rounded-lg p-3 text-center">
                      <div className={`font-display text-xl ${item.color}`}>{item.points}</div>
                      <div className="text-xs text-muted-foreground">{item.label}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Trades & Free Agency */}
          <section className="card-elevated rounded-xl p-8 border border-border/50">
            <div className="flex items-center gap-3 mb-4">
              <Scale className="w-6 h-6 text-primary" />
              <h2 className="font-display text-2xl tracking-wide">6. TRADES & FREE AGENCY</h2>
            </div>
            <div className="grid md:grid-cols-2 gap-6">
              <div>
                <h3 className="font-semibold mb-2">Trades</h3>
                <ul className="text-muted-foreground space-y-1">
                  <li>• Require majority approval from league members</li>
                  <li>• No trade deadline</li>
                  <li>• Can include athletes and/or credits</li>
                </ul>
              </div>
              <div>
                <h3 className="font-semibold mb-2">Free Agency</h3>
                <ul className="text-muted-foreground space-y-1">
                  <li>• Uses leftover auction credits</li>
                  <li>• Mini-auction format</li>
                  <li>• Dropped athletes are permanently removed</li>
                </ul>
              </div>
            </div>
          </section>

          {/* Injuries */}
          <section className="card-elevated rounded-xl p-8 border border-border/50">
            <h2 className="font-display text-2xl tracking-wide mb-4">7. INJURIES</h2>
            <ul className="text-muted-foreground space-y-2">
              <li>• 3 injury replacements allowed per season</li>
              <li>• Reserve athlete auto-activates when needed</li>
              <li>• Must fill reserve slot via Free Agency</li>
            </ul>
          </section>

          {/* Winning */}
          <section className="card-elevated rounded-xl p-8 border border-border/50">
            <div className="flex items-center gap-3 mb-4">
              <Trophy className="w-6 h-6 text-primary" />
              <h2 className="font-display text-2xl tracking-wide">8. WINNING</h2>
            </div>
            <p className="text-muted-foreground mb-4">
              The team with the most total points at season's end wins!
            </p>
            <div>
              <h3 className="font-semibold mb-2">Tiebreakers (in order):</h3>
              <ol className="text-muted-foreground space-y-1 list-decimal list-inside">
                <li>Total gold medals</li>
                <li>Total silver medals</li>
                <li>Total bronze medals</li>
              </ol>
            </div>
          </section>
        </div>

        {/* CTA */}
        <div className="mt-12 text-center">
          <Link to="/dashboard">
            <Button variant="hero" size="xl">
              Start Playing Now
            </Button>
          </Link>
        </div>
      </main>
    </div>
  );
};

export default Rulebook;
