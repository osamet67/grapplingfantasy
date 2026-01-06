import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { useAuth } from '@/hooks/useAuth';
import { Trophy, Users, Gavel, BarChart3, Play, ArrowRight, ChevronRight, CheckCircle2, Sparkles } from 'lucide-react';
import {
  Carousel,
  CarouselContent,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  type CarouselApi,
} from "@/components/ui/carousel";

const Index = () => {
  const { user } = useAuth();
  const [api, setApi] = useState<CarouselApi>();
  const [current, setCurrent] = useState(0);

  const slides = [
    {
      title: "Dashboard",
      description: "Manage all your leagues",
      preview: "dashboard"
    },
    {
      title: "Draft Room",
      description: "Real-time auction bidding",
      preview: "draft"
    },
    {
      title: "Standings",
      description: "Track your performance",
      preview: "standings"
    }
  ];

  useEffect(() => {
    if (!api) {
      return;
    }

    setCurrent(api.selectedScrollSnap());

    api.on("select", () => {
      setCurrent(api.selectedScrollSnap());
    });
  }, [api]);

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

      {/* Hero Section - Visual Focused */}
      <section className="relative pt-32 pb-16 overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-b from-primary/5 via-transparent to-transparent" />
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-primary/10 rounded-full blur-[120px] opacity-50" />
        
        <div className="container mx-auto px-6 relative z-10">
          <div className="max-w-6xl mx-auto">
            <div className="grid lg:grid-cols-2 gap-12 items-center">
              {/* Left: Headline */}
              <div className="text-center lg:text-left">
                <h1 className="font-display text-5xl md:text-7xl tracking-wider mb-6">
                  <span className="text-gradient-gold">FANTASY</span>
              <br />
                  BJJ
            </h1>
                <p className="text-xl text-muted-foreground mb-8 max-w-lg mx-auto lg:mx-0">
                  Draft professional grapplers. Compete with friends. Win championships.
            </p>
                <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start">
              <Link to={user ? "/dashboard" : "/auth"}>
                    <Button variant="hero" size="xl" className="w-full sm:w-auto">
                      {user ? "Go to Dashboard" : "Start Free"}
                  <ChevronRight className="w-5 h-5" />
                </Button>
              </Link>
              <Link to="/rulebook">
                    <Button variant="outline" size="xl" className="w-full sm:w-auto">
                      How It Works
                </Button>
              </Link>
                </div>
              </div>

              {/* Right: Product Preview */}
              <div className="relative">
                <div className="card-elevated rounded-2xl border border-border/50 overflow-hidden shadow-2xl">
                  {/* Browser Chrome */}
                  <div className="bg-card/50 border-b border-border/50 px-4 py-3 flex items-center gap-2">
                    <div className="flex gap-1.5">
                      <div className="w-3 h-3 rounded-full bg-red-500/50" />
                      <div className="w-3 h-3 rounded-full bg-yellow-500/50" />
                      <div className="w-3 h-3 rounded-full bg-green-500/50" />
                    </div>
                    <div className="flex-1 bg-secondary/50 rounded px-3 py-1 text-xs text-muted-foreground text-center">
                      fantasybjj.app/dashboard
                    </div>
                  </div>
                  
                  {/* Preview Content */}
                  <div className="bg-card p-6 aspect-[4/3] flex items-center justify-center">
                    <div className="w-full space-y-4">
                      {/* Dashboard Preview */}
                      <div className="grid grid-cols-3 gap-3">
                        {[1, 2, 3].map((i) => (
                          <div key={i} className="card-elevated rounded-lg p-4 border border-border/50">
                            <div className="h-4 bg-primary/20 rounded w-2/3 mb-3" />
                            <div className="h-3 bg-muted rounded w-1/2" />
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center justify-center gap-2">
                        <Sparkles className="w-5 h-5 text-primary animate-pulse" />
                        <span className="text-sm text-muted-foreground">Live Preview</span>
                      </div>
                    </div>
                  </div>
                </div>
                
                {/* Floating Badge */}
                <div className="absolute -top-4 -right-4 bg-gradient-gold text-primary-foreground px-4 py-2 rounded-full text-sm font-bold shadow-lg flex items-center gap-2">
                  <Play className="w-4 h-4" />
                  Try It Free
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Interactive Preview Carousel */}
      <section className="py-16 border-t border-border/50 bg-secondary/20">
        <div className="container mx-auto px-6">
          <div className="max-w-4xl mx-auto text-center mb-12">
            <h2 className="font-display text-4xl md:text-5xl tracking-wider mb-4">
              SEE IT IN <span className="text-gradient-gold">ACTION</span>
            </h2>
            <p className="text-muted-foreground text-lg">
              Explore the platform with interactive previews
            </p>
          </div>

          <Carousel
            setApi={setApi}
            opts={{
              align: "start",
              loop: true,
            }}
            className="w-full max-w-5xl mx-auto"
          >
            <CarouselContent className="-ml-2 md:-ml-4">
              {slides.map((slide, index) => (
                <CarouselItem key={index} className="pl-2 md:pl-4 basis-full md:basis-1/2 lg:basis-1/3">
                  <div className="card-elevated rounded-xl border border-border/50 overflow-hidden hover:border-primary/50 transition-all duration-300">
                    {/* Preview Mockup */}
                    <div className="aspect-video bg-card relative overflow-hidden">
                      {slide.preview === "dashboard" && (
                        <div className="p-6 h-full flex flex-col gap-3">
                          <div className="flex items-center justify-between">
                            <div className="h-6 bg-primary/30 rounded w-32" />
                            <div className="h-6 bg-muted rounded w-20" />
                          </div>
                          <div className="grid grid-cols-3 gap-2 flex-1">
                            {[1, 2, 3, 4, 5, 6].map((i) => (
                              <div key={i} className="bg-secondary/50 rounded p-2">
                                <div className="h-3 bg-primary/20 rounded w-3/4 mb-2" />
                                <div className="h-2 bg-muted rounded w-1/2" />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                      {slide.preview === "draft" && (
                        <div className="p-6 h-full flex flex-col gap-3">
                          <div className="flex items-center justify-between mb-2">
                            <div className="h-6 bg-primary/30 rounded w-24" />
                            <div className="h-8 bg-gradient-gold rounded w-16" />
                          </div>
                          <div className="bg-secondary/50 rounded-lg p-4 flex-1 flex flex-col justify-center items-center gap-3">
                            <div className="h-12 w-12 bg-primary/30 rounded-full" />
                            <div className="h-4 bg-primary/20 rounded w-32" />
                            <div className="flex gap-2">
                              <div className="h-6 bg-muted rounded w-16" />
                              <div className="h-6 bg-primary/30 rounded w-16" />
                            </div>
                          </div>
                        </div>
                      )}
                      {slide.preview === "standings" && (
                        <div className="p-6 h-full flex flex-col gap-3">
                          <div className="h-6 bg-primary/30 rounded w-40 mb-2" />
                          <div className="space-y-2 flex-1">
                            {[1, 2, 3, 4].map((i) => (
                              <div key={i} className="flex items-center justify-between bg-secondary/50 rounded p-2">
                                <div className="flex items-center gap-2">
                                  <div className="h-6 w-6 bg-primary/30 rounded-full" />
                                  <div className="h-3 bg-primary/20 rounded w-24" />
                                </div>
                                <div className="h-4 bg-muted rounded w-12" />
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                    
                    {/* Slide Info */}
                    <div className="p-4 bg-card">
                      <h3 className="font-display text-xl tracking-wide mb-1">{slide.title}</h3>
                      <p className="text-sm text-muted-foreground">{slide.description}</p>
                    </div>
                  </div>
                </CarouselItem>
              ))}
            </CarouselContent>
            <CarouselPrevious className="hidden md:flex -left-12" />
            <CarouselNext className="hidden md:flex -right-12" />
          </Carousel>

          {/* Slide Indicators */}
          <div className="flex justify-center gap-2 mt-8">
            {slides.map((_, index) => (
              <button
                key={index}
                onClick={() => api?.scrollTo(index)}
                className={`h-2 rounded-full transition-all ${
                  current === index
                    ? 'w-8 bg-primary'
                    : 'w-2 bg-muted hover:bg-muted-foreground/50'
                }`}
                aria-label={`Go to slide ${index + 1}`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Step-by-Step Visual Guide */}
      <section className="py-24 border-t border-border/50">
        <div className="container mx-auto px-6">
          <h2 className="font-display text-4xl md:text-5xl text-center mb-16 tracking-wider">
            GET STARTED IN <span className="text-gradient-gold">3 STEPS</span>
          </h2>
          
          <div className="max-w-4xl mx-auto">
            <div className="grid md:grid-cols-3 gap-8">
              {[
                {
                  step: "01",
                  icon: Users,
                  title: "Create League",
                  description: "Invite friends, set your rules"
                },
                {
                  step: "02",
                  icon: Gavel,
                  title: "Draft Team",
                  description: "Auction-style bidding for athletes"
                },
                {
                  step: "03",
                  icon: Trophy,
                  title: "Compete",
                  description: "Earn points from real matches"
                }
              ].map((item, index) => (
                <div key={item.step} className="relative">
                  {/* Connection Line (not on last item) */}
                  {index < 2 && (
                    <div className="hidden md:block absolute top-16 left-full w-full h-0.5 bg-gradient-to-r from-primary/50 to-transparent -z-10" 
                         style={{ width: 'calc(100% - 4rem)' }} />
                  )}
                  
                  <div className="text-center">
                    {/* Step Number */}
                    <div className="w-20 h-20 bg-gradient-gold rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-gold">
                      <span className="font-display text-3xl text-primary-foreground">{item.step}</span>
                    </div>
                    
                    {/* Icon */}
                    <div className="w-16 h-16 bg-primary/10 rounded-xl flex items-center justify-center mx-auto mb-4">
                      <item.icon className="w-8 h-8 text-primary" />
                    </div>
                    
                    {/* Content */}
                    <h3 className="font-display text-2xl tracking-wide mb-3">{item.title}</h3>
                    <p className="text-muted-foreground">{item.description}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Key Features - Visual Grid */}
      <section className="py-24 border-t border-border/50 bg-secondary/20">
        <div className="container mx-auto px-6">
          <h2 className="font-display text-4xl md:text-5xl text-center mb-16 tracking-wider">
            POWERFUL <span className="text-gradient-gold">FEATURES</span>
          </h2>
          
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 max-w-5xl mx-auto">
            {[
              {
                icon: Gavel,
                title: "Live Auction Draft",
                description: "Real-time bidding with countdown timers"
              },
              {
                icon: BarChart3,
                title: "Advanced Scoring",
                description: "Submissions, points, and podium bonuses"
              },
              {
                icon: Users,
                title: "Trade & Free Agency",
                description: "Manage your roster all season long"
              },
              {
                icon: Trophy,
                title: "League Standings",
                description: "Track rankings and performance stats"
              },
              {
                icon: Sparkles,
                title: "Real-Time Updates",
                description: "Live scores and instant notifications"
              },
              {
                icon: CheckCircle2,
                title: "Commissioner Tools",
                description: "Full control over your league"
              }
            ].map((feature) => (
              <div 
                key={feature.title}
                className="card-elevated p-6 rounded-xl border border-border/50 hover:border-primary/50 transition-all duration-300 group"
              >
                <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                  <feature.icon className="w-6 h-6 text-primary" />
                </div>
                <h3 className="font-display text-xl tracking-wide mb-2">{feature.title}</h3>
                <p className="text-muted-foreground text-sm">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Final CTA - Visual */}
      <section className="py-24 border-t border-border/50">
        <div className="container mx-auto px-6">
          <div className="card-elevated rounded-2xl p-12 md:p-16 text-center border border-border/50 relative overflow-hidden max-w-4xl mx-auto">
            <div className="absolute inset-0 bg-gradient-to-r from-primary/5 via-primary/10 to-primary/5" />
            <div className="relative z-10">
              <div className="w-20 h-20 bg-gradient-gold rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-gold">
                <Trophy className="w-10 h-10 text-primary-foreground" />
              </div>
              <h2 className="font-display text-4xl md:text-5xl tracking-wider mb-4">
                READY TO <span className="text-gradient-gold">DOMINATE</span>?
              </h2>
              <p className="text-muted-foreground text-lg mb-8 max-w-xl mx-auto">
                Join the ultimate fantasy BJJ platform. Free forever.
              </p>
              <Link to={user ? "/dashboard" : "/auth"}>
                <Button variant="hero" size="xl">
                  {user ? "View Dashboard" : "Create Free Account"}
                  <ArrowRight className="w-5 h-5" />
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
