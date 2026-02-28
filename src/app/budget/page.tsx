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
import { WhatIfCalculator } from '@/components/budget/what-if-calculator';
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
        description: "Add some transactions first to get AI recommendations."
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
      title: "Budget Applied",
      description: `Set ₹${rec.recommendedAmount} for ${rec.category}.`
    });
  };

  const getProgressColor = (percent: number) => {
    if (percent < 60) return "bg-green-500";
    if (percent <= 85) return "bg-orange-500";
    return "bg-red-500";
  };

  return (
    <div className="min-h-screen bg-background pb-12 subtle-gradient">
      <TopNav />
      <main className="container mx-auto px-4 py-8 space-y-8 animate-in fade-in duration-500">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <PieChart className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold font-headline tracking-tight">AI Budget Planner</h1>
              <p className="text-muted-foreground">Customize your goals with smart AI suggestions.</p>
            </div>
          </div>
          <div className="flex flex-wrap gap-2 w-full sm:w-auto">
            <EditGoalsDialog />
            <SetBudgetDialog />
            <Button 
              variant="outline"
              className="gap-2 flex-1 sm:flex-none h-9 font-bold soft-shadow" 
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
          <Card className="soft-shadow border-l-4 border-l-primary hover:shadow-xl transition-all duration-300">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold flex items-center gap-2 uppercase tracking-widest text-muted-foreground">
                <Target className="h-4 w-4 text-primary" /> Global Monthly Goal
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black">
                ₹<CountUp end={overview?.globalMonthlyBudget || 0} />
              </div>
              <p className="text-[10px] text-muted-foreground mt-1 uppercase font-bold tracking-tighter">
                Used to calculate your safety margin and health score.
              </p>
            </CardContent>
          </Card>
          <Card className="soft-shadow border-l-4 border-l-green-600 hover:shadow-xl transition-all duration-300">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold flex items-center gap-2 uppercase tracking-widest text-muted-foreground">
                <ShieldCheck className="h-4 w-4 text-green-600" /> Target Safety Margin
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black">
                ₹<CountUp end={overview?.targetSafetyMargin || 0} />
              </div>
              <p className="text-[10px] text-muted-foreground mt-1 uppercase font-bold tracking-tighter">
                Your target monthly savings buffer.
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
              Category Budgets
              {budgets && <Badge variant="secondary" className="soft-shadow">{budgets.length}</Badge>}
            </h2>
            
            {!budgets || budgets.length === 0 ? (
              <Card className="border-dashed flex flex-col items-center justify-center p-12 text-center text-muted-foreground soft-shadow">
                <Info className="h-8 w-8 mb-4 opacity-20" />
                <p className="text-sm font-medium">No custom budgets set yet.</p>
                <p className="text-xs">Use AI suggestions or click "Add Custom Goal" above.</p>
              </Card>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {budgets.map((b) => {
                  const spent = categorySpending[b.id] || 0;
                  const percent = b.budgetedAmount > 0 ? (spent / b.budgetedAmount) * 100 : 0;
                  const progressColor = getProgressColor(percent);

                  return (
                    <Card key={b.id} className="soft-shadow border-none bg-card hover:shadow-xl hover:-translate-y-1 transition-all overflow-hidden">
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
                            percent > 85 ? "text-red-600 border-red-200 bg-red-50" : 
                            percent >= 60 ? "text-orange-600 border-orange-200 bg-orange-50" :
                            "text-green-600 border-green-200 bg-green-50"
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
                              {percent >= 100 ? 'Limit Exceeded' : `${Math.round(100 - percent)}% Left`}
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

            {recommendations && (
              <div className="space-y-6 animate-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center gap-2 border-b pb-2">
                  <Sparkles className="h-5 w-5 text-accent" />
                  <h2 className="text-xl font-bold">AI Recommendations</h2>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {recommendations.monthlyBudgetRecommendations.map((rec, idx) => (
                    <Card key={idx} className="soft-shadow border-accent/20 bg-accent/5 hover:shadow-xl transition-all">
                      <CardHeader className="pb-2">
                        <div className="flex justify-between items-start">
                          <CardTitle className="text-base font-bold">{rec.category}</CardTitle>
                          <Badge className="text-xs font-semibold bg-accent text-accent-foreground soft-shadow">
                            AI Rec: ₹{rec.recommendedAmount.toLocaleString('en-IN')}
                          </Badge>
                        </div>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {rec.rationale}
                        </p>
                      </CardContent>
                      <CardFooter className="pt-0">
                        <Button 
                          className="w-full text-xs h-8 font-semibold bg-accent hover:bg-accent/90 text-accent-foreground soft-shadow"
                          onClick={() => handleApplyRecommendation(rec)}
                        >
                          Apply AI Goal
                        </Button>
                      </CardFooter>
                    </Card>
                  ))}
                </div>
              </div>
            )}
          </div>

          <div className="space-y-6">
            <WhatIfCalculator 
              categorySpending={categorySpending} 
              budgets={budgets || []} 
              globalGoal={overview?.globalMonthlyBudget || 0} 
            />

            <Card className="soft-shadow border-primary/20 bg-primary/5 hover:shadow-xl transition-all">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingUp className="h-5 w-5 text-primary" />
                  Next Month Prediction
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="text-center p-4 bg-background/50 rounded-xl border border-primary/10 soft-shadow">
                  <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground mb-1">
                    📊 Recommended Budget for {prediction?.nextMonth || 'Next Month'}
                  </p>
                  <div className="text-2xl font-black text-primary">
                    ₹{prediction?.amount ? <CountUp end={Math.round(prediction.amount)} /> : '---'}
                  </div>
                </div>
                <p className="text-[10px] text-muted-foreground leading-tight italic">
                  Calculated based on average spending of last 3 months with a 5% inflation buffer.
                </p>
              </CardContent>
            </Card>

            <Card className="soft-shadow border-primary/20 bg-primary/5 hover:shadow-xl transition-all">
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <TrendingDown className="h-5 w-5 text-primary" />
                  Strategy Center
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm leading-relaxed text-foreground/80 whitespace-pre-wrap">
                  {recommendations?.overallSummary || "Once you generate AI suggestions, we'll provide a high-level strategy to help you hit your goals and increase your safety margin."}
                </p>
              </CardContent>
              <CardFooter className="border-t pt-4">
                <div className="flex items-start gap-2">
                  <Info className="h-4 w-4 text-muted-foreground mt-0.5" />
                  <p className="text-[10px] text-muted-foreground italic leading-tight">
                    Your "Safety Margin" on the dashboard is calculated as Monthly Goal - Total Spent. Customize your goals to increase your target margin!
                  </p>
                </div>
              </CardFooter>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
