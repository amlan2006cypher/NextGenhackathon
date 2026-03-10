
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { TopNav } from '@/components/nav/top-nav';
import { CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { generateBudgetScenario } from '@/ai/flows/ai-game-engine-flow';
import { useUser, useFirestore, updateDocumentNonBlocking } from '@/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { Target, Loader2, CheckCircle2, Trophy, Sparkles, Lightbulb } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function BudgetDecisionGamePage() {
  const router = useRouter();
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();

  const [gameState, setGameState] = useState<'loading' | 'playing' | 'result'>('loading');
  const [data, setData] = useState<any>(null);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);

  useEffect(() => {
    async function init() {
      try {
        const gameData = await generateBudgetScenario();
        setData(gameData);
        setGameState('playing');
      } catch (err) {
        toast({ variant: "destructive", title: "AI Service Busy", description: "Try again in a few seconds." });
        router.push('/arcade');
      }
    }
    init();
  }, [router, toast]);

  const handleSelect = (idx: number) => {
    if (selectedOption !== null) return;
    setSelectedOption(idx);
    
    setTimeout(() => {
      setGameState('result');
      finishGame(data.options[idx]);
    }, 2000);
  };

  const finishGame = async (option: any) => {
    if (!db || !user) return;

    const xpReward = option.xpReward || 50;
    const coinsReward = option.isBestChoice ? 20 : 5;

    const userRef = doc(db, 'users', user.uid);
    try {
      const userSnap = await getDoc(userRef);
      const userData = userSnap.data();
      
      const newXp = (userData?.xp || 0) + xpReward;
      const newCoins = (userData?.coins || 0) + coinsReward;
      const newLevel = Math.floor(newXp / 500) + 1;

      updateDocumentNonBlocking(userRef, {
        xp: newXp,
        coins: newCoins,
        level: newLevel,
        updatedAt: new Date().toISOString()
      });

      toast({ 
        title: option.isBestChoice ? "Excellent Choice!" : "Decision Logged", 
        description: `+${xpReward} XP and +${coinsReward} Coins earned.` 
      });
    } catch (e) {
      console.error(e);
    }
  };

  if (gameState === 'loading') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-6">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-black">AI is thinking of a challenge...</h2>
          <p className="text-muted-foreground">Setting the stage for your next big decision.</p>
        </div>
      </div>
    );
  }

  if (gameState === 'result' && selectedOption !== null) {
    const result = data.options[selectedOption];
    return (
      <div className="min-h-screen bg-background">
        <TopNav />
        <main className="container max-w-2xl mx-auto px-4 py-20 flex flex-col items-center text-center space-y-8 animate-in zoom-in-95 duration-500">
          <div className={`w-24 h-24 rounded-full flex items-center justify-center border-4 ${result.isBestChoice ? 'bg-emerald-500/10 border-emerald-500 text-emerald-500' : 'bg-amber-500/10 border-amber-500 text-amber-500'}`}>
            {result.isBestChoice ? <Trophy className="h-12 w-12" /> : <Lightbulb className="h-12 w-12" />}
          </div>
          
          <div className="space-y-4">
            <h1 className="text-4xl font-black tracking-tighter">
              {result.isBestChoice ? 'Master Strategy!' : 'A Learning Moment'}
            </h1>
            <p className="text-xl font-medium text-muted-foreground leading-relaxed">
              {result.impactText}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-4 w-full">
            <div className="bg-card p-6 rounded-3xl soft-shadow border">
              <p className="text-[10px] font-black uppercase tracking-widest opacity-60">XP Earned</p>
              <p className="text-3xl font-black text-primary">+{result.xpReward}</p>
            </div>
            <div className="bg-card p-6 rounded-3xl soft-shadow border">
              <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Coins</p>
              <p className="text-3xl font-black text-amber-500">+{result.isBestChoice ? 20 : 5}</p>
            </div>
          </div>

          <Button size="lg" className="w-full h-16 rounded-2xl font-black text-xl shadow-xl" onClick={() => router.push('/arcade')}>
            Back to Arcade
          </Button>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="container max-w-2xl mx-auto px-4 py-12 space-y-10">
        <div className="text-center space-y-4">
          <div className="inline-flex items-center gap-2 px-4 py-1 bg-primary/10 rounded-full border border-primary/20 text-primary">
            <Target className="h-4 w-4" />
            <span className="text-[10px] font-black uppercase tracking-widest">Decision Challenge</span>
          </div>
          <h1 className="text-3xl font-black tracking-tight leading-tight">
            {data.scenario}
          </h1>
        </div>

        <div className="grid grid-cols-1 gap-4">
          {data.options.map((opt: any, idx: number) => (
            <button
              key={idx}
              disabled={selectedOption !== null}
              onClick={() => handleSelect(idx)}
              className={cn(
                "p-6 rounded-3xl border-2 text-left transition-all duration-300 group relative overflow-hidden",
                selectedOption === null 
                  ? "bg-card border-border hover:border-primary hover:bg-primary/5 active:scale-[0.98]" 
                  : selectedOption === idx
                    ? (opt.isBestChoice ? "bg-emerald-500 border-emerald-500 text-white" : "bg-amber-500 border-amber-500 text-white")
                    : "bg-muted/50 border-transparent opacity-40"
              )}
            >
              <div className="flex justify-between items-center gap-4 relative z-10">
                <span className="text-lg font-bold">{opt.text}</span>
                {selectedOption === idx && (
                  <CheckCircle2 className="h-6 w-6 shrink-0" />
                )}
              </div>
              
              {selectedOption === null && (
                <div className="absolute top-0 right-0 p-2 opacity-0 group-hover:opacity-10 transition-opacity">
                  <Sparkles className="h-12 w-12" />
                </div>
              )}
            </button>
          ))}
        </div>

        {selectedOption !== null && (
          <div className="flex flex-col items-center gap-4 animate-pulse">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
            <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Calculating impact...</p>
          </div>
        )}
      </main>
    </div>
  );
}
