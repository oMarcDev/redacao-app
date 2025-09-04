import { useIsMobile } from "@/hooks/use-mobile";
import WelcomeHeader from "@/components/welcome-header";
import ProgressOverview from "@/components/progress-overview";
import SkillsProgress from "@/components/skills-progress";
import QuickActions from "@/components/quick-actions";
import RecentEssays from "@/components/recent-essays";
import HotTopics from "@/components/hot-topics";
import { UserStats, SkillProgress } from "@/lib/types";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";
import { User, Essay } from "@shared/schema";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const isMobile = useIsMobile();

  // Get real user data
  const { data: user, isLoading: userLoading } = useQuery<User>({
    queryKey: ['/api/user'],
  });

  // Get user essays to calculate stats
  const { data: essays, isLoading: essaysLoading } = useQuery<Essay[]>({
    queryKey: ['/api/essays/user', 'demo-user'],
  });

  // Calculate real user stats
  const userStats: UserStats = user ? {
    essaysWritten: essays?.length || 0,
    averageScore: essays?.length ? 
      Math.round(essays.filter(e => e.score).reduce((acc, e) => acc + (e.score || 0), 0) / essays.filter(e => e.score).length) || 0 : 0,
    studyStreak: user.studyStreak || 0,
    level: user.level || "Iniciante",
    xp: user.xp || 0,
  } : {
    essaysWritten: 0,
    averageScore: 0,
    studyStreak: 0,
    level: "Iniciante",
    xp: 0,
  };

  // Calculate skills progress based on essay feedback
  const skillsProgress: SkillProgress = essays?.length ? {
    tese: essays.length ? Math.round(essays.filter(e => e.feedback && (e.feedback as any).tese).reduce((acc, e) => acc + ((e.feedback as any).tese || 0), 0) / essays.filter(e => e.feedback && (e.feedback as any).tese).length) || 0 : 0,
    argumentacao: essays.length ? Math.round(essays.filter(e => e.feedback && (e.feedback as any).argumentacao).reduce((acc, e) => acc + ((e.feedback as any).argumentacao || 0), 0) / essays.filter(e => e.feedback && (e.feedback as any).argumentacao).length) || 0 : 0,
    coesao: essays.length ? Math.round(essays.filter(e => e.feedback && (e.feedback as any).coesao).reduce((acc, e) => acc + ((e.feedback as any).coesao || 0), 0) / essays.filter(e => e.feedback && (e.feedback as any).coesao).length) || 0 : 0,
    repertorio: essays.length ? Math.round(essays.filter(e => e.feedback && (e.feedback as any).repertorio).reduce((acc, e) => acc + ((e.feedback as any).repertorio || 0), 0) / essays.filter(e => e.feedback && (e.feedback as any).repertorio).length) || 0 : 0,
    intervencao: essays.length ? Math.round(essays.filter(e => e.feedback && (e.feedback as any).intervencao).reduce((acc, e) => acc + ((e.feedback as any).intervencao || 0), 0) / essays.filter(e => e.feedback && (e.feedback as any).intervencao).length) || 0 : 0,
  } : {
    tese: 0,
    argumentacao: 0,
    coesao: 0,
    repertorio: 0,
    intervencao: 0,
  };

  if (userLoading || essaysLoading) {
    return (
      <main className={`container mx-auto px-4 py-8 relative z-10 ${isMobile ? 'pb-20' : ''}`} data-testid="dashboard">
        <div className="mb-8">
          <Skeleton className="h-10 w-96 mb-2" />
          <Skeleton className="h-6 w-72" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          {[1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-32 rounded-xl" />
          ))}
        </div>
      </main>
    );
  }

  return (
    <main className={`container mx-auto px-4 py-8 relative z-10 ${isMobile ? 'pb-20' : ''}`} data-testid="dashboard">
      <WelcomeHeader />
      <ProgressOverview stats={userStats} />
      <SkillsProgress skills={skillsProgress} stats={userStats} />
      <QuickActions />
      
      {/* Recent Essays & Topics */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <RecentEssays />
        <HotTopics />
      </div>

      {/* Floating Action Button */}
      <Link href="/editor">
        <button 
          className="fixed bottom-6 right-6 w-14 h-14 rounded-full bg-gradient-to-r from-primary to-accent shadow-lg hover:shadow-xl neon-glow hover:scale-110 transition-all duration-300 flex items-center justify-center text-primary-foreground z-50"
          data-testid="floating-action-button"
        >
          <i className="fas fa-plus text-xl"></i>
        </button>
      </Link>
    </main>
  );
}
