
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
  const [isLoading, setIsLoading] = useState(false);

  // Group transactions into Current Month and Previous Month dynamically based on actual "now"
  const { currentTx, prevSummary } = useMemo(() => {
    const now = new Date(); // Use real current date
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const current = transactions.filter(t => {
      const d = new Date(t.date);
      return d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    const previous = transactions.filter(t => {
      const d = new Date(t.date);
      const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      return d.getMonth() === prevMonth && d.getFullYear() === prevYear;
    });

    const summaryMap = previous.reduce((acc, t) => {
      acc[t.category] = (acc[t.category] || 0) + Math.abs(t.amount);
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
      if (currentTx.length === 0) {
        setInsights({ insights: [] });
        return;
      }

      setIsLoading(true);
      try {
        const result = await aiIdentifySpendingPatterns({
          transactions: currentTx.map(t => ({
            id: t.id,
            category: t.category,
            amount: Math.abs(t.amount),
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
    
    fetchInsights();
  }, [currentTx, prevSummary]);

  return (
    <Card className="shadow-sm border-l-4 border-l-primary h-full">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle className="text-lg flex items-center gap-2 font-bold">
            <BrainCircuit className="h-5 w-5 text-primary" />
            SpendSmart AI Warnings
          </CardTitle>
          <CardDescription>Analyzing your spending against history</CardDescription>
        </div>
        {!isLoading && (
          <Badge variant="secondary" className="bg-primary/10 text-primary text-[10px]">
            {prevSummary.length > 0 ? 'Comparative mode' : 'Learning habits'}
          </Badge>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {isLoading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-2 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin" />
            <p className="text-xs">Processing patterns...</p>
          </div>
        ) : (
          <div className="space-y-4">
            {insights?.insights.map((insight, idx) => (
              <div 
                key={idx} 
                className={cn(
                  "group p-3 rounded-lg transition-colors border",
                  insight.isWarning ? "bg-destructive/5 border-destructive/20" : "bg-muted/30 border-transparent hover:bg-muted/50"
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
                      <Badge variant="outline" className="text-[10px] uppercase tracking-wider mt-2 font-normal">
                        {insight.category}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>
            ))}
            {(insights?.insights.length === 0 || !insights) && (
              <div className="flex flex-col items-center justify-center py-8 text-center text-muted-foreground">
                <CheckCircle2 className="h-10 w-10 text-green-500/50 mb-2" />
                <p className="font-medium text-sm">Everything looks good</p>
                <p className="text-[10px]">No overspending warnings for this month.</p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
