"use client";

import { useState, useMemo } from 'react';
import { TopNav } from '@/components/nav/top-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Sparkles, PieChart, TrendingDown, Wand2, Loader2, Info, ShieldCheck, Target, TrendingUp } from 'lucide-react';
import { generateBudgetRecommendation, GenerateBudgetRecommendationOutput } from '@/ai/flows/ai-generate-budget-recommendation';
import { Badge } from '@/components/ui/badge';
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase, setDocumentNonBlocking } from '@/firebase';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { SetBudgetDialog } from '@/components/budget/set-budget-dialog';
import { EditGoalsDialog } from '@/components/dashboard/edit-goals-dialog';
import { WhatIfCalculator } from '@/components/budget/ what-if-calculator';
import { cn } from '@/lib/utils';
import { isSameMonth, parseISO, addMonths, format } from 'date-fns';
import { CountUp } from '@/components/ui/count-up';

export default function BudgetPlannerPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [recommendations, setRecommendations] = useState<GenerateBudgetRecommendationOutput | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);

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

  const categorySpending = useMemo(() => {
    if (!transactions) return {};
    const now = new Date();
    const spending: Record<string, number> = {};

    transactions.forEach(t => {
      const tDate = typeof t.date === 'string' ? parseISO(t.date) : new Date(t.date);
      if (t.amount < 0 && isSameMonth(tDate, now)) {
        const catId = (t.category || 'Miscellaneous').toLowerCase().trim().replace(/\s+/g, '-');
        spending[catId] = (spending[catId] || 0) + Math.abs(t.amount);
      }
    });
    return spending;
  }, [transactions]);

  const prediction = useMemo(() => {
    if (!transactions || transactions.length === 0) return null;

    const expenses = transactions.filter(t => t.amount < 0);
    if (expenses.length === 0) return null;

    const monthlyMap = new Map<string, number>();
    expenses.forEach(tx => {
      const d = typeof tx.date === 'string' ? parseISO(tx.date) : new Date(tx.date);
      const monthKey = `${d.getFullYear()}-${d.getMonth()}`;
      monthlyMap.set(monthKey, (monthlyMap.get(monthKey) || 0) + Math.abs(tx.amount));
    });

    const totals = Array.from(monthlyMap.values());
    const average = totals.slice(0, 3).reduce((sum, val) => sum + val, 0) / Math.min(totals.length, 3);
    
    return {
      amount: average * 1.05,
      nextMonth: format(addMonths(new Date(), 1), 'MMMM')
    };
  }, [transactions]);

  const handleGenerateRecommendation = async () => {
    if (!transactions || transactions.length === 0) {
      toast({
        title: "No Data",
        description: "Add some transactions first to get AI suggestions."
      });
      return;
    }
    
    setIsGenerating(true);
    try {
      const result = await generateBudgetRecommendation({
        transactions: transactions.map(t => ({
          id: t.id,
          amount: t.amount,
          category: t.category,
          description: t.description,
          date: new Date(t.date).toISOString()
        }))
      });

      if (result.error) {
        toast({
          variant: "destructive",
          title: "AI Analysis Failed",
          description: result.error
        });
      } else {
        setRecommendations(result);
      }
    } catch (error) {
      console.error("Failed to generate recommendations", error);
      toast({
        variant: "destructive",
        title: "Error",
        description: "An unexpected error occurred."
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleApplyRecommendation = (rec: { category: string; recommendedAmount: number }) => {
    if (!db || !user) return;

    const budgetId = rec.category.toLowerCase().trim().replace(/\s+/g, '-');
    const docRef = doc(db, 'users', user.uid, 'budgets', budgetId);
    
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];

    const budgetData = {
      id: budgetId,
      userId: user.uid,
      categoryId: budgetId,
      categoryName: rec.category,
      budgetedAmount: rec.recommendedAmount,
      startDate: startOfMonth,
      endDate: endOfMonth,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    setDocumentNonBlocking(docRef, budgetData, { merge: true });
    toast({
      title: "Goal Applied",
      description: `Set ₹${rec.recommendedAmount} for ${rec.category}.`
    });
  };

  const getProgressColor = (percent: number) => {
    if (percent < 60) return "bg-emerald-500 shadow-[0_0_10px_rgba(16,185,129,0.3)]";
    if (percent <= 85) return "bg-amber-500 shadow-[0_0_10px_rgba(245,158,11,0.3)]";
    return "bg-rose-500 shadow-[0_0_10px_rgba(244,63,94,0.3)]";
  };

  return (
    <div className="min-h-screen bg-background pb-12 subtle-gradient">
      <TopNav />
      <main className="container mx-auto px-4 py-8 space-y-8 animate-in fade-in duration-700">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <PieChart className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold font-headline tracking-tight">Financial Mastery</h1>
              <p className="text-muted-foreground">Strategize your goals with proactive AI guidance.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <EditGoalsDialog triggerClassName="soft-shadow" />
            <SetBudgetDialog />
            <Button 
              variant="outline"
              className="gap-2 flex-1 sm:flex-none h-9 font-bold soft-shadow bg-card hover:bg-muted" 
              onClick={handleGenerateRecommendation}
              disabled={isGenerating}
            >
              {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
              AI Suggestions
            </Button>
          </div>
        </div>

        {/* Global Overview Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="soft-shadow border-l-4 border-l-primary hover:translate-y-[-2px] transition-all duration-300">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold flex items-center gap-2 uppercase tracking-widest text-muted-foreground">
                <Target className="h-4 w-4 text-primary" /> Monthly Spending Cap
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black">
                ₹<CountUp end={overview?.globalMonthlyBudget || 0} />
              </div>
              <p className="text-[10px] text-muted-foreground mt-1 uppercase font-bold tracking-tighter">
                Used to calculate your safety margin and financial score.
              </p>
            </CardContent>
          </Card>
          <Card className="soft-shadow border-l-4 border-l-accent hover:translate-y-[-2px] transition-all duration-300">
            <CardHeader className="pb-2">
              <CardTitle className="text-xs font-bold flex items-center gap-2 uppercase tracking-widest text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-accent" /> Target Savings Buffer
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black">
                ₹<CountUp end={overview?.targetSafetyMargin || 0} />
              </div>
              <p className="text-[10px] text-muted-foreground mt-1 uppercase font-bold tracking-tighter">
                Your monthly ideal savings goal.
              </p>
            </CardContent>
          </Card>
        </div>

        {isDataLoading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <h2 className="text-xl font-bold flex items-center gap-2">
              Category Targets
              {budgets && <Badge variant="secondary" className="soft-shadow">{budgets.length}</Badge>}
            </h2>
            
            {!budgets || budgets.length === 0 ? (
              <Card className="border-dashed flex flex-col items-center justify-center p-12 text-center text-muted-foreground soft-shadow">
                <Info className="h-8 w-8 mb-4 opacity-20" />
                <p className="text-sm font-medium">No targets set yet.</p>
                <p className="text-xs">Try AI suggestions or add a custom goal above.</p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {budgets.map((b) => {
                  const spent = categorySpending[b.id] || 0;
                  const percent = b.budgetedAmount > 0 ? (spent / b.budgetedAmount) * 100 : 0;
                  const progressColor = getProgressColor(percent);

                  return (
                    <Card key={b.id} className="soft-shadow border-none bg-card hover:translate-y-[-2px] transition-all overflow-hidden group">
                      <CardHeader className="pb-3">
                        <div className="flex justify-between items-start">
                          <div className="min-w-0 flex-1 pr-2">
                            <CardTitle className="text-base font-bold truncate">{b.categoryName || b.categoryId}</CardTitle>
                            <CardDescription className="text-[10px] uppercase font-bold tracking-tight text-muted-foreground">
                              Limit: ₹{b.budgetedAmount.toLocaleString('en-IN')}
                            </CardDescription>
                          </div>
                          <Badge variant="outline" className={cn(
                            "text-[10px] font-black tabular-nums soft-shadow",
                            percent > 85 ? "text-rose-500 border-rose-500/20 bg-rose-500/5" : 
                            percent >= 60 ? "text-amber-500 border-amber-500/20 bg-amber-500/5" :
                            "text-emerald-500 border-emerald-500/20 bg-emerald-500/5"
                          )}>
                            <CountUp end={percent} decimals={0} suffix="%" />
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="space-y-1.5">
                          <div className="flex justify-between text-[11px] font-bold tracking-tight">
                            <span className="text-foreground">₹{Math.round(spent).toLocaleString('en-IN')} / ₹{Math.round(b.budgetedAmount).toLocaleString('en-IN')}</span>
                            <span className="text-muted-foreground uppercase text-[9px] tracking-widest">
                              {percent >= 100 ? 'Limit Hit' : `${Math.round(100 - percent)}% Left`}
                            </span>
                          </div>
                          <Progress 
                            value={Math.min(100, percent)} 
                            className="h-2"
                            indicatorClassName={progressColor}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  );
                })}
              </div>
            )}
          </div>

          <div className="space-y-6">
            <WhatIfCalculator 
              categorySpending={categorySpending} 
              budgets={budgets || []} 
              globalGoal={overview?.globalMonthlyBudget || 0} 
            />

            <Card className="soft-shadow border-primary/20 bg-primary/5 transition-all">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Growth Prediction
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center p-4 bg-background/50 rounded-xl border border-primary/10 inner-glow soft-shadow">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                    📊 Suggested Plan for {prediction?.nextMonth || 'Next Month'}
                  </p>
                  <div className="text-2xl font-black text-primary">
                    ₹{prediction?.amount ? <CountUp end={Math.round(prediction.amount)} /> : '---'}
                  </div>
                </div>
                <p className="text-[10px] text-muted-foreground leading-tight italic">
                  Based on rolling averages with a small market buffer.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
