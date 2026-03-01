
"use client";

import { useState, useEffect, useRef, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Sparkles, Plane, TrendingUp, Loader2, RefreshCw, AlertTriangle, ShieldCheck, Zap, ArrowUpRight, ArrowDownRight } from 'lucide-react';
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
      if (!transactions || transactions.length === 0) {
        setLifestyleData(null);
        setPatternData(null);
        lastProcessedTxCount.current = 0;
        return;
      }

      if (transactions.length === lastProcessedTxCount.current && (lifestyleData || patternData)) {
        return;
      }

      setIsLoading(true);
      try {
        const [lifestyleRes, patternRes] = await Promise.all([
          aiLifestyleInsights({
            transactions: transactions.slice(0, 50).map(t => ({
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

    const timer = setTimeout(fetchAllInsights, 1000);
    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [transactions.length, currentTx, prevSummary]);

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
            2️⃣ Spending Trend Insights
          </CardTitle>
          <CardDescription className="text-xs">Spotting behavioral patterns and growth trends</CardDescription>
        </div>
        {isLoading && <RefreshCw className="h-4 w-4 animate-spin text-muted-foreground" />}
      </CardHeader>
      <CardContent className="space-y-4 pt-2">
        {isLoading && !lifestyleData && !patternData ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin text-accent/40" />
            <p className="text-[10px] font-bold uppercase tracking-widest">Running Trend Diagnostics...</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Column 1: Patterns & Warnings */}
            <div className="space-y-3">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Pattern Detections</h3>
              {patternData?.insights.map((insight, idx) => (
                <div 
                  key={`pattern-${idx}`} 
                  className={cn(
                    "group relative p-4 rounded-xl border transition-all animate-in fade-in slide-in-from-left-4 duration-300",
                    insight.isWarning ? "bg-rose-500/5 border-rose-500/10 hover:bg-rose-500/10" : "bg-emerald-500/5 border-emerald-500/10 hover:bg-emerald-500/10"
                  )}
                >
                  <div className="flex gap-4">
                    <div className={cn(
                      "mt-1 flex-shrink-0 w-8 h-8 rounded-lg bg-background flex items-center justify-center border soft-shadow",
                      insight.isWarning ? "border-rose-500/20" : "border-emerald-500/20"
                    )}>
                      {insight.isWarning ? <ArrowUpRight className="h-4 w-4 text-rose-500" /> : <ArrowDownRight className="h-4 w-4 text-emerald-500" />}
                    </div>
                    <div className="space-y-1">
                      <p className={cn("text-xs font-bold leading-relaxed", insight.isWarning ? "text-rose-600 dark:text-rose-400" : "text-emerald-600 dark:text-emerald-400")}>
                        {insight.patternDescription}
                      </p>
                      <p className="text-[10px] text-muted-foreground font-medium leading-normal italic">
                        {insight.recommendation}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              {(!patternData?.insights || patternData.insights.length === 0) && (
                <div className="p-8 text-center border border-dashed rounded-xl opacity-30">
                  <p className="text-[10px] font-bold uppercase tracking-widest">Monitoring spending...</p>
                </div>
              )}
            </div>

            {/* Column 2: Lifestyle & Opportunity Costs */}
            <div className="space-y-3">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Opportunity Costs</h3>
              {lifestyleData?.insights.map((insight, idx) => (
                <div 
                  key={`lifestyle-${idx}`} 
                  className="group relative p-4 rounded-xl bg-primary/5 border border-primary/10 hover:bg-primary/10 transition-colors animate-in fade-in slide-in-from-right-4 duration-300"
                  style={{ animationDelay: `${idx * 100}ms` }}
                >
                  <div className="flex gap-4">
                    <div className="mt-1 flex-shrink-0 w-8 h-8 rounded-lg bg-background flex items-center justify-center border border-primary/20 soft-shadow">
                      {getIcon(insight.impactType)}
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold leading-relaxed text-foreground">
                        {insight.insightText}
                      </p>
                      <p className="text-[10px] text-muted-foreground font-medium leading-normal">
                        Tip: {insight.actionableTip}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
              {(!lifestyleData?.insights || lifestyleData.insights.length === 0) && (
                <div className="p-8 text-center border border-dashed rounded-xl opacity-30">
                  <p className="text-[10px] font-bold uppercase tracking-widest">Calculating comparisons...</p>
                </div>
              )}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
