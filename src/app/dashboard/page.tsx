
"use client";

import { useMemo } from 'react';
import Link from 'next/link';
import { TopNav } from '@/components/nav/top-nav';
import { SpendingSummary } from '@/components/dashboard/spending-summary';
import { MonthlyTrendChart } from '@/components/dashboard/monthly-trend-chart';
import { DailySpendingChart } from '@/components/dashboard/daily-spending-chart';
import { SavingsGauge } from '@/components/dashboard/savings-gauge';
import { SmartInsights } from '@/components/dashboard/smart-insights';
import { DailyChallenge } from '@/components/dashboard/daily-challenge';
import { LifestyleInsights } from '@/components/dashboard/lifestyle-insights';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Loader2, ShieldCheck, Activity, ArrowDownCircle, AlertTriangle, Target, ArrowRight, Zap, TrendingUp, Wallet, ArrowUpCircle } from 'lucide-react';
import { AddTransactionDialog } from '@/components/transactions/add-transaction-dialog';
import { EditGoalsDialog } from '@/components/dashboard/edit-goals-dialog';
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { CountUp } from '@/components/ui/count-up';
import { format, parseISO, isSameMonth, getDaysInMonth, getDate } from 'date-fns';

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

  const stats = useMemo(() => {
    if (!transactions) return { 
      currentMonthSpent: 0,
      monthlyInflow: 0,
      monthlyBudget: 0,
      idealSaving: 0,
      actualSaving: 0,
      dailyLimit: 0
    };
    
    let currentMonthSpent = 0;
    let currentMonthInflow = 0;
    const now = new Date();
    
    transactions.forEach(t => {
      const amount = t.amount || 0;
      const tDate = t.date ? (typeof t.date === 'string' ? parseISO(t.date) : t.date) : null;
      if (tDate && isSameMonth(tDate, now)) {
        if (amount < 0) {
          currentMonthSpent += Math.abs(amount);
        } else {
          currentMonthInflow += amount;
        }
      }
    });

    const targetInflow = overview?.monthlyInflow || 0;
    const budget = overview?.globalMonthlyBudget || 0;
    
    // If no income transactions recorded, fallback to target inflow for planning
    const displayInflow = currentMonthInflow > 0 ? currentMonthInflow : targetInflow;
    const idealSaving = targetInflow - budget;
    const actualSaving = currentMonthInflow - currentMonthSpent;
    
    // Corrective Daily Limit Formula
    const totalDaysInMonth = getDaysInMonth(now);
    const currentDay = getDate(now);
    const remainingDays = totalDaysInMonth - currentDay + 1;
    const remainingBudget = budget - currentMonthSpent;
    const dailyLimit = remainingDays > 0 ? Math.max(0, remainingBudget / remainingDays) : 0;

    return { 
      currentMonthSpent, 
      monthlyInflow: displayInflow, 
      actualInflow: currentMonthInflow,
      monthlyBudget: budget, 
      idealSaving,
      actualSaving,
      dailyLimit
    };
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
        
        {/* Header Greeting */}
        <div className="flex flex-row items-center justify-between gap-4">
          <div className="space-y-1">
            <h1 className="text-3xl font-black tracking-tight text-primary">
              Hello, {displayName}
            </h1>
            <p className="text-muted-foreground text-[13px] font-medium">
              Financial terminal active.
            </p>
          </div>
        </div>

        {/* Overspending Alert */}
        {stats.currentMonthSpent > (overview?.globalMonthlyBudget || 10000) && (
          <div className="bg-rose-600 text-white rounded-[2rem] p-6 flex items-center gap-4 soft-shadow animate-in zoom-in-95 duration-500">
            <div className="bg-white/20 p-3 rounded-2xl">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <div className="flex-1">
              <h3 className="text-sm font-black uppercase tracking-widest">Spending Alert</h3>
              <p className="text-xs font-medium opacity-90 leading-relaxed">
                Warning: Your monthly outflow has crossed your budget threshold. Current: ₹{stats.currentMonthSpent.toLocaleString('en-IN')}
              </p>
            </div>
          </div>
        )}

        {/* Hero Section: Budget Remaining Focused */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-indigo-700 to-teal-500 text-primary-foreground rounded-[2.5rem] soft-shadow p-8 sm:p-12">
          <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full -mr-20 -mt-20 blur-3xl pointer-events-none" />
          <div className="relative flex flex-col gap-10">
            <div className="space-y-4">
              <div className="flex items-center gap-2 opacity-90">
                <Target className="h-5 w-5" />
                <span className="text-[11px] font-bold uppercase tracking-[0.2em]">Budget Remaining</span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-baseline gap-4">
                <span className="text-5xl sm:text-7xl font-black tracking-tighter">
                  ₹<CountUp end={stats.monthlyBudget - stats.currentMonthSpent} duration={800} />
                </span>
                <Badge variant="secondary" className="bg-white/20 text-white border-none text-[10px] font-bold px-3 py-1 uppercase tracking-widest w-fit">
                  Budget Active
                </Badge>
              </div>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 opacity-70">
                  <ArrowUpCircle className="h-3.5 w-3.5 text-emerald-300" />
                  <span className="text-[9px] font-bold uppercase tracking-widest">Monthly Inflow</span>
                </div>
                <p className="text-xl font-bold">₹<CountUp end={stats.actualInflow || stats.monthlyInflow} duration={800} /></p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 opacity-70">
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span className="text-[9px] font-bold uppercase tracking-widest">Ideal Saving</span>
                </div>
                <p className="text-xl font-bold">₹<CountUp end={stats.idealSaving} duration={800} /></p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 opacity-70 text-rose-200">
                  <ArrowDownCircle className="h-3.5 w-3.5" />
                  <span className="text-[9px] font-bold uppercase tracking-widest">Monthly Outflow</span>
                </div>
                <p className="text-xl font-bold">₹<CountUp end={stats.currentMonthSpent} duration={800} /></p>
              </div>
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 opacity-70 text-teal-200">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span className="text-[9px] font-bold uppercase tracking-widest">Actual Savings</span>
                </div>
                <p className="text-xl font-bold">₹<CountUp end={stats.actualSaving} duration={800} /></p>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-4">
              <EditGoalsDialog triggerClassName="flex-1 bg-white/10 backdrop-blur-md text-white border-white/20 hover:bg-white/20 shadow-lg h-12 font-bold text-xs rounded-2xl px-6" />
              <AddTransactionDialog triggerClassName="flex-1 bg-white text-blue-600 border-none hover:bg-white/90 shadow-xl h-12 font-bold text-xs rounded-2xl px-6" />
            </div>
          </div>
        </div>

        {/* Challenge Section */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-1">
            <DailyChallenge dailyLimit={stats.dailyLimit} recentTransactions={transactions || []} />
          </div>
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2 px-1">
              <Zap className="h-4 w-4 text-primary" />
              <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">Smart Insights</h2>
            </div>
            <SmartInsights transactions={transactions || []} />
          </div>
        </section>

        {/* AI Lifestyle & Trend Insights */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 px-1">
            <Zap className="h-4 w-4 text-accent" />
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">AI Insights: Spending Trend Insights</h2>
          </div>
          <LifestyleInsights transactions={transactions || []} />
        </section>

        {/* Daily Spending Zone */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 px-1">
            <Activity className="h-4 w-4 text-primary" />
            <h2 className="text-xs font-bold uppercase tracking-[0.2em] text-muted-foreground">Daily Spending Zone</h2>
          </div>
          <DailySpendingChart transactions={transactions || []} />
        </section>

        {/* Distribution & Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <SpendingSummary transactions={transactions || []} />
              <MonthlyTrendChart transactions={transactions || []} />
            </div>
          </div>
          
          <div className="space-y-8">
            <SavingsGauge current={stats.currentMonthSpent} goal={stats.monthlyBudget} />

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
                      <div key={tx.id} className="flex items-center justify-between p-5 hover:bg-muted/30 transition-colors gap-4">
                        <div className="flex items-center gap-4 min-w-0 flex-1">
                          <div className={cn(
                            "w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs uppercase border shrink-0 soft-shadow",
                            getCategoryColor(tx.category || 'Misc')
                          )}>
                            {getCategoryEmoji(tx.category || 'Misc')}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="text-sm font-bold truncate">{tx.description}</p>
                            <p className="text-[10px] text-muted-foreground uppercase tracking-widest mt-1 font-medium">
                              {getFriendlyCategory(tx.category || 'Misc')}
                            </p>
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

// Helper functions for category styling
function getFriendlyCategory(category: string) {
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
}

function getCategoryEmoji(category: string) {
  const cat = (category || '').toLowerCase();
  if (cat.includes('food') || cat.includes('din')) return '🍔';
  if (cat.includes('travel') || cat.includes('transp')) return '🚗';
  if (cat.includes('shop')) return '🛍️';
  if (cat.includes('grocer')) return '🛒';
  if (cat.includes('util')) return '⚡';
  if (cat.includes('rent') || cat.includes('mort')) return '🏠';
  if (cat.includes('entert')) return '🎬';
  if (cat.includes('health')) return '🏥';
  if (cat.includes('educ')) return '🎓';
  if (cat.includes('insur')) return '🛡️';
  if (cat.includes('salary') || cat.includes('incom')) return '💰';
  if (cat.includes('invest')) return '📈';
  if (cat.includes('person')) return '✨';
  if (cat.includes('pet')) return '🐾';
  if (cat.includes('home')) return '🛠️';
  if (cat.includes('subscr')) return '📺';
  if (cat.includes('debt')) return '💳';
  if (cat.includes('gift') || cat.includes('donat')) return '🎁';
  return '📦';
}

function getCategoryColor(category: string) {
  const cat = (category || 'Misc').toLowerCase();
  if (cat.includes('grocer')) return 'bg-emerald-100 text-emerald-900 border-emerald-300 dark:bg-emerald-900/40 dark:text-emerald-300';
  if (cat.includes('din') || cat.includes('food')) return 'bg-orange-100 text-orange-900 border-orange-300 dark:bg-orange-900/40 dark:text-orange-300';
  if (cat.includes('util')) return 'bg-blue-100 text-blue-900 border-blue-300 dark:bg-blue-900/40 dark:text-blue-300';
  if (cat.includes('rent') || cat.includes('mort')) return 'bg-indigo-100 text-indigo-900 border-indigo-300 dark:bg-indigo-900/40 dark:text-indigo-300';
  if (cat.includes('transp')) return 'bg-slate-100 text-slate-900 border-slate-300 dark:bg-sidebar-accent dark:text-slate-200';
  if (cat.includes('shop')) return 'bg-pink-100 text-pink-900 border-pink-300 dark:bg-pink-900/40 dark:text-pink-300';
  if (cat.includes('entert')) return 'bg-purple-100 text-purple-900 border-purple-300 dark:bg-purple-900/40 dark:text-purple-300';
  if (cat.includes('health')) return 'bg-rose-100 text-rose-900 border-rose-300 dark:bg-rose-900/40 dark:text-rose-300';
  return 'bg-muted text-muted-foreground border-border';
}
