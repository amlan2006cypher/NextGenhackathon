
"use client";

import { TopNav } from '@/components/nav/top-nav';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Gamepad2, Trophy, Zap, Flame, BrainCircuit, Target, ArrowRight, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { CountUp } from '@/components/ui/count-up';
import { Progress } from '@/components/ui/progress';

export default function ArcadePage() {
  const { user } = useUser();
  const db = useFirestore();

  const userRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);

  const { data: profile } = useDoc(userRef);

  const xp = profile?.xp || 0;
  const level = profile?.level || 1;
  const coins = profile?.coins || 0;
  const streak = profile?.streakDays || 0;
  
  // Simple level formula: 500 XP per level
  const nextLevelXp = level * 500;
  const currentLevelXp = (level - 1) * 500;
  const progress = Math.min(100, ((xp - currentLevelXp) / 500) * 100);

  const GAMES = [
    {
      id: 'categorization',
      title: 'Category Sprint',
      desc: 'Sort transactions into buckets as fast as you can.',
      icon: BrainCircuit,
      reward: '50 XP',
      color: 'bg-blue-500',
      href: '/arcade/categorization'
    },
    {
      id: 'budget-decision',
      title: 'Smart Choices',
      desc: 'Pick the best financial move in critical scenarios.',
      icon: Target,
      reward: '100 XP',
      color: 'bg-emerald-500',
      href: '/arcade/decision'
    }
  ];

  return (
    <div className="min-h-screen bg-background pb-20">
      <TopNav />
      <main className="container mx-auto px-4 py-8 space-y-8 animate-in fade-in duration-700">
        
        {/* Profile Header */}
        <div className="bg-card rounded-[2.5rem] p-8 soft-shadow border flex flex-col md:flex-row items-center gap-8 relative overflow-hidden">
          <div className="absolute top-0 right-0 p-8 opacity-5">
            <Trophy className="h-48 w-48 rotate-12" />
          </div>
          
          <div className="relative shrink-0">
            <div className="w-24 h-24 rounded-full bg-primary/10 flex items-center justify-center border-4 border-primary/20">
              <span className="text-4xl font-black text-primary">{level}</span>
            </div>
            <div className="absolute -bottom-2 -right-2 bg-orange-500 text-white rounded-full p-2 shadow-lg">
              <Flame className="h-5 w-5 fill-current" />
            </div>
          </div>

          <div className="flex-1 space-y-4 w-full">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h1 className="text-3xl font-black tracking-tight">Financial Warrior</h1>
                <p className="text-muted-foreground font-medium">Level {level} Master • {xp} Total XP</p>
              </div>
              <div className="flex gap-2">
                <Badge className="bg-amber-500/10 text-amber-600 border-none font-black px-4 py-1">
                  🪙 {coins} Coins
                </Badge>
                <Badge className="bg-orange-500 text-white border-none font-black px-4 py-1">
                  🔥 {streak} Day Streak
                </Badge>
              </div>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between text-[10px] font-black uppercase tracking-widest text-muted-foreground">
                <span>XP Progress</span>
                <span>{xp % 500} / 500 XP to Level {level + 1}</span>
              </div>
              <Progress value={progress} className="h-3" />
            </div>
          </div>
        </div>

        {/* Games Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {GAMES.map((game) => (
            <Card key={game.id} className="soft-shadow border-none overflow-hidden group hover:-translate-y-1 transition-all duration-300">
              <div className={cn("h-2", game.color)} />
              <CardHeader className="p-8">
                <div className="flex justify-between items-start">
                  <div className={cn("p-4 rounded-2xl text-white shadow-xl", game.color)}>
                    <game.icon className="h-8 w-8" />
                  </div>
                  <Badge variant="outline" className="font-black uppercase tracking-tighter">
                    Reward: {game.reward}
                  </Badge>
                </div>
                <CardTitle className="text-2xl font-black mt-6">{game.title}</CardTitle>
                <CardDescription className="text-sm font-medium leading-relaxed">
                  {game.desc}
                </CardDescription>
              </CardHeader>
              <CardContent className="px-8 pb-8">
                <Button asChild className="w-full h-14 rounded-2xl font-black text-lg shadow-lg">
                  <Link href={game.href}>
                    Play Now <ArrowRight className="ml-2 h-5 w-5" />
                  </Link>
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Coming Soon */}
        <Card className="border-dashed border-2 bg-muted/20 opacity-60">
          <CardContent className="p-12 text-center">
            <Gamepad2 className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-xl font-bold">New Games Loading...</h3>
            <p className="text-sm text-muted-foreground">Fraud Detection & Spending Prediction are in training.</p>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}

function cn(...classes: any[]) {
  return classes.filter(Boolean).join(' ');
}
