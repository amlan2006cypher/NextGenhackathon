
"use client";

import { useMemo, useState, useEffect } from 'react';
import { TopNav } from '@/components/nav/top-nav';
import { SpendingSummary } from '@/components/dashboard/spending-summary';
import { MonthlyTrendChart } from '@/components/dashboard/monthly-trend-chart';
import { DailySpendingChart } from '@/components/dashboard/daily-spending-chart';
import { LifestyleInsights } from '@/components/dashboard/lifestyle-insights';
import { SmartInsights } from '@/components/dashboard/smart-insights';
import { SavingsGauge } from '@/components/dashboard/savings-gauge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Receipt, TrendingUp, Loader2, Target, Zap, ShieldCheck, ArrowUpRight, ArrowDownRight, Wallet, Activity } from 'lucide-react';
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
    return rawName.toLowerCase().split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');
  }, [user]);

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
    <div className="min-h-screen bg-background pb-12 subtle-gradient">
      <TopNav />
      <main className="container mx-auto px-4 py-6 sm:py-8 space-y-6 sm:space-y-8 animate-in fade-in duration-300">
        
        {/* Personalized Greeting Section */}
        <div className="space-y-1">
          <h1 className="text-3xl font-bold tracking-tight text-foreground">
            Hello, {displayName}
          </h1>
          <p className="text-muted-foreground text-sm font-medium">
            Here&apos;s your financial overview today.
          </p>
        </div>

        {/* Hero Savings Panel */}
        <div className="relative overflow-hidden bg-gradient-to-br from-primary via-indigo-600 to-accent text-primary-foreground rounded-2xl sm:rounded-3xl shadow-xl transition-all duration-300 p-6 sm:p-8">
          <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full -mr-16 -mt-16 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-teal-400/10 rounded-full -ml-8 -mb-8 blur-2xl pointer-events-none" />
          
          <div className="relative flex flex-col gap-6">
            <div className="space-y-1">
              <div className="flex items-center gap-2 opacity-90">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="text-[10px] font-bold uppercase tracking-widest">Monthly Safety Margin</span>
              </div>
              <div className="flex items-baseline gap-3">
                <span className="text-4xl sm:text-6xl font-black tracking-tighter">
                  ₹<CountUp end={financialStats.safetyMargin} />
                </span>
                <Badge variant="secondary" className="bg-white/20 text-white border-none text-[10px] font-bold px-2 py-0.5">
                  {financialStats.safetyMargin >= financialStats.targetSafetyMargin ? 'Healthy' : 'Below Target'}
                </Badge>
              </div>
              <p className="text-xs opacity-80 font-medium max-w-sm">
                Remaining liquidity from your ₹{financialStats.totalBudget.toLocaleString('en-IN')} limit.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="flex flex-col justify-center bg-white/10 backdrop-blur-md p-3.5 rounded-xl border border-white/10 soft-shadow group hover:bg-white/15 transition-all">
                <div className="flex items-center gap-2 mb-1">
                  <div className="p-1 bg-accent/20 rounded-md">
                    <ArrowUpRight className="h-2.5 w-2.5 text-accent" />
                  </div>
                  <span className="text-[9px] font-bold uppercase tracking-widest opacity-80">Income</span>
                </div>
                <span className="text-lg font-bold tabular-nums">
                  ₹<CountUp end={financialStats.totalIncome} />
                </span>
              </div>

              <div className="flex flex-col justify-center bg-white/10 backdrop-blur-md p-3.5 rounded-xl border border-white/10 soft-shadow group hover:bg-white/15 transition-all">
                <div className="flex items-center gap-2 mb-1">
                  <div className="p-1 bg-rose-400/20 rounded-md">
                    <ArrowDownRight className="h-2.5 w-2.5 text-rose-300" />
                  </div>
                  <span className="text-[9px] font-bold uppercase tracking-widest opacity-80">Expenses</span>
                </div>
                <span className="text-lg font-bold tabular-nums">
                  ₹<CountUp end={financialStats.totalSpent} />
                </span>
              </div>
              
              <div className="lg:col-span-2 flex items-center gap-2">
                <EditGoalsDialog triggerClassName="flex-1 bg-white text-primary border-none hover:bg-white/90 soft-shadow h-10 font-bold text-[11px]" />
                <AddTransactionDialog triggerClassName="flex-1 bg-white text-primary border-none hover:bg-white/90 soft-shadow h-10 font-bold text-[11px]" />
              </div>
            </div>
          </div>
        </div>

        {/* Smart Indicators Section */}
        <section className="space-y-4">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-primary" />
            <h2 className="text-sm font-bold uppercase tracking-widest text-muted-foreground">Financial Flow Indicators</h2>
          </div>
          <SmartInsights transactions={transactions || []} />
        </section>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="soft-shadow border-none bg-card hover:translate-y-[-2px] transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Budget Usage</p>
                <Target className="h-4 w-4 text-primary" />
              </div>
              <div className="text-3xl font-bold">
                ₹<CountUp end={financialStats.totalBudget} />
              </div>
              <div className="mt-4 space-y-2">
                <div className="flex justify-between text-[10px] font-bold uppercase text-muted-foreground">
                  <span>Usage Percentage</span>
                  <span className={cn(financialStats.totalSpent / financialStats.totalBudget > 0.9 ? "text-destructive" : "text-primary")}>
                    {financialStats.totalBudget > 0 ? Math.round((financialStats.totalSpent / financialStats.totalBudget) * 100) : 0}%
                  </span>
                </div>
                <Progress value={Math.min(100, financialStats.totalBudget > 0 ? (financialStats.totalSpent / financialStats.totalBudget) * 100 : 0)} className="h-2" />
              </div>
            </CardContent>
          </Card>

          <SavingsGauge current={financialStats.safetyMargin} goal={financialStats.targetSafetyMargin} />

          <Card className="soft-shadow border-none bg-card hover:translate-y-[-2px] transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Savings Target</p>
                <ShieldCheck className="h-4 w-4 text-green-500" />
              </div>
              <div className="text-3xl font-bold">
                ₹<CountUp end={financialStats.targetSafetyMargin} />
              </div>
              <p className="text-[10px] text-muted-foreground mt-2 uppercase font-bold tracking-tighter">
                Your monthly target for liquid savings.
              </p>
            </CardContent>
          </Card>

          <Card className="soft-shadow border-none bg-primary text-primary-foreground hover:translate-y-[-2px] transition-all duration-300">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-4">
                <p className="text-xs font-bold uppercase tracking-wider opacity-80">Health Score</p>
                <Activity className="h-4 w-4 opacity-70" />
              </div>
              <div className="text-4xl font-black">
                <CountUp end={Math.round(financialStats.healthScore)} />
              </div>
              <p className="text-[10px] opacity-70 mt-2 uppercase font-bold tracking-widest">
                Overall Financial Health
              </p>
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
            <LifestyleInsights transactions={transactions || []} />
            
            <Card className="soft-shadow border-none bg-card transition-all duration-300">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg font-bold tracking-tight">Recent Transactions</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border/50">
                  {transactions && transactions.length > 0 ? (
                    transactions.slice(0, 5).map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors gap-4">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="w-8 h-8 rounded-lg bg-accent/10 text-accent flex items-center justify-center font-bold text-[10px] uppercase border border-accent/20 shrink-0">
                            {(tx.category || '??').substring(0, 2)}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-xs font-semibold truncate leading-tight">{tx.description}</p>
                            <p className="text-[9px] text-muted-foreground truncate uppercase tracking-widest mt-0.5 font-medium">{tx.category || 'Uncategorized'}</p>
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
                      <p className="text-[10px] font-bold uppercase tracking-widest opacity-20 mb-2">No active records</p>
                      <p className="text-xs">Add transactions to see analysis.</p>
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
