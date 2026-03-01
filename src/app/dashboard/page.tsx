
"use client";

import { useMemo } from 'react';
import Link from 'next/link';
import { TopNav } from '@/components/nav/top-nav';
import { SpendingSummary } from '@/components/dashboard/spending-summary';
import { MonthlyTrendChart } from '@/components/dashboard/monthly-trend-chart';
import { DailySpendingChart } from '@/components/dashboard/daily-spending-chart';
import { AIInsights } from '@/components/dashboard/ai-insights';
import { SavingsGauge } from '@/components/dashboard/savings-gauge';
import { SmartInsights } from '@/components/dashboard/smart-insights';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Button } from '@/components/ui/button';
import { Loader2, ShieldCheck, Activity, ArrowUpCircle, ArrowDownCircle, Flame, AlertTriangle, Target, ArrowRight } from 'lucide-react';
import { AddTransactionDialog } from '@/components/transactions/add-transaction-dialog';
import { EditGoalsDialog } from '@/components/dashboard/edit-goals-dialog';
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { CountUp } from '@/components/ui/count-up';
import { format, parseISO, subDays, isSameMonth } from 'date-fns';

export default function Dashboard() {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const db = useFirestore();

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

  const displayName = useMemo(() => {
    const rawName = user?.displayName || user?.email?.split('@')[0] || 'User';
    const firstName = rawName.split(' ')[0];
    return firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();
  }, [user]);

  const getFriendlyCategory = (category: string) => {
    const cat = (category || '').toLowerCase();
    if (cat.includes('food') || cat.includes('din')) return `${category} 🍔`;
    if (cat.includes('travel') || cat.includes('transp')) return `${category} 🚗`;
    if (cat.includes('shop')) return `${category} 🛍️`;
    if (cat.includes('grocer')) return `${category} 🛒`;
    if (cat.includes('util')) return `${category} ⚡`;
    if (cat.includes('rent') || cat.includes('mort')) return `${category} 🏠`;
    if (cat.includes('entert')) return `${category} 🎬`;
    if (cat.includes('health')) return `${category} 🏥`;
    if (cat.includes('educ')) return `${category} 🎓`;
    if (cat.includes('insur')) return `${category} 🛡️`;
    if (cat.includes('salary') || cat.includes('incom')) return `${category} 💰`;
    if (cat.includes('invest')) return `${category} 📈`;
    if (cat.includes('person')) return `${category} ✨`;
    if (cat.includes('pet')) return `${category} 🐾`;
    if (cat.includes('home')) return `${category} 🛠️`;
    if (cat.includes('subscr')) return `${category} 📺`;
    if (cat.includes('debt')) return `${category} 💳`;
    if (cat.includes('gift') || cat.includes('donat')) return `${category} 🎁`;
    return `${category} 📦`;
  };

  const getCategoryColor = (category: string) => {
    const cat = (category || 'Misc').toLowerCase();
    if (cat.includes('grocer')) return 'bg-emerald-50 text-emerald-900 border-emerald-200 dark:bg-emerald-900/20 dark:text-emerald-400';
    if (cat.includes('din') || cat.includes('food')) return 'bg-orange-50 text-orange-900 border-orange-200 dark:bg-orange-900/20 dark:text-orange-400';
    if (cat.includes('util')) return 'bg-blue-50 text-blue-900 border-blue-200 dark:bg-blue-900/20 dark:text-blue-400';
    if (cat.includes('rent') || cat.includes('mort')) return 'bg-indigo-50 text-indigo-900 border-indigo-200 dark:bg-indigo-900/20 dark:text-indigo-400';
    if (cat.includes('transp')) return 'bg-slate-50 text-slate-900 border-slate-200 dark:bg-slate-800 dark:text-slate-300';
    if (cat.includes('shop')) return 'bg-pink-50 text-pink-900 border-pink-200 dark:bg-pink-900/20 dark:text-pink-400';
    if (cat.includes('entert')) return 'bg-purple-50 text-purple-900 border-purple-200 dark:bg-purple-900/20 dark:text-purple-400';
    if (cat.includes('health')) return 'bg-rose-50 text-rose-900 border-rose-200 dark:bg-rose-900/20 dark:text-rose-400';
    return 'bg-muted/50 text-muted-foreground border-border';
  };

  const financialStats = useMemo(() => {
    if (!transactions) return { 
      totalSpent: 0, 
      totalIncome: 0, 
      totalBudget: 0, 
      safetyMargin: 0,
      targetSafetyMargin: 0,
      healthScore: 0,
      currentMonthSpent: 0
    };
    
    let currentMonthSpent = 0;
    let incomeFromTx = 0;
    const now = new Date();
    
    transactions.forEach(t => {
      const amount = t.amount || 0;
      const tDate = t.date ? (typeof t.date === 'string' ? parseISO(t.date) : t.date) : null;
      
      if (amount < 0) {
        if (tDate && isSameMonth(tDate, now)) {
          currentMonthSpent += Math.abs(amount);
        }
      } else {
        incomeFromTx += amount;
      }
    });

    // Use manual inflow if set, otherwise fallback to recorded income transactions
    const inflow = overview?.monthlyInflow || incomeFromTx;
    const totalBudget = overview?.globalMonthlyBudget || budgets?.reduce((sum, b) => sum + (b.budgetedAmount || 0), 0) || 0;
    const targetSafetyMargin = overview?.targetSafetyMargin || 0;
    
    // Safety Margin = Income - Current Month Expenses
    const safetyMargin = inflow - currentMonthSpent;
    
    const budgetUsage = totalBudget > 0 ? (currentMonthSpent / totalBudget) * 100 : 0;
    let healthScore = Math.max(0, Math.min(100, 100 - (budgetUsage > 100 ? (budgetUsage - 100) * 2 : budgetUsage / 2)));

    return { 
      totalSpent: currentMonthSpent, 
      totalIncome: inflow, 
      totalBudget, 
      safetyMargin,
      targetSafetyMargin,
      healthScore,
      currentMonthSpent
    };
  }, [transactions, budgets, overview]);

  const savingsStreak = useMemo(() => {
    if (!transactions || !overview?.globalMonthlyBudget) return 0;
    
    const dailyLimit = (overview.globalMonthlyBudget) / 30;
    const dailyExpenses: Record<string, number> = {};
    
    transactions.forEach(t => {
      if (t.amount < 0 && t.date) {
        const dStr = typeof t.date === 'string' ? t.date.split('T')[0] : format(t.date, 'yyyy-MM-dd');
        dailyExpenses[dStr] = (dailyExpenses[dStr] || 0) + Math.abs(t.amount);
      }
    });

    let streak = 0;
    const today = new Date();
    
    for (let i = 0; i < 365; i++) {
      const checkDate = subDays(today, i);
      const dStr = format(checkDate, 'yyyy-MM-dd');
      const spent = dailyExpenses[dStr] || 0;
      
      if (spent <= dailyLimit) {
        streak++;
      } else {
        if (i === 0) return 0;
        break;
      }
    }
    return streak;
  }, [transactions, overview]);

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
      <main className="container mx-auto px-4 py-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
        
        {/* Header Greeting & Savings Streak */}
        <div className="flex flex-row items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-black tracking-tight text-primary">
              Hello, {displayName}
            </h1>
            <p className="text-muted-foreground text-[13px] font-medium">
              Your financial terminal is live.
            </p>
          </div>

          <div className="bg-white/80 dark:bg-card/80 backdrop-blur-md border border-primary/10 px-4 py-2 rounded-2xl flex items-center gap-3 soft-shadow">
            <div className="w-8 h-8 rounded-full bg-orange-500/10 flex items-center justify-center shrink-0">
              <Flame className="h-4 w-4 text-orange-500" />
            </div>
            <div className="flex flex-col">
              <span className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Savings Streak</span>
              <span className="text-sm font-black tracking-tight text-foreground">
                <CountUp end={savingsStreak} duration={800} suffix=" DAYS" />
              </span>
            </div>
          </div>
        </div>

        {/* Red Overspending Alert */}
        {financialStats.currentMonthSpent > 10000 && (
          <div className="bg-rose-600 text-white rounded-[2rem] p-6 flex items-center gap-4 soft-shadow animate-in slide-in-from-top-4 duration-500">
            <div className="bg-white/20 p-3 rounded-2xl">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-black uppercase tracking-widest">Spending Alert</h3>
              <p className="text-xs font-medium opacity-90 leading-relaxed">
                Warning: Your monthly outflow has crossed the ₹10,000 threshold. Current: ₹{financialStats.currentMonthSpent.toLocaleString('en-IN')}
              </p>
            </div>
          </div>
        )}

        {/* Hero Section: Safety Margin */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-indigo-700 to-teal-500 text-primary-foreground rounded-[2.5rem] soft-shadow p-8 sm:p-12 transition-all duration-300">
          <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full -mr-20 -mt-20 blur-3xl pointer-events-none" />
          <div className="relative flex flex-col gap-10">
            <div className="space-y-3">
              <div className="flex items-center gap-2 opacity-90">
                <ShieldCheck className="h-5 w-5" />
                <span className="text-[11px] font-bold uppercase tracking-[0.2em]">Liquid Safety Margin</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-baseline gap-4">
                <span className="text-5xl sm:text-7xl font-black tracking-tighter">
                  ₹<CountUp end={financialStats.safetyMargin} duration={800} />
                </span>
                <Badge variant="secondary" className="bg-white/20 text-white border-none text-[10px] font-bold px-3 py-1 uppercase tracking-widest w-fit">
                  Capital Secure
                </Badge>
              </div>
            </div>

            <div className="flex flex-col lg:flex-row gap-8 lg:items-end justify-between">
              <div className="flex flex-wrap gap-6 sm:gap-12">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 opacity-70">
                    <ArrowUpCircle className="h-3.5 w-3.5 text-teal-200" />
                    <span className="text-[9px] font-bold uppercase tracking-widest">Monthly Inflow</span>
                  </div>
                  <p className="text-2xl font-bold">₹<CountUp end={financialStats.totalIncome} duration={800} /></p>
                </div>
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 opacity-70">
                    <ArrowDownCircle className="h-3.5 w-3.5 text-rose-200" />
                    <span className="text-[9px] font-bold uppercase tracking-widest">Monthly Outflow</span>
                  </div>
                  <p className="text-2xl font-bold">₹<CountUp end={financialStats.currentMonthSpent} duration={800} /></p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3 w-full lg:w-auto">
                <EditGoalsDialog triggerClassName="flex-1 bg-white/10 backdrop-blur-md text-white border-white/20 hover:bg-white/20 shadow-lg h-12 font-bold text-xs rounded-2xl px-6" />
                <AddTransactionDialog triggerClassName="flex-1 bg-white text-blue-600 border-none hover:bg-white/90 shadow-xl h-12 font-bold text-xs rounded-2xl px-6" />
              </div>
            </div>
          </div>
        </div>

        {/* Storytelling: Pulse Indicators */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 px-1">
            <Activity className="h-4 w-4 text-primary" />
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">Pulse Indicators</h2>
          </div>
          <SmartInsights transactions={transactions || []} />
        </section>

        {/* Progress & Health Gauges */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="soft-shadow border-none bg-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Budget Velocity</p>
                <Target className="h-4 w-4 text-primary" />
              </div>
              <div className="text-2xl font-black">₹<CountUp end={financialStats.totalBudget} duration={800} /></div>
              <div className="mt-6 space-y-2">
                <div className="flex justify-between text-[10px] font-bold uppercase text-muted-foreground">
                  <span>Usage</span>
                  <span>{financialStats.totalBudget > 0 ? Math.round((financialStats.currentMonthSpent / financialStats.totalBudget) * 100) : 0}%</span>
                </div>
                <Progress value={Math.min(100, financialStats.totalBudget > 0 ? (financialStats.currentMonthSpent / financialStats.totalBudget) * 100 : 0)} className="h-2" />
              </div>
            </CardContent>
          </Card>

          <SavingsGauge current={financialStats.safetyMargin} goal={financialStats.targetSafetyMargin} />

          <Card className="soft-shadow border-none bg-card">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Liquid Target</p>
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-black">₹<CountUp end={financialStats.targetSafetyMargin} duration={800} /></div>
              <p className="text-[10px] text-muted-foreground mt-4 uppercase font-bold tracking-tighter italic">Monthly survival buffer.</p>
            </CardContent>
          </Card>

          <Card className="soft-shadow border-none bg-primary text-primary-foreground">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">Health Index</p>
                <Activity className="h-4 w-4 opacity-70" />
              </div>
              <div className="text-4xl font-black"><CountUp end={Math.round(financialStats.healthScore)} duration={800} /></div>
              <p className="text-[10px] opacity-70 mt-4 uppercase font-bold tracking-[0.2em]">Efficiency Score</p>
            </CardContent>
          </Card>
        </div>

        {/* Detailed Analysis & Activity Log */}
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
            
            {/* Activity Log: Limited to 5 items with Eye-Catching View All */}
            <Card className="soft-shadow border-none overflow-hidden bg-card">
              <CardHeader className="p-6 border-b flex flex-row items-center justify-between">
                <CardTitle className="text-lg font-bold">Activity Log</CardTitle>
                <Button 
                  size="sm" 
                  asChild 
                  className="h-8 rounded-full bg-primary text-[10px] font-black uppercase tracking-widest text-primary-foreground hover:bg-primary/90 shadow-md transition-all active:scale-95 px-5"
                >
                  <Link href="/transactions" className="flex items-center gap-1.5">
                    View All <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y">
                  {transactions?.length ? (
                    transactions.slice(0, 5).map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between p-5 hover:bg-muted/30 transition-colors gap-4 group">
                        <div className="flex items-center gap-4 min-w-0 flex-1">
                          <div className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs uppercase border shrink-0 soft-shadow transition-transform group-hover:scale-105",
                            getCategoryColor(tx.category)
                          )}>
                            {(tx.category || '??').substring(0, 2)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold truncate group-hover:text-primary transition-colors">{tx.description}</p>
                            <p className="text-[10px] text-muted-foreground uppercase tracking-widest mt-1 font-medium">{getFriendlyCategory(tx.category || 'Misc')}</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className={cn("text-sm font-black tabular-nums", tx.amount < 0 ? "text-destructive" : "text-emerald-600")}>
                            {tx.amount < 0 ? '-' : '+'}₹{Math.abs(tx.amount || 0).toLocaleString('en-IN')}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-12 text-center text-muted-foreground italic text-xs">No activity recorded.</div>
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
