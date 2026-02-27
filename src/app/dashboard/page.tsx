
"use client";

import { useMemo, useState, useEffect } from 'react';
import { TopNav } from '@/components/nav/top-nav';
import { SpendingSummary } from '@/components/dashboard/spending-summary';
import { AIInsights } from '@/components/dashboard/ai-insights';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { BUDGET_LIMITS } from '@/lib/mock-data';
import { Receipt, Wallet, ArrowUpRight, ArrowDownRight, TrendingUp, Loader2 } from 'lucide-react';
import { AddTransactionDialog } from '@/components/transactions/add-transaction-dialog';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { cn } from '@/lib/utils';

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

  const stats = useMemo(() => {
    if (!transactions) return { totalSpent: 0, totalIncome: 0, totalBudget: 0, budgetUsage: 0, diff: 0 };
    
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
    
    return { 
      totalSpent: spent, 
      totalIncome: income, 
      totalBudget, 
      budgetUsage, 
      diff: 12.5 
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
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="container mx-auto px-4 py-8 space-y-8 animate-in fade-in slide-in-from-top-2 duration-700">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-3xl font-bold font-headline tracking-tight">Financial Overview</h1>
            <p className="text-muted-foreground">Welcome back! Here's what's happening with your money.</p>
          </div>
          <AddTransactionDialog />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card className="shadow-sm border-none bg-primary text-primary-foreground transition-transform hover:scale-[1.02] duration-300">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
              <Receipt className="h-4 w-4 opacity-70" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">₹{stats.totalSpent.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
              <p className="text-xs opacity-80 mt-1 flex items-center">
                <ArrowUpRight className="h-3 w-3 mr-1" />
                {stats.diff.toFixed(1)}% from last month
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-none transition-transform hover:scale-[1.02] duration-300">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Monthly Budget</CardTitle>
              <Wallet className="h-4 w-4 text-primary" />
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-2xl font-bold">₹{stats.totalBudget.toLocaleString('en-IN')}</div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs text-muted-foreground font-medium">
                  <span>Usage</span>
                  <span>{stats.budgetUsage.toFixed(1)}%</span>
                </div>
                <Progress value={stats.budgetUsage} className="h-1.5" />
              </div>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-none transition-transform hover:scale-[1.02] duration-300">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Remaining</CardTitle>
              <div className="p-1 bg-green-100 text-green-700 rounded-full">
                <ArrowDownRight className="h-3 w-3" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                ₹{Math.max(0, stats.totalBudget - stats.totalSpent).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
              <p className="text-[10px] text-muted-foreground mt-1 font-medium italic">
                {stats.totalSpent < stats.totalBudget ? "You're on track to save." : "Budget limit exceeded."}
              </p>
            </CardContent>
          </Card>

          <Card className="shadow-sm border-none transition-transform hover:scale-[1.02] duration-300">
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Total Income</CardTitle>
              <TrendingUp className="h-4 w-4 text-green-500" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">₹{stats.totalIncome.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
              <p className="text-[10px] text-muted-foreground mt-1 font-medium">
                Cumulative earnings this month.
              </p>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-8">
            {isDataLoading && !transactions ? (
              <div className="h-[400px] flex flex-col items-center justify-center bg-card rounded-lg border border-dashed gap-4">
                <Loader2 className="h-10 w-10 animate-spin text-primary/30" />
                <p className="text-sm text-muted-foreground font-medium uppercase tracking-widest">Loading financial data...</p>
              </div>
            ) : (
              <>
                <SpendingSummary transactions={transactions || []} />
                <AIInsights transactions={transactions || []} />
              </>
            )}
          </div>
          <div className="space-y-8">
            <Card className="shadow-sm border-none bg-card">
              <CardHeader className="pb-3">
                <CardTitle className="text-lg font-bold tracking-tight">Recent Activity</CardTitle>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border/50">
                  {(transactions || []).slice(0, 8).map((tx) => (
                    <div key={tx.id} className="flex items-center justify-between p-4 hover:bg-muted/30 transition-colors duration-200 gap-4">
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <div className="w-10 h-10 rounded-xl bg-accent/10 text-accent flex items-center justify-center font-bold text-xs uppercase border border-accent/20 shrink-0">
                          {(tx.category || '??').substring(0, 2)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold truncate text-foreground">{tx.description}</p>
                          <p className="text-xs text-muted-foreground truncate">{tx.category || 'Miscellaneous'}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0 flex flex-col items-end">
                        <p className={cn(
                          "text-sm font-bold",
                          tx.amount < 0 ? "text-destructive" : "text-green-600"
                        )}>
                          {tx.amount < 0 ? '-' : '+'}₹{Math.abs(tx.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">
                          {mounted ? new Date(tx.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : ''}
                        </p>
                      </div>
                    </div>
                  ))}
                  {(!transactions || transactions.length === 0) && !isDataLoading && (
                    <div className="p-12 text-center text-muted-foreground flex flex-col items-center gap-2">
                      <Receipt className="h-10 w-10 opacity-20 mb-2" />
                      <p className="font-bold text-sm">No transactions yet</p>
                      <p className="text-xs max-w-[150px]">Your recent expenses will appear here once you add them.</p>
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
