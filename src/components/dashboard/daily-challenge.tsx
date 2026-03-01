'use client';

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Sparkles, Trophy, Loader2, RefreshCw, Zap, Star } from 'lucide-react';
import { getDailyChallenge, DailyChallengeOutput } from '@/ai/flows/ai-daily-challenge-flow';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { CountUp } from '@/components/ui/count-up';

interface DailyChallengeProps {
  dailyLimit: number;
  recentTransactions: any[];
}

export function DailyChallenge({ dailyLimit, recentTransactions }: DailyChallengeProps) {
  const { toast } = useToast();
  const [challenge, setChallenge] = useState<DailyChallengeOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const recentSpent = useMemo(() => {
    return recentTransactions
      .filter(t => t.amount < 0)
      .slice(0, 5)
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);
  }, [recentTransactions]);

  const fetchChallenge = async () => {
    setIsLoading(true);
    try {
      const res = await getDailyChallenge({
        dailyLimit,
        recentSpent,
        pastBehaviorSummary: "Regular spender"
      });
      setChallenge(res);
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Challenge Failed",
        description: "Gemini is busy strategizing. Try again later!"
      });
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (!challenge && dailyLimit > 0) {
      fetchChallenge();
    }
  }, [dailyLimit]);

  return (
    <Card className="soft-shadow border-none bg-gradient-to-br from-indigo-500/10 via-purple-500/5 to-teal-500/10 relative overflow-hidden group">
      <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:rotate-12 transition-transform duration-700">
        <Trophy className="h-24 w-24 text-primary" />
      </div>
      
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-500 animate-pulse" />
              Daily Mini-Game
            </CardTitle>
            <CardDescription className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">
              Level up your savings discipline
            </CardDescription>
          </div>
          <Button 
            variant="ghost" 
            size="icon" 
            onClick={fetchChallenge} 
            disabled={isLoading}
            className="h-8 w-8 rounded-full hover:bg-primary/10"
          >
            <RefreshCw className={cn("h-4 w-4", isLoading && "animate-spin")} />
          </Button>
        </div>
      </CardHeader>

      <CardContent>
        {isLoading ? (
          <div className="py-8 flex flex-col items-center justify-center gap-3">
            <Loader2 className="h-8 w-8 animate-spin text-primary/40" />
            <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">Crafting your mission...</p>
          </div>
        ) : challenge ? (
          <div className="space-y-4 animate-in fade-in zoom-in-95 duration-500">
            <div className="flex items-start gap-4">
              <div className="text-4xl">{challenge.emoji}</div>
              <div className="space-y-1">
                <h3 className="font-black text-xl tracking-tight text-primary">
                  {challenge.challengeTitle}
                </h3>
                <p className="text-xs font-medium text-muted-foreground leading-relaxed">
                  {challenge.challengeDescription}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-background/60 backdrop-blur-sm rounded-2xl border border-primary/10 soft-shadow">
              <div className="space-y-0.5">
                <p className="text-[9px] font-black uppercase tracking-widest text-muted-foreground">Mission Target</p>
                <div className="text-lg font-black text-primary">
                  {challenge.challengeAmount ? (
                    <>₹<CountUp end={challenge.challengeAmount} duration={800} /></>
                  ) : (
                    "Stay Disciplined"
                  )}
                </div>
              </div>
              <div className="flex gap-1">
                {[1, 2, 3].map((i) => (
                  <Star key={i} className="h-3 w-3 text-amber-400 fill-amber-400" />
                ))}
              </div>
            </div>

            <Button className="w-full h-10 rounded-xl bg-primary text-white font-bold text-xs uppercase tracking-widest soft-shadow hover:scale-[1.02] active:scale-95 transition-all">
              I'm In! Let's Go
            </Button>
          </div>
        ) : (
          <div className="py-8 text-center text-muted-foreground italic text-xs">
            Start your month to see your first challenge.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
