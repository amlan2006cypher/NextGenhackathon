
"use client";

import { useMemo, useState, useEffect } from 'react';
import Link from 'next/link';
import { TopNav } from '@/components/nav/top-nav';
import { SpendingSummary } from '@/components/dashboard/spending-summary';
import { MonthlyTrendChart } from '@/components/dashboard/monthly-trend-chart';
import { DailySpendingChart } from '@/components/dashboard/daily-spending-chart';
import { SavingsGauge } from '@/components/dashboard/savings-gauge';
import { SmartInsights } from '@/components/dashboard/smart-insights';
import { DailyChallenge } from '@/components/dashboard/daily-challenge';
import { LifestyleInsights } from '@/components/dashboard/lifestyle-insights';
import { SpendingPrediction } from '@/components/dashboard/spending-prediction';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { 
  Loader2, 
  ShieldCheck, 
  Activity, 
  ArrowDownCircle, 
  AlertTriangle, 
  Target, 
  ArrowRight, 
  Zap, 
  TrendingUp, 
  Wallet, 
  ArrowUpCircle, 
  Flame, 
  Gamepad2, 
  Trophy,
  History 
} from 'lucide-react';
import { AddTransactionDialog } from '@/components/transactions/add-transaction-dialog';
import { EditGoalsDialog } from '@/components/dashboard/edit-goals-dialog';
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { Badge } from '@/components/ui/badge';
import { CountUp } from '@/components/ui/count-up';
import { format, parseISO, isSameMonth, getDaysInMonth, getDate, subMonths } from 'date-fns';

export default function Dashboard() {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const db = useFirestore();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const userRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);

  const { data: profile } = useDoc(userRef);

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
    if (!mounted || !user) return 'User';
    const rawName = user?.displayName || user?.email?.split('@')[0] || 'User';
    const firstName = rawName.split(' ')[0];
    return firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();
  }, [user, mounted]);

  const stats = useMemo(() => {
    if (!transactions) return { 
      currentMonthSpent: 0,
      currentMonthInflow: 0,
      monthlyBudget: 0,
      actualSaving: 0,
      previousSaving: 0,
      dailyLimit: 0
    };
    
    let currentMonthSpent = 0;
    let currentMonthInflow = 0;
    let previousMonthInflow = 0;
    let previousMonthSpent = 0;

    const now = new Date();
    const prevMonth = subMonths(now, 1);
    
    transactions.forEach(t => {
      const amount = t.amount || 0;
      const tDate = t.date ? (typeof t.date === 'string' ? parseISO(t.date) : t.date) : null;
      if (!tDate) return;

      if (isSameMonth(tDate, now)) {
        if (amount < 0) {
          currentMonthSpent += Math.abs(amount);
        } else {
          currentMonthInflow += amount;
        }
      } else if (isSameMonth(tDate, prevMonth)) {
        if (amount < 0) {
          previousMonthSpent += Math.abs(amount);
        } else {
          previousMonthInflow += amount;
        }
      }
    });

    const budget = overview?.globalMonthlyBudget || 0;
    const totalDaysInMonth = getDaysInMonth(now);
    const currentDay = getDate(now);
    const remainingDays = totalDaysInMonth - currentDay + 1;
    const remainingBudget = budget - currentMonthSpent;
    const dailyLimit = remainingDays > 0 ? Math.max(0, remainingBudget / remainingDays) : 0;

    return { 
      currentMonthSpent, 
      currentMonthInflow,
      monthlyBudget: budget, 
      actualSaving: currentMonthInflow - currentMonthSpent,
      previousSaving: previousMonthInflow - previousMonthSpent,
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
        
        {/* Header Greeting with Gamification Stats */}
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-1">
            <h1 className="text-3xl font-black tracking-tight text-primary">
              Hello, {displayName}
            </h1>
            <p className="text-muted-foreground text-[13px] font-medium">
              Financial terminal active.
            </p>
          </div>
          
          <div className="flex flex-wrap items-center gap-3">
            <Link href="/arcade">
              <div className="bg-orange-500 text-white rounded-2xl px-4 py-2 flex items-center gap-2 soft-shadow hover:scale-105 transition-transform cursor-pointer">
                <Flame className="h-5 w-5 fill-current" />
                <span className="font-black text-sm">{mounted ? (profile?.streakDays || 0) : 0} DAY STREAK</span>
              </div>
            </Link>
            <div className="bg-card rounded-2xl px-4 py-2 flex items-center gap-2 border soft-shadow">
              <Gamepad2 className="h-5 w-5 text-primary" />
              <span className="font-black text-sm text-muted-foreground uppercase tracking-widest">Level {mounted ? (profile?.level || 1) : 1}</span>
            </div>
          </div>
        </div>

        {/* Hero Section */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-700 via-indigo-700 to-teal-500 text-primary-foreground rounded-[2.5rem] soft-shadow p-8 sm:p-12">
          <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full -mr-20 -mt-20 blur-3xl pointer-events-none" />
          <div className="relative flex flex-col gap-12">
            <div className="flex flex-col lg:flex-row justify-between items-center gap-10">
              <div className="space-y-4 w-full lg:w-auto text-center lg:text-left">
                <div className="flex items-center justify-center lg:justify-start gap-2 opacity-90">
                  <Target className="h-5 w-5" />
                  <span className="text-[11px] font-bold uppercase tracking-[0.2em]">Budget Remaining</span>
                </div>
                <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4">
                  <span className="text-6xl sm:text-8xl font-black tracking-tighter">
                    ₹{mounted ? <CountUp end={stats.monthlyBudget - stats.currentMonthSpent} duration={800} /> : '0'}
                  </span>
                  <Badge variant="secondary" className="bg-white/20 text-white border-none text-[10px] font-black px-3 py-1 uppercase tracking-widest w-fit">
                    Budget Active
                  </Badge>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-2 xl:grid-cols-4 gap-8 w-full lg:w-auto">
                <div className="space-y-1 bg-white/5 p-4 rounded-2xl backdrop-blur-sm border border-white/10 min-w-[140px]">
                  <p className="text-[10px] font-black uppercase tracking-widest opacity-70">Monthly Inflow</p>
                  <p className="text-xl font-black">₹{mounted ? <CountUp end={stats.currentMonthInflow} duration={800} /> : '0'}</p>
                </div>
                <div className="space-y-1 bg-white/5 p-4 rounded-2xl backdrop-blur-sm border border-white/10 min-w-[140px]">
                  <p className="text-[10px] font-black uppercase tracking-widest opacity-70">Outflow</p>
                  <p className="text-xl font-black">₹{mounted ? <CountUp end={stats.currentMonthSpent} duration={800} /> : '0'}</p>
                </div>
                <div className="space-y-1 bg-white/5 p-4 rounded-2xl backdrop-blur-sm border border-white/10 min-w-[140px]">
                  <p className="text-[10px] font-black uppercase tracking-widest opacity-70">Actual Savings</p>
                  <p className={cn("text-xl font-black", stats.actualSaving >= 0 ? "text-emerald-300" : "text-rose-300")}>
                    ₹{mounted ? <CountUp end={Math.abs(stats.actualSaving)} duration={800} prefix={stats.actualSaving < 0 ? '-' : ''} /> : '0'}
                  </p>
                </div>
                <div className="space-y-1 bg-white/5 p-4 rounded-2xl backdrop-blur-sm border border-white/10 min-w-[140px]">
                  <p className="text-[10px] font-black uppercase tracking-widest opacity-70">Prev. Savings</p>
                  <p className="text-xl font-black opacity-80">₹{mounted ? <CountUp end={Math.abs(stats.previousSaving)} duration={800} prefix={stats.previousSaving < 0 ? '-' : ''} /> : '0'}</p>
                </div>
              </div>
            </div>

            <div className="flex flex-wrap gap-4 pt-4">
              <EditGoalsDialog triggerClassName="flex-1 bg-white/10 backdrop-blur-md text-white border-white/20 hover:bg-white/20 shadow-lg h-14 font-black text-xs rounded-2xl px-8" />
              <AddTransactionDialog triggerClassName="flex-1 bg-white text-blue-600 border-none hover:bg-white/90 shadow-xl h-14 font-black text-xs rounded-2xl px-8" />
            </div>
          </div>
        </div>

        {/* Prediction Section */}
        <SpendingPrediction transactions={transactions || []} />

        {/* Challenge Section */}
        <section className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <div className="lg:col-span-1">
            <DailyChallenge dailyLimit={stats.dailyLimit} recentTransactions={transactions || []} />
          </div>
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center gap-2 px-1">
              <Zap className="h-4 w-4 text-primary" />
              <h2 className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground">Smart Insights</h2>
            </div>
            <SmartInsights transactions={transactions || []} />
          </div>
        </section>

        {/* Arcade Link */}
        <section className="bg-indigo-600 rounded-[2.5rem] p-8 text-white flex flex-col md:flex-row items-center justify-between gap-6 soft-shadow relative overflow-hidden group">
          <div className="absolute top-[-20%] left-[-10%] w-[40%] h-[150%] bg-white/5 skew-x-[-20deg] group-hover:left-[110%] transition-all duration-1000" />
          <div className="flex items-center gap-6">
            <div className="w-16 h-16 rounded-2xl bg-white/20 flex items-center justify-center backdrop-blur-md">
              <Trophy className="h-8 w-8" />
            </div>
            <div className="space-y-1">
              <h2 className="text-2xl font-black tracking-tight">Ready for your daily training?</h2>
              <p className="text-indigo-100 font-medium text-sm">Play a quick 60s game to earn XP and strengthen your financial focus.</p>
            </div>
          </div>
          <Button asChild className="bg-white text-indigo-600 hover:bg-indigo-50 h-14 px-10 rounded-2xl font-black shadow-xl shrink-0">
            <Link href="/arcade">ENTER ARCADE</Link>
          </Button>
        </section>

        {/* AI Trends */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 px-1">
            <Zap className="h-4 w-4 text-accent" />
            <h2 className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground">AI Insights: Spending Trend Insights</h2>
          </div>
          <LifestyleInsights transactions={transactions || []} />
        </section>

        {/* Daily Spending Zone */}
        <section className="space-y-4">
          <div className="flex items-center gap-2 px-1">
            <Activity className="h-4 w-4 text-primary" />
            <h2 className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground">Daily Spending Zone</h2>
          </div>
          <DailySpendingChart transactions={transactions || []} />
        </section>

        {/* Distribution & Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <SpendingSummary transactions={transactions || []} />
          </div>
          <div className="space-y-8">
            <SavingsGauge current={stats.currentMonthSpent} goal={stats.monthlyBudget} />
            
            {/* Recent Transactions Card */}
            <Card className="soft-shadow border-none bg-card overflow-hidden">
              <CardHeader className="pb-3 border-b border-border/50">
                <CardTitle className="text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
                  <History className="h-3.5 w-3.5 text-primary" />
                  Recent Activity
                </CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border/50">
                  {mounted && (transactions || []).slice(0, 5).map((tx) => (
                    <div key={tx.id} className="p-4 flex items-center justify-between hover:bg-muted/5 transition-colors group">
                      <div className="space-y-0.5 min-w-0">
                        <p className="text-xs font-bold truncate text-foreground group-hover:text-primary transition-colors">
                          {tx.description}
                        </p>
                        <p className="text-[9px] text-muted-foreground font-medium uppercase tracking-tighter">
                          {tx.date ? format(typeof tx.date === 'string' ? parseISO(tx.date) : tx.date, 'dd MMM yyyy') : '---'}
                        </p>
                      </div>
                      <div className="text-right shrink-0 ml-4">
                        <p className={cn(
                          "text-xs font-black tabular-nums",
                          tx.amount < 0 ? "text-destructive" : "text-emerald-600"
                        )}>
                          {tx.amount < 0 ? '-' : '+'}₹{Math.abs(tx.amount || 0).toLocaleString('en-IN')}
                        </p>
                        <p className="text-[8px] font-bold uppercase text-muted-foreground/60 tracking-widest">
                          {tx.category || 'Misc'}
                        </p>
                      </div>
                    </div>
                  ))}
                  {mounted && (!transactions || transactions.length === 0) && (
                    <div className="p-12 text-center space-y-2 opacity-40">
                      <History className="h-8 w-8 mx-auto text-muted-foreground/20" />
                      <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
                        No activity detected
                      </p>
                    </div>
                  )}
                  {!mounted && (
                    <div className="p-12 text-center">
                      <Loader2 className="h-6 w-6 animate-spin mx-auto text-primary/20" />
                    </div>
                  )}
                </div>
                {mounted && (transactions || []).length > 0 && (
                  <Link href="/transactions" className="block w-full p-3.5 text-center text-[10px] font-black uppercase tracking-widest text-primary bg-primary/5 hover:bg-primary/10 transition-colors border-t border-border/50">
                    Explore Full Ledger <ArrowRight className="inline-block h-2.5 w-2.5 ml-1" />
                  </Link>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
