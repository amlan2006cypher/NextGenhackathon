
"use client";

import { useMemo, useState, useEffect } from 'react';
import { TopNav } from '@/components/nav/top-nav';
import { SpendingSummary } from '@/components/dashboard/spending-summary';
import { AIInsights } from '@/components/dashboard/ai-insights';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { BUDGET_LIMITS } from '@/lib/mock-data';
import { Receipt, Wallet, ArrowUpRight, ArrowDownRight, TrendingUp, Loader2, Trophy, Target, Zap, Star } from 'lucide-react';
import { AddTransactionDialog } from '@/components/transactions/add-transaction-dialog';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';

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

  const gamifiedStats = useMemo(() => {
    if (!transactions) return { 
      totalSpent: 0, 
      totalIncome: 0, 
      totalBudget: 0, 
      budgetUsage: 0, 
      healthScore: 0,
      level: 1,
      xp: 0,
      streak: 0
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

    const totalBudget = Object.values(BUDGET_LIMITS).reduce((sum, limit) => sum + limit, 0);
    const budgetUsage = totalBudget > 0 ? (spent / totalBudget) * 100 : 0;
    
    const healthScore = Math.max(0, Math.min(100, 100 - (budgetUsage > 100 ? (budgetUsage - 100) * 2 : budgetUsage / 2)));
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
      streak: Math.min(7, Math.floor(transactions.length / 2))
    };
  }, [transactions]);

  if (isAuthLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-12">
      <TopNav />
      <main className="container mx-auto px-4 py-8 space-y-8 animate-in fade-in slide-in-from-top-2 duration-700">
        
        {/* Gamified Header Section */}
        <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6 bg-card p-6 rounded-2xl border shadow-sm">
          <div className="flex items-center gap-4">
            <div className="relative">
              <div className="w-20 h-20 rounded-2xl bg-primary/10 flex items-center justify-center border-2 border-primary/20">
                <Trophy className="h-10 w-10 text-primary" />
              </div>
              <div className="absolute -bottom-2 -right-2 bg-accent text-accent-foreground px-2 py-0.5 rounded-full text-xs font-bold shadow-lg border-2 border-background">
                Lvl {gamifiedStats.level}
              </div>
            </div>
            <div className="space-y-1">
              <h1 className="text-2xl font-bold tracking-tight">Finance Master Journey</h1>
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-muted-foreground">XP to Level {gamifiedStats.level + 1}</span>
                <div className="w-32 h-2 bg-secondary rounded-full overflow-hidden">
                  <div className="h-full bg-primary" style={{ width: `${gamifiedStats.xp}%` }} />
                </div>
                <span className="text-[10px] font-bold text-primary">{gamifiedStats.xp}%</span>
              </div>
              <div className="flex gap-2 pt-1">
                <Badge variant="secondary" className="bg-orange-100 text-orange-700 hover:bg-orange-100 border-none gap-1">
                  <Zap className="h-3 w-3 fill-current" /> {gamifiedStats.streak} Day Streak
                </Badge>
                <Badge variant="secondary" className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-none gap-1">
                  <Star className="h-3 w-3 fill-current" /> {transactions?.length || 0} Quests Done
                </Badge>
              </div>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-4 w-full lg:w-auto">
            <div className="flex flex-col items-center justify-center bg-primary/5 px-6 py-3 rounded-xl border border-primary/10 w-full sm:w-auto">
              <span className="text-[10px] font-bold uppercase tracking-widest text-primary/60">Health Score</span>
              <span className="text-3xl font-black text-primary">{Math.round(gamifiedStats.healthScore)}</span>
            </div>
            <AddTransactionDialog />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="shadow-sm border-none bg-primary text-primary-foreground group hover:scale-[1.02] transition-transform duration-300">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Monthly Outflow</CardTitle>
              <Receipt className="h-4 w-4 opacity-70 group-hover:rotate-12 transition-transform" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">₹{gamifiedStats.totalSpent.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
              <p className="text-xs opacity-80 mt-1 flex items-center">
                <TrendingUp className="h-3 w-3 mr-1" />
                Active spending phase
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-none hover:scale-[1.02] transition-transform duration-300">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Budget Goal</CardTitle>
              <Target className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-2xl font-bold">₹{gamifiedStats.totalBudget.toLocaleString('en-IN')}</div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground font-medium">
                  <span>Usage</span>
                  <span className={cn(gamifiedStats.budgetUsage > 90 ? "text-destructive font-bold" : "")}>
                    {gamifiedStats.budgetUsage.toFixed(1)}%
                  </span>
                </div>
                <Progress value={Math.min(100, gamifiedStats.budgetUsage)} className="h-1.5" />
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-none hover:scale-[1.02] transition-transform duration-300">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Safety Margin</CardTitle>
              <div className="p-1 bg-green-100 text-green-700 rounded-full">
                <ArrowDownRight className="h-3 w-3" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                ₹{Math.max(0, gamifiedStats.totalBudget - gamifiedStats.totalSpent).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
              <p className="text-[10px] text-muted-foreground mt-1 font-medium italic">
                {gamifiedStats.totalSpent < gamifiedStats.totalBudget ? "Bonus savings unlocked!" : "Overdraft danger!"}
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-none hover:scale-[1.02] transition-transform duration-300">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Earnings Power</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">₹{gamifiedStats.totalIncome.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
              <p className="text-[10px] text-muted-foreground mt-1 font-medium">
                Fuel for your goals.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {isDataLoading && !transactions ? (
              <div className="h-[400px] flex flex-col items-center justify-center bg-card rounded-lg border border-dashed gap-4">
                <Loader2 className="h-10 w-10 animate-spin text-primary/30" />
                <p className="text-sm text-muted-foreground font-medium uppercase tracking-widest">Scanning logs...</p>
              </div>
            ) : (
              <>
                <SpendingSummary transactions={transactions || []} />
                <AIInsights transactions={transactions || []} />
              </>
            )}
          </div>
          <div className="space-y-8">
            <Card className="shadow-sm border-none bg-card overflow-hidden">
              <CardHeader className="pb-3 border-b bg-muted/20">
                <CardTitle className="text-sm font-bold flex items-center gap-2">
                  <Star className="h-4 w-4 text-orange-400 fill-current" />
                  Unlocked Achievements
                </CardTitle>
              </CardHeader>
              <CardContent className="p-4">
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: 'Starter', icon: '🌱', active: true, desc: 'First transaction' },
                    { label: 'Saver', icon: '💰', active: gamifiedStats.totalSpent < gamifiedStats.totalBudget, desc: 'Under budget' },
                    { label: 'Steady', icon: '📅', active: gamifiedStats.streak >= 3, desc: '3 day streak' },
                    { label: 'Master', icon: '👑', active: gamifiedStats.level >= 5, desc: 'Reach Level 5' },
                    { label: 'Hunter', icon: '🎯', active: gamifiedStats.totalIncome > 0, desc: 'First income' },
                    { label: 'Eagle', icon: '🦅', active: transactions?.length ? transactions.length > 20 : false, desc: '20+ entries' },
                  ].map((badge, i) => (
                    <div key={i} className={cn(
                      "flex flex-col items-center justify-center p-2 rounded-xl border transition-all duration-300",
                      badge.active ? "bg-primary/5 border-primary/20 grayscale-0" : "bg-muted/30 border-transparent grayscale opacity-40"
                    )}>
                      <span className="text-2xl mb-1">{badge.icon}</span>
                      <span className="text-[8px] font-black uppercase text-center">{badge.label}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="shadow-sm border-none bg-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-bold tracking-tight">Quest Log</CardTitle>
                <CardDescription className="text-xs">Recent transaction history</CardDescription>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border/50">
                  {(transactions || []).slice(0, 6).map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors duration-200 gap-4">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center font-bold text-xs uppercase border border-accent/20 shrink-0">
                          {(tx.category || '??').substring(0, 2)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold truncate text-foreground leading-tight">{tx.description}</p>
                          <p className="text-[10px] text-muted-foreground truncate uppercase tracking-wider">{tx.category || 'Miscellaneous'}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0 flex flex-col items-end">
                        <p className={cn(
                          "text-sm font-bold tabular-nums",
                          tx.amount < 0 ? "text-destructive" : "text-green-600"
                        )}>
                          {tx.amount < 0 ? '-' : '+'}₹{Math.abs(tx.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </p>
                        <p className="text-[9px] text-muted-foreground mt-0.5 font-medium">
                          {mounted ? new Date(tx.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                  {(!transactions || transactions.length === 0) && !isDataLoading && (
                    <div className="py-16 px-6 text-center text-muted-foreground flex flex-col items-center gap-3">
                      <div className="w-12 h-12 rounded-full bg-muted/30 flex items-center justify-center mb-1">
                        <Receipt className="h-6 w-6 opacity-40" />
                      </div>
                      <div className="space-y-1">
                        <p className="font-bold text-sm text-foreground">Your Quest Log is Empty</p>
                        <p className="text-xs leading-relaxed max-w-[200px] mx-auto opacity-70">
                          Add your first transaction to start tracking your spending and earning XP rewards.
                        </p>
                      </div>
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
