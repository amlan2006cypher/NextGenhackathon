
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { TopNav } from '@/components/nav/top-nav';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { generateCategorizationGame } from '@/ai/flows/ai-game-engine-flow';
import { useUser, useFirestore, setDocumentNonBlocking } from '@/firebase';
import { doc, getDoc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { BrainCircuit, Loader2, CheckCircle2, XCircle, Trophy } from 'lucide-react';

export default function CategorizationGamePage() {
  const router = useRouter();
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();

  const [gameState, setGameState] = useState<'loading' | 'playing' | 'result'>('loading');
  const [data, setData] = useState<any>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [score, setScore] = useState(0);
  const [timeLeft, setTimeLeft] = useState(60);
  const [lastAnswerCorrect, setLastAnswerCorrect] = useState<boolean | null>(null);

  useEffect(() => {
    async function init() {
      try {
        const gameData = await generateCategorizationGame();
        setData(gameData);
        setGameState('playing');
      } catch (err) {
        toast({ variant: "destructive", title: "Wait a second", description: "The AI trainer is preparing your sprint." });
      }
    }
    init();
  }, [toast]);

  useEffect(() => {
    if (gameState === 'playing' && timeLeft > 0) {
      const timer = setInterval(() => setTimeLeft(t => t - 1), 1000);
      return () => clearInterval(timer);
    } else if (timeLeft === 0 && gameState === 'playing') {
      finishGame();
    }
  }, [timeLeft, gameState]);

  const handleAnswer = (option: string) => {
    if (!data || !data.transactions[currentIndex]) return;
    
    const isCorrect = option === data.transactions[currentIndex].correctCategory;
    if (isCorrect) setScore(s => s + 1);
    
    setLastAnswerCorrect(isCorrect);
    
    setTimeout(() => {
      setLastAnswerCorrect(null);
      if (currentIndex + 1 < data.transactions.length) {
        setCurrentIndex(i => i + 1);
      } else {
        finishGame();
      }
    }, 600);
  };

  const finishGame = async () => {
    setGameState('result');
    if (!db || !user) return;

    const xpReward = score * 20 + (score === 5 ? 50 : 0);
    const coinsReward = score * 5;

    const userRef = doc(db, 'users', user.uid);
    try {
      const userSnap = await getDoc(userRef);
      const userData = userSnap.data();
      
      const newXp = (userData?.xp || 0) + xpReward;
      const newCoins = (userData?.coins || 0) + coinsReward;
      const newLevel = Math.floor(newXp / 500) + 1;

      setDocumentNonBlocking(userRef, {
        id: user.uid,
        email: user.email,
        xp: newXp,
        coins: newCoins,
        level: newLevel,
        updatedAt: new Date().toISOString()
      }, { merge: true });

      toast({ 
        title: "Rewards Earned!", 
        description: `+${xpReward} XP and +${coinsReward} Coins added to your profile.` 
      });
    } catch (e) {
      console.error("Failed to save rewards:", e);
    }
  };

  if (gameState === 'loading') {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-6">
        <Loader2 className="h-12 w-12 animate-spin text-primary" />
        <div className="text-center space-y-2">
          <h2 className="text-2xl font-black">AI is generating training data...</h2>
          <p className="text-muted-foreground">Preparing your categorization sprint.</p>
        </div>
      </div>
    );
  }

  if (gameState === 'result') {
    return (
      <div className="min-h-screen bg-background">
        <TopNav />
        <main className="container max-w-2xl mx-auto px-4 py-20 flex flex-col items-center text-center space-y-8 animate-in zoom-in-95 duration-500">
          <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center border-4 border-primary">
            <Trophy className="h-12 w-12 text-primary" />
          </div>
          <div className="space-y-2">
            <h1 className="text-5xl font-black tracking-tighter">Game Over!</h1>
            <p className="text-xl font-medium text-muted-foreground">You categorized {score}/5 correctly.</p>
          </div>

          <div className="grid grid-cols-2 gap-4 w-full">
            <div className="bg-card p-6 rounded-3xl soft-shadow border">
              <p className="text-[10px] font-black uppercase tracking-widest opacity-60">XP Earned</p>
              <p className="text-3xl font-black text-primary">+{score * 20 + (score === 5 ? 50 : 0)}</p>
            </div>
            <div className="bg-card p-6 rounded-3xl soft-shadow border">
              <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Coins</p>
              <p className="text-3xl font-black text-amber-500">+{score * 5}</p>
            </div>
          </div>

          <Button size="lg" className="w-full h-16 rounded-2xl font-black text-xl shadow-xl" onClick={() => router.push('/arcade')}>
            Back to Arcade
          </Button>
        </main>
      </div>
    );
  }

  const currentTx = data?.transactions[currentIndex];

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="container max-w-xl mx-auto px-4 py-12 space-y-8">
        <div className="flex justify-between items-center px-2">
          <div className="space-y-1">
            <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Progress</p>
            <p className="text-sm font-black">{currentIndex + 1} / 5</p>
          </div>
          <div className="text-center">
            <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Timer</p>
            <p className={`text-xl font-black ${timeLeft < 10 ? 'text-destructive animate-pulse' : ''}`}>{timeLeft}s</p>
          </div>
          <div className="text-right space-y-1">
            <p className="text-[10px] font-black uppercase tracking-widest opacity-60">Score</p>
            <p className="text-sm font-black text-primary">{score}</p>
          </div>
        </div>

        <Progress value={((currentIndex + 1) / 5) * 100} className="h-2" />

        <Card className="soft-shadow border-none bg-primary text-primary-foreground rounded-[2.5rem] p-8 text-center space-y-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <BrainCircuit className="h-20 w-20" />
          </div>
          <p className="text-[10px] font-black uppercase tracking-[0.3em] opacity-80">Identify this expense</p>
          <div className="space-y-2">
            <h2 className="text-3xl font-black tracking-tight leading-tight px-4">{currentTx?.description}</h2>
            <p className="text-5xl font-black tracking-tighter text-white">₹{currentTx?.amount.toLocaleString()}</p>
          </div>
          
          {lastAnswerCorrect !== null && (
            <div className="absolute inset-0 flex items-center justify-center bg-primary/95 animate-in fade-in duration-300">
              {lastAnswerCorrect ? (
                <div className="flex flex-col items-center gap-4 text-emerald-400">
                  <CheckCircle2 className="h-20 w-20" />
                  <p className="text-2xl font-black">Correct!</p>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-4 text-rose-400">
                  <XCircle className="h-20 w-20" />
                  <p className="text-2xl font-black">Oops!</p>
                </div>
              )}
            </div>
          )}
        </Card>

        <div className="grid grid-cols-1 gap-3">
          {currentTx?.options.map((opt: string) => (
            <Button
              key={opt}
              variant="outline"
              size="lg"
              className="h-16 rounded-2xl font-bold text-lg border-2 hover:bg-primary hover:text-white hover:border-primary transition-all active:scale-[0.98]"
              onClick={() => handleAnswer(opt)}
              disabled={lastAnswerCorrect !== null}
            >
              {opt}
            </Button>
          ))}
        </div>
      </main>
    </div>
  );
}
