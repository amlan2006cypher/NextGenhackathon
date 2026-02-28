
"use client";

import { useState, useEffect, useMemo, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BrainCircuit, Loader2, TrendingUp, AlertCircle, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import { aiIdentifySpendingPatterns, IdentifySpendingPatternsOutput } from '@/ai/flows/ai-identify-spending-patterns';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';
import { parseISO, isValid } from 'date-fns';

interface AIInsightsProps {
  transactions: any[];
}

export function AIInsights({ transactions }: AIInsightsProps) {
  const { toast } = useToast();
  const [insights, setInsights] = useState<IdentifySpendingPatternsOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const lastProcessedTxCount = useRef(0);

  const { currentTx, prevSummary } = useMemo(() => {
    if (!transactions) return { currentTx: [], prevSummary: [] };
    
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const current = transactions.filter(t => {
      if (!t.date) return false;
      const d = typeof t.date === 'string' ? parseISO(t.date) : new Date(t.date);
      return isValid(d) && d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    const previous = transactions.filter(t => {
      if (!t.date) return false;
      const d = typeof t.date === 'string' ? parseISO(t.date) : new Date(t.date);
      const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      return isValid(d) && d.getMonth() === prevMonth && d.getFullYear() === prevYear;
    });

    const summaryMap = previous.reduce((acc, t) => {
      const cat = t.category || 'Miscellaneous';
      acc[cat] = (acc[cat] || 0) + Math.abs(t.amount || 0);
      return acc;
    }, {} as Record<string, number>);

    const summary = Object.entries(summaryMap).map(([category, amount]) => ({
      category,
      amount
    }));

    return { currentTx: current, prevSummary: summary };
  }, [transactions]);

  useEffect(() => {
    let isMounted = true;

    async function fetchInsights() {
      // Don't run if already processed or no data
      if (currentTx.length === lastProcessedTxCount.current && insights !== null) {
        return;
      }

      if (currentTx.length === 0) {
        setInsights({ insights: [] });
        lastProcessedTxCount.current = 0;
        return;
      }

      setIsLoading(true);
      try {
        const result = await aiIdentifySpendingPatterns({
          transactions: currentTx.map(t => ({
            id: t.id,
            category: t.category || 'Miscellaneous',
            amount: Math.abs(t.amount || 0),
            date: t.date
          })),
          previousSpendingSummary: prevSummary
        });
        
        if (isMounted) {
          if (result.error && !insights) {
            toast({
              variant: "destructive",
              title: "AI Analysis Limited",
              description: result.error
            });
          }
          setInsights(result);
          lastProcessedTxCount.current = currentTx.length;
        }
      } catch (error) {
        console.error("Failed to fetch AI insights", error);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }
    
    // Debounce the fetch to avoid rapid-fire requests
    const timer = setTimeout(fetchInsights, 1000);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [currentTx.length, prevSummary, toast]); // Remove state being updated from dependencies

  return (
    <Card className="shadow-sm border-l-4 border-l-primary h-full overflow-hidden hover:shadow-lg transition-all duration-300">
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <div className="space-y-1 min-w-0 flex-1 mr-2">
          <CardTitle className="text-lg flex items-center gap-2 font-bold tracking-tight truncate">
            <BrainCircuit className={cn("h-5 w-5 text-primary shrink-0", isLoading && "animate-pulse")} />
            AI Spending Analysis
          </CardTitle>
          <CardDescription className="text-xs truncate">Personalized spending feedback</CardDescription>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {isLoading && <RefreshCw className="h-3 w-3 animate-spin text-muted-foreground" />}
          <Badge variant="secondary" className="bg-primary/10 text-primary text-[10px] font-semibold py-0 whitespace-nowrap">
            {prevSummary.length > 0 ? 'Analysis Active' : 'Learning Patterns'}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3 relative">
        {insights?.error && (
          <div className="bg-destructive/10 p-2 rounded text-[10px] text-destructive flex items-center gap-2 mb-2">
            <AlertCircle className="h-3 w-3 shrink-0" />
            <span className="truncate">AI is currently busy. Updates will resume soon.</span>
          </div>
        )}

        <div className={cn(
          "space-y-3 transition-opacity duration-500",
          isLoading && insights ? "opacity-60" : "opacity-100"
        )}>
          {insights?.insights.map((insight, idx) => (
            <div 
              key={idx} 
              className={cn(
                "group p-3 rounded-lg transition-all border animate-in fade-in slide-in-from-bottom-2 duration-300",
                insight.isWarning ? "bg-destructive/5 border-destructive/10" : "bg-muted/30 border-transparent hover:bg-muted/50"
              )}
              style={{ animationDelay: `${idx * 100}ms` }}
            >
              <div className="flex items-start gap-3">
                <div className="mt-1 shrink-0">
                  {insight.isWarning ? (
                    <AlertTriangle className="h-4 w-4 text-destructive" />
                  ) : (
                    <TrendingUp className="h-4 w-4 text-primary" />
                  )}
                </div>
                <div className="space-y-1 min-w-0 flex-1">
                  <p className={cn(
                    "font-bold text-xs leading-snug break-words",
                    insight.isWarning ? "text-destructive" : "text-foreground"
                  )}>
                    {insight.patternDescription}
                  </p>
                  <p className="text-[11px] text-muted-foreground leading-normal break-words">
                    {insight.isWarning ? "Recommendation: " : "Observation: "} {insight.recommendation}
                  </p>
                </div>
              </div>
            </div>
          ))}
        </div>

        {isLoading && !insights && (
          <div className="flex flex-col items-center justify-center py-12 gap-3 text-muted-foreground animate-in fade-in duration-300">
            <div className="relative">
              <Loader2 className="h-8 w-8 animate-spin text-primary/40" />
              <BrainCircuit className="h-4 w-4 absolute inset-0 m-auto text-primary" />
            </div>
            <p className="text-[10px] font-medium tracking-wide uppercase">Analyzing transactions...</p>
          </div>
        )}

        {!isLoading && (insights?.insights.length === 0 || !insights) && !insights?.error && (
          <div className="flex flex-col items-center justify-center py-10 text-center animate-in zoom-in-95 duration-500">
            <div className="w-12 h-12 bg-green-500/10 rounded-full flex items-center justify-center mb-3">
              <CheckCircle2 className="h-6 w-6 text-green-500/60" />
            </div>
            <p className="font-bold text-sm">Balanced Spending</p>
            <p className="text-[10px] text-muted-foreground max-w-[180px] mx-auto">No unusual spending patterns detected in the current cycle.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
