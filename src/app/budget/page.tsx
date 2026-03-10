"use client";

import { useState, useMemo, useEffect } from 'react';
import { TopNav } from '@/components/nav/top-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { PieChart, Loader2, Target, TrendingUp, Trash2, Plus, ShieldCheck } from 'lucide-react';
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { SetBudgetDialog } from '@/components/budget/set-budget-dialog';
import { SavingsGoalDialog } from '@/components/budget/savings-goal-dialog';
import { WhatIfCalculator } from '@/components/budget/what-if-calculator';
import { isSameMonth, parseISO, format, isValid } from 'date-fns';
import { CountUp } from '@/components/ui/count-up';
import { cn } from '@/lib/utils';

export default function BudgetPlannerPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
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

  const { data: transactions, isLoading: isTransactionsLoading } = useCollection(transactionsQuery);

  const budgetsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return collection(db, 'users', user.uid, 'budgets');
  }, [db, user]);

  const { data: budgets, isLoading: isBudgetsLoading } = useCollection(budgetsQuery);

  const goalsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return collection(db, 'users', user.uid, 'savingsGoals');
  }, [db, user]);

  const { data: savingsGoals, isLoading: isGoalsLoading } = useCollection(goalsQuery);

  const overviewRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid, 'financialOverview', 'main');
  }, [db, user]);

  const { data: overview } = useDoc(overviewRef);

  const categorySpending = useMemo(() => {
    if (!transactions) return {};
    const now = new Date();
    const spending: Record<string, number> = {};

    transactions.forEach(t => {
      const tDate = typeof t.date === 'string' ? parseISO(t.date) : new Date(t.date);
      if (t.amount < 0 && isValid(tDate) && isSameMonth(tDate, now)) {
        const catId = (t.category || 'Miscellaneous').toLowerCase().trim().replace(/\s+/g, '-');
        spending[catId] = (spending[catId] || 0) + Math.abs(t.amount);
      }
    });
    return spending;
  }, [transactions]);

  const handleDeleteBudget = (budgetId: string) => {
    if (!db || !user) return;
    const docRef = doc(db, 'users', user.uid, 'budgets', budgetId);
    deleteDocumentNonBlocking(docRef);
    toast({ title: "Goal Deleted", description: "The custom target has been removed." });
  };

  const handleDeleteGoal = (goalId: string) => {
    if (!db || !user) return;
    const docRef = doc(db, 'users', user.uid, 'savingsGoals', goalId);
    deleteDocumentNonBlocking(docRef);
    toast({ title: "Financial Goal Removed" });
  };

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-background pb-12">
      <TopNav />
      <main className="container mx-auto px-4 py-8 space-y-8 animate-in fade-in duration-500">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <PieChart className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight text-primary">Financial Hub</h1>
              <p className="text-muted-foreground text-sm font-medium">Manage category limits and long-term targets.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <SavingsGoalDialog />
            <SetBudgetDialog />
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="soft-shadow border-l-4 border-l-primary bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-[10px] font-bold flex items-center gap-2 uppercase tracking-widest text-muted-foreground">
                <Target className="h-3 w-3 text-primary" /> Monthly Cap
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black text-foreground">₹<CountUp end={overview?.globalMonthlyBudget || 0} duration={800} /></div>
            </CardContent>
          </Card>
          <Card className="soft-shadow border-l-4 border-l-emerald-500 bg-card">
            <CardHeader className="pb-2">
              <CardTitle className="text-[10px] font-bold flex items-center gap-2 uppercase tracking-widest text-muted-foreground">
                <ShieldCheck className="h-3 w-3 text-emerald-500" /> Savings Target
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black text-foreground">₹<CountUp end={overview?.targetSafetyMargin || 0} duration={800} /></div>
            </CardContent>
          </Card>
          <Card className="soft-shadow border-l-4 border-l-primary lg:col-span-2 bg-primary/5">
            <CardHeader className="pb-2">
              <CardTitle className="text-[10px] font-bold flex items-center gap-2 uppercase tracking-widest text-primary">
                <TrendingUp className="h-3 w-3" /> Total Long-term Targets
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black text-primary">₹<CountUp end={savingsGoals?.reduce((s, g) => s + g.targetAmount, 0) || 0} duration={800} /></div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-10">
            {/* Category Targets */}
            <section className="space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2 px-1">Monthly Category Limits</h2>
              {isBudgetsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-primary/30" />
                </div>
              ) : budgets && budgets.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {budgets.map((b) => {
                    const spent = categorySpending[b.id] || 0;
                    const percent = Math.min(100, (spent / b.budgetedAmount) * 100);
                    return (
                      <Card key={b.id} className="soft-shadow bg-card p-6 rounded-2xl transition-all hover:-translate-y-1">
                        <div className="flex justify-between items-start mb-4">
                          <div>
                            <p className="text-sm font-bold text-foreground">{b.categoryName}</p>
                            <p className="text-[10px] uppercase font-black text-muted-foreground tracking-widest opacity-60">Limit: ₹{b.budgetedAmount.toLocaleString('en-IN')}</p>
                          </div>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => handleDeleteBudget(b.id)}>
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                        <div className="space-y-2">
                          <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                            <span className={cn(spent > b.budgetedAmount ? "text-destructive" : "text-muted-foreground")}>₹{Math.round(spent).toLocaleString('en-IN')} spent</span>
                            <span>{Math.round(percent)}%</span>
                          </div>
                          <Progress value={percent} className="h-1.5" indicatorClassName={percent > 90 ? "bg-destructive" : "bg-primary"} />
                        </div>
                      </Card>
                    );
                  })}
                </div>
              ) : (
                <div className="p-12 border-2 border-dashed rounded-[2rem] text-center space-y-4 opacity-60 bg-muted/10">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
                    <Target className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-lg font-bold">No Category Limits</p>
                    <p className="text-sm text-muted-foreground">Set spending goals for specific categories like Food or Travel to stay disciplined.</p>
                  </div>
                  <SetBudgetDialog trigger={
                    <Button variant="outline" className="rounded-xl font-black text-xs uppercase tracking-widest gap-2">
                      <Plus className="h-3.5 w-3.5" /> Define First Goal
                    </Button>
                  } />
                </div>
              )}
            </section>

            {/* Savings Goals */}
            <section className="space-y-4">
              <h2 className="text-xl font-bold flex items-center gap-2 px-1">Savings Goals & Milestones</h2>
              {isGoalsLoading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="h-8 w-8 animate-spin text-primary/30" />
                </div>
              ) : savingsGoals && savingsGoals.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {savingsGoals.map((g) => (
                    <Card key={g.id} className="soft-shadow bg-gradient-to-br from-primary/5 to-transparent border-primary/10 p-6 rounded-2xl relative group overflow-hidden transition-all hover:-translate-y-1">
                      <div className="absolute top-[-10px] right-[-10px] opacity-10 rotate-12 text-6xl group-hover:rotate-0 transition-transform">
                        {g.emoji}
                      </div>
                      <div className="flex justify-between items-start mb-4">
                        <div className="flex items-center gap-3">
                          <div className="text-2xl">{g.emoji}</div>
                          <div>
                            <p className="text-sm font-bold text-foreground">{g.title}</p>
                            <p className="text-[10px] font-black text-muted-foreground uppercase tracking-widest opacity-60">Target: ₹{g.targetAmount.toLocaleString('en-IN')}</p>
                          </div>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => handleDeleteGoal(g.id)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <div className="space-y-3">
                        <div className="flex justify-between text-[10px] font-black uppercase tracking-widest">
                          <span className="text-primary">Current: ₹{g.currentAmount.toLocaleString('en-IN')}</span>
                          <span>{Math.round((g.currentAmount / g.targetAmount) * 100)}%</span>
                        </div>
                        <Progress value={(g.currentAmount / g.targetAmount) * 100} className="h-2" />
                        {g.deadline && isValid(parseISO(g.deadline)) && (
                          <p className="text-[9px] text-muted-foreground italic font-medium">Deadline: {format(parseISO(g.deadline), 'PP')}</p>
                        )}
                      </div>
                    </Card>
                  ))}
                </div>
              ) : (
                <div className="p-12 border-2 border-dashed rounded-[2rem] text-center space-y-4 opacity-60 bg-muted/10">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto">
                    <ShieldCheck className="h-8 w-8 text-muted-foreground" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-lg font-bold">Dream Big</p>
                    <p className="text-sm text-muted-foreground">MacBook? Vacation? Tesla? Track your progress toward your next milestone.</p>
                  </div>
                  <SavingsGoalDialog />
                </div>
              )}
            </section>
          </div>

          <div className="space-y-6">
            <WhatIfCalculator 
              categorySpending={categorySpending} 
              budgets={budgets || []} 
              globalGoal={overview?.globalMonthlyBudget || 0} 
            />
          </div>
        </div>
      </main>
    </div>
  );
}
