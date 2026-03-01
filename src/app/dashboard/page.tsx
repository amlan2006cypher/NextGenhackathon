"use client";

import { useMemo, useState, useEffect } from 'react';
import { TopNav } from '@/components/nav/top-nav';
import { SpendingSummary } from '@/components/dashboard/spending-summary';
import { MonthlyTrendChart } from '@/components/dashboard/monthly-trend-chart';
import { DailySpendingChart } from '@/components/dashboard/daily-spending-chart';
import { SmartInsights } from '@/components/dashboard/smart-insights';
import { AIInsights } from '@/components/dashboard/ai-insights';
import { SavingsGauge } from '@/components/dashboard/savings-gauge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Receipt, TrendingUp, Loader2, Target, ShieldCheck, Activity, Wallet, ArrowUpCircle, ArrowDownCircle } from 'lucide-react';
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

  const displayName = useMemo(() => {
    const rawName = user?.displayName || user?.email?.split('@')[0] || 'User';
    const firstName = rawName.split(' ')[0];
    return firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();
  }, [user]);

  const getCategoryColor = (category: string) => {
    const cat = (category || 'Misc').toLowerCase();
    if (cat.includes('grocer')) return 'bg-emerald-100 text-emerald-700 border-emerald-200';
    if (cat.includes('din') || cat.includes('food')) return 'bg-orange-100 text-orange-700 border-orange-200';
    if (cat.includes('util')) return 'bg-blue-100 text-blue-700 border-blue-200';
    if (cat.includes('rent') || cat.includes('mort')) return 'bg-indigo-100 text-indigo-700 border-indigo-200';
    if (cat.includes('transp')) return 'bg-slate-100 text-slate-700 border-slate-200';
    if (cat.includes('shop')) return 'bg-pink-100 text-pink-700 border-pink-200';
    if (cat.includes('entert')) return 'bg-purple-100 text-purple-700 border-purple-200';
    if (cat.includes('health')) return 'bg-rose-100 text-rose-700 border-rose-200';
    if (cat.includes('edu')) return 'bg-cyan-100 text-cyan-700 border-cyan-200';
    if (cat.includes('trav')) return 'bg-teal-100 text-teal-700 border-teal-200';
    if (cat.includes('insur')) return 'bg-amber-100 text-amber-700 border-amber-200';
    if (cat.includes('salary') || cat.includes('income')) return 'bg-lime-100 text-lime-700 border-lime-200';
    if (cat.includes('invest')) return 'bg-violet-100 text-violet-700 border-violet-200';
    if (cat.includes('subs')) return 'bg-sky-100 text-sky-700 border-sky-200';
    if (cat.includes('debt')) return 'bg-slate-200 text-slate-800 border-slate-300';
    if (cat.includes('gift')) return 'bg-fuchsia-100 text-fuchsia-700 border-fuchsia-200';
    if (cat.includes('pet')) return 'bg-yellow-100 text-yellow-700 border-yellow-200';
    if (cat.includes('home')) return 'bg-zinc-100 text-zinc-700 border-zinc-200';
    if (cat.includes('personal')) return 'bg-rose-50 text-rose-600 border-rose-100';
    return 'bg-muted text-muted-foreground border-border';
  };

  const financialStats = useMemo(() => {
    if (!transactions) return { 
      totalSpent: 0, 
      totalIncome: 0, 
      totalBudget: 0, 
      safetyMargin: 0,
      targetSafetyMargin: 0,
      healthScore: 0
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

    return { 
      totalSpent: spent, 
      totalIncome: income, 
      totalBudget, 
      safetyMargin,
      targetSafetyMargin,
      healthScore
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
    <div className="min-h-screen bg-background pb-12">
      <TopNav />
      <main className="container mx-auto px-4 py-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-300 ease-in-out">
        
        {/* Greeting */}
        <div className="space-y-1 animate-in fade-in slide-in-from-left-4 duration-300 ease-in-out delay-75">
          <h1 className="text-3xl font-black tracking-tight text-primary">
            Hello, {displayName}
          </h1>
          <p className="text-muted-foreground text-[13px] font-medium">
            Here's your financial overview today.
          </p>
        </div>

        {/* Hero Savings Panel - Indigo to Blue to Teal Gradient */}
        <div className="relative overflow-hidden bg-gradient-to-br from-indigo-600 via-blue-700 to-teal-500 text-primary-foreground rounded-[2.5rem] soft-shadow p-8 sm:p-12 transition-all duration-300 ease-in-out hover:shadow-2xl hover:scale-[1.005]">
          {/* Decorative fintech elements */}
          <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full -mr-20 -mt-20 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-64 h-64 bg-teal-300/10 rounded-full -ml-16 -mb-16 blur-2xl pointer-events-none" />
          
          <div className="relative flex flex-col gap-10">
            {/* Savings Hero Section */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 opacity-90">
                <ShieldCheck className="h-5 w-5" />
                <span className="text-[11px] font-bold uppercase tracking-[0.2em]">Current Safety Margin</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-baseline gap-4">
                <span className="text-5xl sm:text-7xl font-black tracking-tighter">
                  ₹<CountUp end={financialStats.safetyMargin} duration={500} />
                </span>
                <Badge variant="secondary" className="bg-white/20 text-white border-none text-[10px] font-bold px-3 py-1 uppercase tracking-widest w-fit">
                  {financialStats.safetyMargin >= (overview?.targetSafetyMargin || 0) ? 'Capital Secure' : 'Low Buffer'}
                </Badge>
              </div>
            </div>

            {/* Income & Expense Breakdown */}
            <div className="flex flex-col lg:flex-row gap-8 lg:items-end justify-between">
              <div className="flex flex-wrap gap-6 sm:gap-12">
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 opacity-70">
                    <ArrowUpCircle className="h-3.5 w-3.5 text-teal-200" />
                    <span className="text-[9px] font-bold uppercase tracking-widest">Monthly Inflow</span>
                  </div>
                  <p className="text-2xl font-bold">₹<CountUp end={financialStats.totalIncome} duration={500} /></p>
                </div>
                
                <div className="w-px h-10 bg-white/10 hidden sm:block self-center" />
                
                <div className="space-y-1">
                  <div className="flex items-center gap-1.5 opacity-70">
                    <ArrowDownCircle className="h-3.5 w-3.5 text-rose-200" />
                    <span className="text-[9px] font-bold uppercase tracking-widest">Monthly Outflow</span>
                  </div>
                  <p className="text-2xl font-bold">₹<CountUp end={financialStats.totalSpent} duration={500} /></p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap gap-3 w-full lg:w-auto">
                <EditGoalsDialog triggerClassName="flex-1 bg-white/10 backdrop-blur-md text-white border-white/20 hover:bg-white/20 shadow-lg h-12 font-bold text-xs rounded-2xl px-6 transition-all duration-300 ease-in-out" />
                <AddTransactionDialog triggerClassName="flex-1 bg-white text-blue-600 border-none hover:bg-white/90 shadow-xl h-12 font-bold text-xs rounded-2xl px-6 transition-all duration-300 ease-in-out" />
              </div>
            </div>
          </div>
        </div>

        {/* Pulse Indicators */}
        <section className="space-y-4 animate-in fade-in duration-300 delay-150">
          <div className="flex items-center gap-2 px-1">
            <Activity className="h-4 w-4 text-primary" />
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">Pulse Indicators</h2>
          </div>
          <SmartInsights transactions={transactions || []} />
        </section>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 animate-in fade-in duration-300 delay-200">
          <Card className="soft-shadow border-none bg-card hover:translate-y-[-2px] hover:shadow-lg transition-all duration-300 ease-in-out rounded-[1.5rem]">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Budget Velocity</p>
                <Target className="h-4 w-4 text-primary" />
              </div>
              <div className="text-2xl font-black">₹<CountUp end={financialStats.totalBudget} duration={500} /></div>
              <div className="mt-6 space-y-2">
                <div className="flex justify-between text-[10px] font-bold uppercase text-muted-foreground">
                  <span>Usage</span>
                  <span>{financialStats.totalBudget > 0 ? Math.round((financialStats.totalSpent / financialStats.totalBudget) * 100) : 0}%</span>
                </div>
                <Progress value={Math.min(100, financialStats.totalBudget > 0 ? (financialStats.totalSpent / financialStats.totalBudget) * 100 : 0)} className="h-2" />
              </div>
            </CardContent>
          </Card>

          <SavingsGauge current={financialStats.safetyMargin} goal={financialStats.targetSafetyMargin} />

          <Card className="soft-shadow border-none bg-card hover:translate-y-[-2px] hover:shadow-lg transition-all duration-300 ease-in-out rounded-[1.5rem]">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Liquid Target</p>
                <ShieldCheck className="h-4 w-4 text-emerald-500" />
              </div>
              <div className="text-2xl font-black">₹<CountUp end={financialStats.targetSafetyMargin} duration={500} /></div>
              <p className="text-[10px] text-muted-foreground mt-4 uppercase font-bold tracking-tighter italic">Monthly survival buffer.</p>
            </CardContent>
          </Card>

          <Card className="soft-shadow border-none bg-primary text-primary-foreground hover:translate-y-[-2px] hover:shadow-lg transition-all duration-300 ease-in-out rounded-[1.5rem]">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <p className="text-[10px] font-bold uppercase tracking-widest opacity-80">Health Index</p>
                <Activity className="h-4 w-4 opacity-70" />
              </div>
              <div className="text-4xl font-black"><CountUp end={Math.round(financialStats.healthScore)} duration={500} /></div>
              <p className="text-[10px] opacity-70 mt-4 uppercase font-bold tracking-[0.2em]">Efficiency Score</p>
            </CardContent>
          </Card>
        </div>

        {/* Charts & Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 animate-in fade-in duration-300 delay-300">
          <div className="lg:col-span-2 space-y-8">
            <DailySpendingChart transactions={transactions || []} />
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <SpendingSummary transactions={transactions || []} />
              <MonthlyTrendChart transactions={transactions || []} />
            </div>
          </div>
          
          <div className="space-y-8">
            {/* AI Insights Placeholder */}
            <AIInsights transactions={transactions || []} />

            {/* Activity Log */}
            <Card className="soft-shadow border-none bg-card rounded-[1.5rem] overflow-hidden transition-all duration-300 ease-in-out hover:shadow-lg">
              <CardHeader className="p-6 border-b border-border/10">
                <CardTitle className="text-lg font-bold">Activity Log</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border/50">
                  {transactions?.length ? (
                    transactions.slice(0, 10).map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between p-5 hover:bg-muted/30 transition-colors duration-200 gap-4 group">
                        <div className="flex items-center gap-4 min-w-0 flex-1">
                          <div className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs uppercase border shrink-0 soft-shadow transition-all duration-300 ease-in-out group-hover:scale-110",
                            getCategoryColor(tx.category)
                          )}>
                            {(tx.category || '??').substring(0, 2)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold truncate group-hover:text-primary transition-colors duration-200">{tx.description}</p>
                            <p className="text-[10px] text-muted-foreground uppercase tracking-widest mt-1 font-medium">{tx.category || 'Misc'}</p>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p className={cn("text-sm font-black tabular-nums transition-transform duration-200 group-hover:scale-105", tx.amount < 0 ? "text-destructive" : "text-emerald-600")}>
                            {tx.amount < 0 ? '-' : '+'}₹{Math.abs(tx.amount || 0).toLocaleString('en-IN')}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="p-12 text-center text-muted-foreground">
                      <p className="text-sm">No activity recorded.</p>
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
