"use client";

import { useMemo, useState, useEffect } from 'react';
import { TopNav } from '@/components/nav/top-nav';
import { SpendingSummary } from '@/components/dashboard/spending-summary';
import { MonthlyTrendChart } from '@/components/dashboard/monthly-trend-chart';
import { DailySpendingChart } from '@/components/dashboard/daily-spending-chart';
import { AIInsights } from '@/components/dashboard/ai-insights';
import { SmartInsights } from '@/components/dashboard/smart-insights';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Receipt, TrendingUp, Loader2, Trophy, Target, Zap, Star, ShieldCheck } from 'lucide-react';
import { AddTransactionDialog } from '@/components/transactions/add-transaction-dialog';
import { EditGoalsDialog } from '@/components/dashboard/edit-goals-dialog';
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { CountUp } from '@/components/ui/count-up';

export default function Dashboard() {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const db = useFirestore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const transactionsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(
      collection(db, 'users', user.uid, 'transactions'),
      orderBy('date', 'desc')
    );
  }, [db, user]);

  const { data: transactions, isLoading: isDataLoading } = useCollection(transactionsQuery);

  const budgetsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return collection(db, 'users', user.uid, 'budgets');
  }, [db, user]);

  const { data: budgets } = useCollection(budgetsQuery);

  const overviewRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid, 'financialOverview', 'main');
  }, [db, user]);

  const { data: overview } = useDoc(overviewRef);

  const gamifiedStats = useMemo(() => {
    if (!transactions) return { 
      totalSpent: 0, 
      totalIncome: 0, 
      totalBudget: 0, 
      budgetUsage: 0, 
      healthScore: 0,
      level: 1,
      xp: 0,
      streak: 0,
      safetyMargin: 0,
      targetSafetyMargin: 0
    };
    
    let spent = 0;
    let income = 0;
    
    transactions.forEach(t => {
      const amount = t.amount || 0;
      if (amount < 0) {
        spent += Math.abs(amount);
      } else {
        income += amount;
      }
    });

    const totalBudget = overview?.globalMonthlyBudget || budgets?.reduce((sum, b) => sum + (b.budgetedAmount || 0), 0) || 0;
    const targetSafetyMargin = overview?.targetSafetyMargin || 0;
    const safetyMargin = totalBudget - spent;
    
    const budgetUsage = totalBudget > 0 ? (spent / totalBudget) * 100 : 0;
    
    let healthScore = Math.max(0, Math.min(100, 100 - (budgetUsage > 100 ? (budgetUsage - 100) * 2 : budgetUsage / 2)));
    if (targetSafetyMargin > 0 && safetyMargin >= targetSafetyMargin) {
      healthScore = Math.min(100, healthScore + 5);
    }

    const level = Math.floor(transactions.length / 5) + 1;
    const xp = (transactions.length % 5) * 20;
    
    return { 
      totalSpent: spent, 
      totalIncome: income, 
      totalBudget, 
      budgetUsage,
      healthScore,
      level,
      xp,
      streak: Math.min(7, Math.floor(transactions.length / 2)),
      safetyMargin,
      targetSafetyMargin
    };
  }, [transactions, budgets, overview]);

  if (isAuthLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-12 subtle-gradient">
      <TopNav />
      <main className="container mx-auto px-4 py-6 sm:py-8 space-y-8 animate-in fade-in duration-1000">
        
        {/* Hero Section */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6 bg-card/50 backdrop-blur-sm p-6 rounded-2xl border soft-shadow hover:shadow-xl transition-all duration-500">
          <div className="flex items-center gap-5">
            <div className="relative shrink-0">
              <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-primary/10 flex items-center justify-center border-2 border-primary/20">
                <Trophy className="h-8 w-8 sm:h-10 sm:w-10 text-primary" />
              </div>
              <div className="absolute -bottom-2 -right-2 bg-accent text-accent-foreground px-2 py-0.5 rounded-full text-xs font-bold shadow-lg border-2 border-background">
                Lvl {gamifiedStats.level}
              </div>
            </div>
            <div className="space-y-1.5 min-w-0">
              <h1 className="text-2xl font-bold tracking-tight truncate">Finance Master</h1>
              <div className="flex items-center gap-3">
                <div className="w-32 h-2.5 bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-primary transition-all duration-700" style={{ width: `${gamifiedStats.xp}%` }} />
                </div>
                <span className="text-[11px] font-bold text-primary uppercase tracking-wider">{gamifiedStats.xp}% XP</span>
              </div>
              <div className="flex flex-wrap gap-2 pt-1">
                <Badge variant="secondary" className="bg-orange-100/50 text-orange-700 border-none gap-1 py-0.5 text-[10px]">
                  <Zap className="h-3 w-3 fill-current" /> {gamifiedStats.streak} Day Streak
                </Badge>
                <Badge variant="secondary" className="bg-blue-100/50 text-blue-700 border-none gap-1 py-0.5 text-[10px]">
                  <Star className="h-3 w-3 fill-current" /> {transactions?.length || 0} Quests Completed
                </Badge>
              </div>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="flex flex-col items-center justify-center bg-primary/5 px-6 py-3 rounded-xl border border-primary/10 min-w-[120px] soft-shadow">
              <span className="text-[10px] font-bold uppercase tracking-widest text-primary/60">Health Score</span>
              <span className="text-3xl font-black text-primary">
                <CountUp end={Math.round(gamifiedStats.healthScore)} />
              </span>
            </div>
            <div className="flex gap-2">
              <EditGoalsDialog />
              <AddTransactionDialog />
            </div>
          </div>
        </div>

        {/* Smart Insights Section */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Zap className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Smart Insights</h2>
          </div>
          <SmartInsights transactions={transactions || []} />
        </section>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="soft-shadow border-none bg-primary text-primary-foreground hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold uppercase tracking-wider opacity-80">Monthly Outflow</p>
                <Receipt className="h-4 w-4 opacity-70" />
              </div>
              <div className="text-2xl font-bold">
                ₹<CountUp end={gamifiedStats.totalSpent} />
              </div>
            </CardContent>
          </Card>

          <Card className="soft-shadow border-none bg-card hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Budget Goal</p>
                <Target className="h-4 w-4 text-primary" />
              </div>
              <div className="text-2xl font-bold">
                ₹<CountUp end={gamifiedStats.totalBudget} />
              </div>
              <div className="mt-4 space-y-1.5">
                <div className="flex justify-between text-[10px] font-bold uppercase text-muted-foreground">
                  <span>Usage</span>
                  <span className={cn(gamifiedStats.budgetUsage > 90 ? "text-destructive" : "text-primary")}>
                    <CountUp end={gamifiedStats.budgetUsage} decimals={1} />%
                  </span>
                </div>
                <Progress value={Math.min(100, gamifiedStats.budgetUsage)} className="h-1.5" />
              </div>
            </CardContent>
          </Card>

          <Card className="soft-shadow border-none bg-card hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Safety Margin</p>
                <ShieldCheck className={cn("h-4 w-4", gamifiedStats.safetyMargin >= gamifiedStats.targetSafetyMargin ? "text-green-500" : "text-muted-foreground")} />
              </div>
              <div className={cn(
                "text-2xl font-bold",
                gamifiedStats.safetyMargin >= gamifiedStats.targetSafetyMargin ? "text-green-600" : "text-orange-600"
              )}>
                ₹<CountUp end={gamifiedStats.safetyMargin} />
              </div>
              <div className="mt-4 space-y-1.5">
                <div className="flex justify-between text-[10px] font-bold uppercase text-muted-foreground">
                  <span>Target: ₹{gamifiedStats.targetSafetyMargin.toLocaleString('en-IN')}</span>
                  <span>{gamifiedStats.targetSafetyMargin > 0 ? Math.round((gamifiedStats.safetyMargin / gamifiedStats.targetSafetyMargin) * 100) : 100}%</span>
                </div>
                <Progress 
                  value={gamifiedStats.targetSafetyMargin > 0 ? Math.min(100, (gamifiedStats.safetyMargin / gamifiedStats.targetSafetyMargin) * 100) : 100} 
                  className="h-1.5" 
                />
              </div>
            </CardContent>
          </Card>

          <Card className="soft-shadow border-none bg-card hover:shadow-2xl hover:-translate-y-1.5 transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Earnings Power</p>
                <TrendingUp className="h-4 w-4 text-green-500" />
              </div>
              <div className="text-2xl font-bold text-green-600">
                ₹<CountUp end={gamifiedStats.totalIncome} />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Visualizations Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <DailySpendingChart transactions={transactions || []} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <SpendingSummary transactions={transactions || []} />
              <MonthlyTrendChart transactions={transactions || []} />
            </div>
          </div>
          
          <div className="space-y-8">
            <AIInsights transactions={transactions || []} />
            
            <Card className="soft-shadow border-none bg-card overflow-hidden hover:shadow-xl transition-all duration-300">
              <CardHeader className="pb-4 border-b bg-muted/20">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Star className="h-4 w-4 text-orange-400 fill-current" />
                  Hall of Fame
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div className="grid grid-cols-3 gap-3">
                  {[
                    { label: 'Starter', icon: '🌱', active: true },
                    { label: 'Saver', icon: '💰', active: gamifiedStats.safetyMargin >= gamifiedStats.targetSafetyMargin && gamifiedStats.totalSpent > 0 },
                    { label: 'Steady', icon: '📅', active: gamifiedStats.streak >= 3 },
                    { label: 'Master', icon: '👑', active: gamifiedStats.level >= 5 },
                    { label: 'Hunter', icon: '🎯', active: gamifiedStats.totalIncome > 0 },
                    { label: 'Eagle', icon: '🦅', active: transactions?.length ? transactions.length > 20 : false },
                  ].map((badge, i) => (
                    <div key={i} className={cn(
                      "flex flex-col items-center justify-center p-3 rounded-xl border transition-all duration-500",
                      badge.active ? "bg-primary/5 border-primary/20 scale-100 soft-shadow" : "bg-muted/30 border-transparent grayscale opacity-40 scale-95"
                    )}>
                      <span className="text-2xl mb-1.5">{badge.icon}</span>
                      <span className="text-[9px] font-bold uppercase text-center w-full truncate px-0.5">{badge.label}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="soft-shadow border-none bg-card hover:shadow-xl transition-all duration-300">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-bold tracking-tight">Recent Quests</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border/50">
                  {transactions && transactions.length > 0 ? (
                    transactions.slice(0, 4).map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors gap-4">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-8 h-8 rounded-lg bg-accent/10 text-accent flex items-center justify-center font-bold text-[10px] uppercase border border-accent/20 shrink-0">
                            {(tx.category || '??').substring(0, 2)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold truncate leading-tight">{tx.description}</p>
                            <p className="text-[9px] text-muted-foreground truncate uppercase tracking-widest mt-0.5 font-medium">{tx.category || 'Misc'}</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className={cn(
                            "text-xs font-bold tabular-nums",
                            tx.amount < 0 ? "text-destructive" : "text-green-600"
                          )}>
                            {tx.amount < 0 ? '-' : '+'}₹{Math.abs(tx.amount || 0).toLocaleString('en-IN')}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-8 text-center text-muted-foreground">
                      <p className="text-[10px] font-bold uppercase tracking-widest opacity-20 mb-2">No activity recorded</p>
                      <p className="text-xs">Start your first financial quest today!</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
