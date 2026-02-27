
"use client";

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BrainCircuit, Loader2, TrendingUp, AlertCircle, CheckCircle2, AlertTriangle } from 'lucide-react';
import { aiIdentifySpendingPatterns, IdentifySpendingPatternsOutput } from '@/ai/flows/ai-identify-spending-patterns';
import { Transaction } from '@/lib/mock-data';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface AIInsightsProps {
  transactions: Transaction[];
}

export function AIInsights({ transactions }: AIInsightsProps) {
  const [insights, setInsights] = useState<IdentifySpendingPatternsOutput | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Group transactions into Current Month and Previous Month
  const { currentTx, prevSummary } = useMemo(() => {
    const now = new Date('2024-05-20'); // Using a fixed 'now' for the demo/mock context
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const current = transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    const previous = transactions.filter(t => {
      const d = new Date(t.date);
      // Simple logic: check if it's the month before
      const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      return d.getMonth() === prevMonth && d.getFullYear() === prevYear;
    });

    // Create summary for previous month
    const summaryMap = previous.reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + t.amount;
      return acc;
    }, {} as Record<string, number>);

    const summary = Object.entries(summaryMap).map(([category, amount]) => ({
      category,
      amount
    }));

    return { currentTx: current, prevSummary: summary };
  }, [transactions]);

  useEffect(() => {
    async function fetchInsights() {
      setIsLoading(true);
      try {
        const result = await aiIdentifySpendingPatterns({
          transactions: currentTx.map(t => ({
            id: t.id,
            category: t.category,
            amount: t.amount,
            date: t.date
          })),
          previousSpendingSummary: prevSummary
        });
        setInsights(result);
      } catch (error) {
        console.error("Failed to fetch AI insights", error);
      } finally {
        setIsLoading(false);
      }
    }
    
    if (transactions.length > 0) {
      fetchInsights();
    }
  }, [currentTx, prevSummary]);

  return (
    <Card className="shadow-sm border-l-4 border-l-primary h-full">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-lg flex items-center gap-2">
            <BrainCircuit className="h-5 w-5 text-primary" />
            SpendSmart AI Warnings
          </CardTitle>
          <CardDescription>Learning from your previous habits</CardDescription>
        </div>
        {!isLoading && (
          <Badge variant="secondary" className="bg-primary/10 text-primary">
            {prevSummary.length > 0 ? 'MoM Comparison Active' : 'Initial Learning'}
          </Badge>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-2 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p className="text-sm">Comparing with previous months...</p>
          </div>
        ) : (
          <div className="space-y-4">
            {insights?.insights.map((insight, idx) => (
              <div 
                key={idx} 
                className={cn(
                  "group p-3 rounded-lg transition-colors",
                  insight.isWarning ? "bg-destructive/10 border border-destructive/20" : "bg-muted/50 hover:bg-muted"
                )}
              >
                <div className="flex items-start gap-3">
                  <div className="mt-1">
                    {insight.isWarning ? (
                      <AlertTriangle className="h-5 w-5 text-destructive" />
                    ) : (
                      <CheckCircle2 className="h-5 w-5 text-green-500" />
                    )}
                  </div>
                  <div className="space-y-1">
                    <p className={cn(
                      "font-semibold text-sm leading-tight",
                      insight.isWarning && "text-destructive"
                    )}>
                      {insight.patternDescription}
                    </p>
                    <p className="text-xs text-muted-foreground italic leading-relaxed">
                      💡 {insight.recommendation}
                    </p>
                    {insight.category && (
                      <Badge variant="outline" className="text-[10px] uppercase tracking-wider mt-2">
                        {insight.category}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {insights?.insights.length === 0 && (
              <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
                <CheckCircle2 className="h-10 w-10 text-green-500 mb-2" />
                <p className="font-medium">Stable Spending</p>
                <p className="text-xs">You're staying consistent with your history.</p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
