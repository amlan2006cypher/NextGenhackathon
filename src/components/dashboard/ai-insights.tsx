
"use client";

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BrainCircuit, Loader2, TrendingUp, AlertCircle, CheckCircle2 } from 'lucide-react';
import { aiIdentifySpendingPatterns, IdentifySpendingPatternsOutput } from '@/ai/flows/ai-identify-spending-patterns';
import { Transaction } from '@/lib/mock-data';
import { Badge } from '@/components/ui/badge';

interface AIInsightsProps {
  transactions: Transaction[];
}

export function AIInsights({ transactions }: AIInsightsProps) {
  const [insights, setInsights] = useState<IdentifySpendingPatternsOutput | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    async function fetchInsights() {
      try {
        const result = await aiIdentifySpendingPatterns({
          transactions: transactions.map(t => ({
            id: t.id,
            category: t.category,
            amount: t.amount,
            date: t.date
          }))
        });
        setInsights(result);
      } catch (error) {
        console.error("Failed to fetch AI insights", error);
      } finally {
        setIsLoading(false);
      }
    }
    fetchInsights();
  }, [transactions]);

  return (
    <Card className="shadow-sm border-l-4 border-l-primary h-full">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-lg flex items-center gap-2">
            <BrainCircuit className="h-5 w-5 text-primary" />
            AI Spending Insights
          </CardTitle>
          <CardDescription>Personalized patterns detected by SpendSmart</CardDescription>
        </div>
        {!isLoading && <Badge variant="secondary" className="bg-primary/10 text-primary">Live Analysis</Badge>}
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-2 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p className="text-sm">Analyzing your spending habits...</p>
          </div>
        ) : (
          <div className="space-y-4">
            {insights?.insights.map((insight, idx) => (
              <div key={idx} className="group p-3 rounded-lg bg-muted/50 hover:bg-muted transition-colors">
                <div className="flex items-start gap-3">
                  <div className="mt-1">
                    {insight.patternDescription.toLowerCase().includes('increase') || insight.patternDescription.toLowerCase().includes('high') ? (
                      <TrendingUp className="h-5 w-5 text-destructive" />
                    ) : (
                      <AlertCircle className="h-5 w-5 text-accent" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <p className="font-semibold text-sm leading-tight">{insight.patternDescription}</p>
                    <p className="text-xs text-muted-foreground italic leading-relaxed">
                      💡 {insight.recommendation}
                    </p>
                    {insight.category && <Badge variant="outline" className="text-[10px] uppercase tracking-wider mt-2">{insight.category}</Badge>}
                  </div>
                </div>
              </div>
            ))}
            {insights?.insights.length === 0 && (
              <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
                <CheckCircle2 className="h-10 w-10 text-green-500 mb-2" />
                <p className="font-medium">All good!</p>
                <p className="text-xs">No unusual spending patterns detected lately.</p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
