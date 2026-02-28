
"use client";

import { useState, useEffect, useRef, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Sparkles, Plane, TrendingUp, Loader2, RefreshCw, AlertTriangle, ShieldCheck, Zap } from 'lucide-react';
import { aiLifestyleInsights, LifestyleInsightOutput } from '@/ai/flows/ai-lifestyle-insights-flow';
import { aiIdentifySpendingPatterns, IdentifySpendingPatternsOutput } from '@/ai/flows/ai-identify-spending-patterns';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { parseISO, isValid } from 'date-fns';

interface LifestyleInsightsProps {
  transactions: any[];
}

export function LifestyleInsights({ transactions }: LifestyleInsightsProps) {
  const [lifestyleData, setLifestyleData] = useState<LifestyleInsightOutput | null>(null);
  const [patternData, setPatternData] = useState<IdentifySpendingPatternsOutput | null>(null);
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

    async function fetchAllInsights() {
      // Don't run if no transactions
      if (!transactions || transactions.length === 0) {
        setLifestyleData(null);
        setPatternData(null);
        lastProcessedTxCount.current = 0;
        return;
      }

      // Skip if we've already processed this set of transactions
      if (transactions.length === lastProcessedTxCount.current && (lifestyleData || patternData)) {
        return;
      }

      setIsLoading(true);
      try {
        const [lifestyleRes, patternRes] = await Promise.all([
          aiLifestyleInsights({
            transactions: transactions.map(t => ({
              category: t.category || 'Misc',
              amount: Math.abs(t.amount || 0),
              date: t.date,
              description: t.description || ''
            }))
          }),
          aiIdentifySpendingPatterns({
            transactions: currentTx.map(t => ({
              id: t.id,
              category: t.category || 'Miscellaneous',
              amount: Math.abs(t.amount || 0),
              date: t.date
            })),
            previousSpendingSummary: prevSummary
          })
        ]);
        
        if (isMounted) {
          setLifestyleData(lifestyleRes);
          setPatternData(patternRes);
          lastProcessedTxCount.current = transactions.length;
        }
      } catch (error) {
        console.error("AI Analysis Error:", error);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }

    // Debounce the AI calls
    const timer = setTimeout(fetchAllInsights, 1000);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [transactions.length, currentTx, prevSummary]); // Only depend on things that indicate a data change

  const getIcon = (type: string, isWarning?: boolean) => {
    if (isWarning) return <AlertTriangle className="h-4 w-4 text-rose-500" />;
    switch (type) {
      case 'lifestyle': return <Plane className="h-4 w-4 text-accent" />;
      case 'savings': return <TrendingUp className="h-4 w-4 text-emerald-500" />;
      default: return <Sparkles className="h-4 w-4 text-primary" />;
    }
  };

  return (
    <Card className="soft-shadow border-none bg-card overflow-hidden hover:translate-y-[-2px] transition-all duration-300">
      <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
        <div className="space-y-1">
          <CardTitle className="text-lg font-bold flex items-center gap-2">
            <Zap className="h-5 w-5 text-accent animate-pulse" />
            AI Smart Insights
          </CardTitle>
          <CardDescription className="text-xs">Behavioral patterns & opportunity costs</CardDescription>
        </div>
        {isLoading && <RefreshCw className="h-4 w-4 animate-spin text-muted-foreground" />}
      </CardHeader>
      <CardContent className="space-y-4 pt-2">
        {isLoading && !lifestyleData && !patternData ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin text-accent/40" />
            <p className="text-[10px] font-bold uppercase tracking-widest">Running Smart Diagnostics...</p>
          </div>
        ) : (
          <div className="grid gap-3">
            {/* Errors if any */}
            {(lifestyleData?.error || patternData?.error) && (
              <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-[10px] text-destructive flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 shrink-0" />
                <span>AI service is busy. Showing available insights.</span>
              </div>
            )}

            {/* Spending Warnings first */}
            {patternData?.insights.filter(p => p.isWarning).map((insight, idx) => (
              <div 
                key={`warning-${idx}`} 
                className="group relative p-4 rounded-xl bg-rose-500/5 border border-rose-500/10 hover:bg-rose-500/10 transition-colors animate-in fade-in slide-in-from-right-4 duration-300"
              >
                <div className="flex gap-4">
                  <div className="mt-1 flex-shrink-0 w-8 h-8 rounded-lg bg-background flex items-center justify-center border border-rose-500/20 soft-shadow">
                    <AlertTriangle className="h-4 w-4 text-rose-500" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-bold leading-relaxed text-rose-600 dark:text-rose-400">
                      {insight.patternDescription}
                    </p>
                    <p className="text-[10px] text-muted-foreground font-medium leading-normal italic">
                      Action: {insight.recommendation}
                    </p>
                  </div>
                </div>
              </div>
            ))}

            {/* Lifestyle Insights */}
            {lifestyleData?.insights.map((insight, idx) => (
              <div 
                key={`lifestyle-${idx}`} 
                className="group relative p-4 rounded-xl bg-accent/5 border border-accent/10 hover:bg-accent/10 transition-colors animate-in fade-in slide-in-from-right-4 duration-300"
                style={{ animationDelay: `${idx * 100}ms` }}
              >
                <div className="flex gap-4">
                  <div className="mt-1 flex-shrink-0 w-8 h-8 rounded-lg bg-background flex items-center justify-center border border-accent/20 soft-shadow">
                    {getIcon(insight.impactType)}
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-bold leading-relaxed text-foreground">
                      {insight.insightText}
                    </p>
                    <p className="text-[10px] text-muted-foreground font-medium leading-normal italic">
                      Tip: {insight.actionableTip}
                    </p>
                  </div>
                </div>
              </div>
            ))}

            {/* Neutral pattern insights */}
            {patternData?.insights.filter(p => !p.isWarning).map((insight, idx) => (
              <div 
                key={`pattern-${idx}`} 
                className="group relative p-4 rounded-xl bg-emerald-500/5 border border-emerald-500/10 hover:bg-emerald-500/10 transition-colors animate-in fade-in slide-in-from-right-4 duration-300"
              >
                <div className="flex gap-4">
                  <div className="mt-1 flex-shrink-0 w-8 h-8 rounded-lg bg-background flex items-center justify-center border border-emerald-500/20 soft-shadow">
                    <ShieldCheck className="h-4 w-4 text-emerald-500" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs font-bold leading-relaxed text-emerald-600 dark:text-emerald-400">
                      {insight.patternDescription}
                    </p>
                    <p className="text-[10px] text-muted-foreground font-medium leading-normal">
                      {insight.recommendation}
                    </p>
                  </div>
                </div>
              </div>
            ))}

            {!isLoading && !lifestyleData?.insights.length && !patternData?.insights.length && (
              <div className="flex flex-col items-center justify-center py-10 text-center opacity-40">
                <Sparkles className="h-10 w-10 mb-2" />
                <p className="text-[10px] font-bold uppercase tracking-widest">Learning your habits...</p>
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
