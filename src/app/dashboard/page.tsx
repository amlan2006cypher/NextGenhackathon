
"use client";

import { useMemo, useState, useEffect } from 'react';
import { TopNav } from '@/components/nav/top-nav';
import { SpendingSummary } from '@/components/dashboard/spending-summary';
import { AIInsights } from '@/components/dashboard/ai-insights';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Receipt, ArrowDownRight, TrendingUp, Loader2, Trophy, Target, Zap, Star } from 'lucide-react';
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

  const budgetsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return collection(db, 'users', user.uid, 'budgets');
  }, [db, user]);

  const { data: budgets } = useCollection(budgetsQuery);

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

    // Dynamic budget calculation from Firestore
    const totalBudget = budgets?.reduce((sum, b) => sum + (b.budgetedAmount || 0), 0) || 0;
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
  }, [transactions, budgets]);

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
      <main className="container mx-auto px-4 py-6 sm:py-8 space-y-8 animate-in fade-in duration-700">
        
        {/* Hero Section */}
        <div className="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-6 bg-card p-6 rounded-2xl border shadow-sm">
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
                <Badge variant="secondary" className="bg-orange-100 text-orange-700 border-none gap-1 py-0.5 text-[10px]">
                  <Zap className="h-3 w-3 fill-current" /> {gamifiedStats.streak} Day Streak
                </Badge>
                <Badge variant="secondary" className="bg-blue-100 text-blue-700 border-none gap-1 py-0.5 text-[10px]">
                  <Star className="h-3 w-3 fill-current" /> {transactions?.length || 0} Quests Completed
                </Badge>
              </div>
            </div>
          </div>
          
          <div className="flex flex-col sm:flex-row items-center gap-4">
            <div className="flex flex-col items-center justify-center bg-primary/5 px-6 py-3 rounded-xl border border-primary/10 min-w-[120px]">
              <span className="text-[10px] font-bold uppercase tracking-widest text-primary/60">Health Score</span>
              <span className="text-3xl font-black text-primary">{Math.round(gamifiedStats.healthScore)}</span>
            </div>
            <AddTransactionDialog />
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="shadow-sm border-none bg-primary text-primary-foreground">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold uppercase tracking-wider opacity-80">Monthly Outflow</p>
                <Receipt className="h-4 w-4 opacity-70" />
              </div>
              <div className="text-2xl font-bold">₹{gamifiedStats.totalSpent.toLocaleString('en-IN')}</div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-none bg-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Budget Goal</p>
                <Target className="h-4 w-4 text-primary" />
              </div>
              <div className="text-2xl font-bold">₹{gamifiedStats.totalBudget.toLocaleString('en-IN')}</div>
              <div className="mt-4 space-y-1.5">
                <div className="flex justify-between text-[10px] font-bold uppercase text-muted-foreground">
                  <span>Usage</span>
                  <span className={cn(gamifiedStats.budgetUsage > 90 ? "text-destructive" : "text-primary")}>
                    {gamifiedStats.budgetUsage.toFixed(1)}%
                  </span>
                </div>
                <Progress value={Math.min(100, gamifiedStats.budgetUsage)} className="h-1.5" />
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-none bg-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Safety Margin</p>
                <ArrowDownRight className="h-4 w-4 text-green-500" />
              </div>
              <div className="text-2xl font-bold text-green-600">
                ₹{Math.max(0, gamifiedStats.totalBudget - gamifiedStats.totalSpent).toLocaleString('en-IN')}
              </div>
              <p className="text-[10px] text-muted-foreground mt-2 font-medium italic">
                {gamifiedStats.totalSpent < gamifiedStats.totalBudget ? "Bonus savings unlocked!" : "Budget exceeded!"}
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-none bg-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Earnings Power</p>
                <TrendingUp className="h-4 w-4 text-green-500" />
              </div>
              <div className="text-2xl font-bold text-green-600">₹{gamifiedStats.totalIncome.toLocaleString('en-IN')}</div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          
          {/* Left Column: Visualizations and Insights */}
          <div className="lg:col-span-2 space-y-8">
            {isDataLoading && !transactions ? (
              <div className="h-[400px] flex flex-col items-center justify-center bg-card rounded-2xl border border-dashed gap-4">
                <Loader2 className="h-8 w-8 animate-spin text-primary/30" />
                <p className="text-xs text-muted-foreground font-bold uppercase tracking-widest">Scanning logs...</p>
              </div>
            ) : (
              <>
                <SpendingSummary transactions={transactions || []} />
                <AIInsights transactions={transactions || []} />
              </>
            )}
          </div>

          {/* Right Column: Achievements and Recent Activity */}
          <div className="flex flex-col gap-8">
            
            {/* Achievements Card */}
            <Card className="shadow-sm border-none bg-card overflow-hidden">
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
                    { label: 'Saver', icon: '💰', active: gamifiedStats.totalSpent < gamifiedStats.totalBudget && gamifiedStats.totalSpent > 0 },
                    { label: 'Steady', icon: '📅', active: gamifiedStats.streak >= 3 },
                    { label: 'Master', icon: '👑', active: gamifiedStats.level >= 5 },
                    { label: 'Hunter', icon: '🎯', active: gamifiedStats.totalIncome > 0 },
                    { label: 'Eagle', icon: '🦅', active: transactions?.length ? transactions.length > 20 : false },
                  ].map((badge, i) => (
                    <div key={i} className={cn(
                      "flex flex-col items-center justify-center p-3 rounded-xl border transition-all duration-500",
                      badge.active ? "bg-primary/5 border-primary/20 scale-100" : "bg-muted/30 border-transparent grayscale opacity-40 scale-95"
                    )}>
                      <span className="text-2xl mb-1.5">{badge.icon}</span>
                      <span className="text-[9px] font-bold uppercase text-center w-full truncate px-0.5">{badge.label}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Recent Activity (Quest Log) */}
            <Card className="shadow-sm border-none bg-card flex flex-col min-h-[400px]">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-bold tracking-tight">Recent Quests</CardTitle>
                <CardDescription className="text-xs">Your latest financial activity</CardDescription>
              </CardHeader>
              <CardContent className="p-0 flex-1 flex flex-col">
                <div className="divide-y divide-border/50">
                  {(transactions || []).slice(0, 6).map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors gap-4">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center font-bold text-[11px] uppercase border border-accent/20 shrink-0">
                          {(tx.category || '??').substring(0, 2)}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold truncate leading-tight">{tx.description}</p>
                          <p className="text-[10px] text-muted-foreground truncate uppercase tracking-widest mt-0.5 font-medium">{tx.category || 'Misc'}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0 flex flex-col items-end">
                        <p className={cn(
                          "text-sm font-bold tabular-nums",
                          tx.amount < 0 ? "text-destructive" : "text-green-600"
                        )}>
                          {tx.amount < 0 ? '-' : '+'}₹{Math.abs(tx.amount || 0).toLocaleString('en-IN')}
                        </p>
                        <p className="text-[9px] text-muted-foreground mt-0.5 font-medium">
                          {mounted ? new Date(tx.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                  
                  {/* Empty State */}
                  {(!transactions || transactions.length === 0) && !isDataLoading && (
                    <div className="flex-1 flex flex-col items-center justify-center py-24 px-8 text-center animate-in fade-in zoom-in-95 duration-700">
                      <div className="w-16 h-16 bg-muted/50 rounded-full flex items-center justify-center mb-6 text-muted-foreground/30">
                        <Receipt className="h-8 w-8" />
                      </div>
                      <h3 className="font-bold text-base text-foreground">Quest Log is Empty</h3>
                      <p className="text-xs text-muted-foreground mt-2 max-w-[220px] leading-relaxed">
                        Start your first financial quest today. Your transactions will appear here as achievements!
                      </p>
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
