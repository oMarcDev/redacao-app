import { SkillProgress, UserStats } from "@/lib/types";
import { useQuery } from "@tanstack/react-query";
import { Achievement, UserAchievement } from "@shared/schema";

interface SkillsProgressProps {
  skills: SkillProgress;
  stats: UserStats;
}

export default function SkillsProgress({ skills, stats }: SkillsProgressProps) {
  const skillsData = [
    { name: "Tese & Argumentação", value: skills.tese, color: "from-primary to-accent" },
    { name: "Coesão & Coerência", value: skills.coesao, color: "from-primary to-accent" },
    { name: "Repertório Sociocultural", value: skills.repertorio, color: "from-primary to-accent" },
    { name: "Proposta de Intervenção", value: skills.intervencao, color: "from-primary to-accent" },
  ];

  // Get real achievements data
  const { data: allAchievements } = useQuery<Achievement[]>({
    queryKey: ['/api/achievements'],
  });

  // Calculate real achievement progress based on user stats
  const achievements = allAchievements?.map(achievement => {
    let unlocked = false;
    
    switch (achievement.category) {
      case "writing":
        unlocked = stats.essaysWritten >= achievement.requirement;
        break;
      case "streak":
        unlocked = stats.studyStreak >= achievement.requirement;
        break;
      case "score":
        unlocked = stats.averageScore >= achievement.requirement;
        break;
    }
    
    return {
      name: achievement.name,
      icon: achievement.icon,
      unlocked,
    };
  }) || [];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8" data-testid="skills-progress">
      <div className="glass-effect rounded-xl p-6 neon-border">
        <h3 className="text-xl font-semibold mb-6 flex items-center">
          <i className="fas fa-chart-bar text-primary mr-3"></i>
          Evolução por Competência
        </h3>
        
        <div className="space-y-6">
          {skillsData.map((skill, index) => (
            <div key={index}>
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm font-medium text-foreground">{skill.name}</span>
                <span className="text-sm text-muted-foreground" data-testid={`skill-${index}-percentage`}>
                  {skill.value}%
                </span>
              </div>
              <div className="w-full bg-secondary rounded-full h-2 relative overflow-hidden">
                <div 
                  className={`bg-gradient-to-r ${skill.color} h-2 rounded-full transition-all duration-1000`}
                  style={{ width: `${skill.value}%` }}
                  data-testid={`skill-${index}-bar`}
                ></div>
                <div className="progress-bar absolute inset-0 rounded-full"></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Gamification Panel */}
      <div className="glass-effect rounded-xl p-6 neon-border">
        <h3 className="text-xl font-semibold mb-6 flex items-center">
          <i className="fas fa-trophy text-accent mr-3"></i>
          Status & Conquistas
        </h3>
        
        <div className="text-center mb-6">
          <div className="w-20 h-20 rounded-full bg-gradient-to-r from-primary to-accent mx-auto mb-4 flex items-center justify-center neon-glow animate-pulse">
            <i className="fas fa-user-graduate text-2xl text-primary-foreground"></i>
          </div>
          <h4 className="text-lg font-semibold text-foreground" data-testid="user-level">
            {stats.level}
          </h4>
          <p className="text-muted-foreground text-sm" data-testid="user-xp">
            Nível 3 • {stats.xp}/500 XP
          </p>
          <div className="w-full bg-secondary rounded-full h-2 mt-2">
            <div 
              className="bg-gradient-to-r from-primary to-accent h-2 rounded-full" 
              style={{ width: `${(stats.xp % 500) / 5}%` }}
            ></div>
          </div>
        </div>
        
        <div className="grid grid-cols-3 gap-4">
          {achievements.map((achievement, index) => (
            <div 
              key={index}
              className={`text-center p-3 rounded-lg transition-all duration-300 ${
                achievement.unlocked 
                  ? "bg-secondary/50 hover:bg-secondary" 
                  : "bg-secondary/30 hover:bg-secondary/50 opacity-50"
              }`}
              data-testid={`achievement-${index}`}
            >
              <div className={`w-8 h-8 rounded-full mx-auto mb-2 flex items-center justify-center ${
                achievement.unlocked 
                  ? "bg-primary/20" 
                  : "bg-muted/20"
              }`}>
                <i className={`${achievement.icon} ${
                  achievement.unlocked ? "text-primary" : "text-muted"
                } text-sm`}></i>
              </div>
              <p className="text-xs text-muted-foreground">{achievement.name}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
