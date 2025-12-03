import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import CreateLeague from "./pages/CreateLeague";
import LeagueLobby from "./pages/LeagueLobby";
import DraftRoom from "./pages/DraftRoom";
import Rulebook from "./pages/Rulebook";
import Standings from "./pages/Standings";
import ScoreImport from "./pages/ScoreImport";
import FreeAgency from "./pages/FreeAgency";
import Trades from "./pages/Trades";
import JoinLeague from "./pages/JoinLeague";
import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={<Auth />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/create-league" element={<CreateLeague />} />
            <Route path="/league/:id" element={<LeagueLobby />} />
            <Route path="/league/:id/standings" element={<Standings />} />
            <Route path="/league/:id/score-import" element={<ScoreImport />} />
            <Route path="/league/:id/free-agency" element={<FreeAgency />} />
            <Route path="/league/:id/trades" element={<Trades />} />
            <Route path="/draft/:id" element={<DraftRoom />} />
            <Route path="/rulebook" element={<Rulebook />} />
            <Route path="/join/:id" element={<JoinLeague />} />
            <Route path="/admin/login" element={<AdminLogin />} />
            <Route path="/admin" element={<AdminDashboard />} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
