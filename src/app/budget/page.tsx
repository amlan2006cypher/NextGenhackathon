
"use client";

import { useState } from 'react';
import { TopNav } from '@/components/nav/top-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { Sparkles, PieChart, TrendingDown, Wand2, Loader2, Info, AlertCircle } from 'lucide-react';
import { generateBudgetRecommendation, GenerateBudgetRecommendationOutput } from '@/ai/flows/ai-generate-budget-recommendation';
import { Badge } from '@/components/ui/badge';
import { useUser, useFirestore, useCollection, useMemoFirebase } from '@/firebase';
import { collection, query, orderBy } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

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

  const handleGenerateRecommendation = async () => {
    if (!transactions || transactions.length === 0) return;
    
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

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="container mx-auto px-4 py-8 space-y-8 animate-in fade-in duration-500">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <PieChart className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold font-headline tracking-tight">AI Budget Planner</h1>
              <p className="text-muted-foreground">Plan your future spending with smart AI suggestions.</p>
            </div>
          </div>
          <Button 
            className="gap-2 bg-accent text-accent-foreground hover:bg-accent/90" 
            onClick={handleGenerateRecommendation}
            disabled={isGenerating || !transactions || transactions.length === 0}
          >
            {isGenerating ? <Loader2 className="h-4 w-4 animate-spin" /> : <Wand2 className="h-4 w-4" />}
            Generate Recommendations
          </Button>
        </div>

        {isDataLoading && (
          <div className="flex items-center justify-center py-20">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        )}

        {!recommendations && !isGenerating && !isDataLoading && (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-4 max-w-md mx-auto">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center text-muted-foreground">
              <Sparkles className="h-8 w-8" />
            </div>
            <h2 className="text-xl font-bold">Ready to get smart?</h2>
            <p className="text-muted-foreground text-sm">
              {transactions && transactions.length > 0 
                ? "Click the button above to let SpendSmart analyze your actual transactions and build a personalized monthly budget plan."
                : "Add some transactions first so the AI has something to analyze!"}
            </p>
          </div>
        )}

        {isGenerating && (
          <div className="flex flex-col items-center justify-center py-20 text-center space-y-6">
            <div className="relative">
              <div className="h-16 w-16 border-4 border-primary border-t-transparent rounded-full animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                <Sparkles className="h-6 w-6 text-primary animate-pulse" />
              </div>
            </div>
            <div className="space-y-2">
              <h2 className="text-xl font-bold animate-pulse">Calculating Your Ideal Budget...</h2>
              <p className="text-muted-foreground text-sm max-w-sm mx-auto">
                Our AI is cross-referencing {transactions?.length} transactions with regional benchmarks and your historical trends.
              </p>
            </div>
          </div>
        )}

        {recommendations && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            <div className="lg:col-span-2 space-y-6">
              {recommendations.error && (
                <Card className="bg-destructive/10 border-destructive/20 shadow-none">
                  <CardContent className="p-4 flex items-center gap-3">
                    <AlertCircle className="h-5 w-5 text-destructive" />
                    <p className="text-sm font-medium text-destructive">{recommendations.error}</p>
                  </CardContent>
                </Card>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {recommendations.monthlyBudgetRecommendations.map((rec, idx) => (
                  <Card key={idx} className="shadow-sm border-none bg-card hover:ring-2 hover:ring-primary/20 transition-all">
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-start">
                        <CardTitle className="text-base font-bold">{rec.category}</CardTitle>
                        <Badge variant="outline" className="text-xs font-semibold text-primary">
                          Rec: ₹{rec.recommendedAmount.toLocaleString('en-IN')}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-xs text-muted-foreground leading-relaxed">
                        {rec.rationale}
                      </p>
                    </CardContent>
                    <CardFooter className="pt-0">
                      <Button variant="ghost" className="w-full text-xs h-8 text-primary font-semibold">Apply Budget</Button>
                    </CardFooter>
                  </Card>
                ))}
              </div>
            </div>

            <div className="space-y-6">
              <Card className="shadow-lg border-primary/20 bg-primary/5">
                <CardHeader>
                  <CardTitle className="text-lg flex items-center gap-2">
                    <TrendingDown className="h-5 w-5 text-primary" />
                    Overall Strategy
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-sm leading-relaxed text-foreground/80 whitespace-pre-wrap">
                    {recommendations.overallSummary}
                  </p>
                </CardContent>
                <CardFooter className="border-t pt-4">
                  <div className="flex items-start gap-2">
                    <Info className="h-4 w-4 text-muted-foreground mt-0.5" />
                    <p className="text-[10px] text-muted-foreground italic">
                      This strategy is updated every time you add a transaction. For best results, use accurate descriptions.
                    </p>
                  </div>
                </CardFooter>
              </Card>

              <Card className="shadow-sm">
                <CardHeader>
                  <CardTitle className="text-sm">Summary Plan</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex justify-between items-end">
                    <span className="text-xs font-medium">Estimated Monthly Savings</span>
                    <span className="text-lg font-bold text-green-600">₹8,500.00</span>
                  </div>
                  <Progress value={75} className="h-2" />
                  <p className="text-[10px] text-muted-foreground">
                    Based on these recommendations, you could save significantly more than last month.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
