import { useQuery } from "@tanstack/react-query";
import { User } from "@shared/schema";

export default function WelcomeHeader() {
  const { data: user } = useQuery<User>({
    queryKey: ['/api/user'],
  });

  const userName = user?.firstName || "Futuro Nota 1000";

  return (
    <div className="mb-8" data-testid="welcome-header">
      <h1 className="text-4xl font-bold bg-gradient-to-r from-primary to-accent bg-clip-text text-transparent mb-2">
        Bem-vindo, {userName}! 🎯
      </h1>
      <p className="text-muted-foreground text-lg">
        {user?.xp && user.xp > 0 
          ? "Continue sua jornada rumo à nota 1000!" 
          : "Sua jornada para dominar a redação do ENEM começa aqui"
        }
      </p>
    </div>
  );
}
