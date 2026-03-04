
"use client";

import { useState, useEffect, useRef, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Sparkles, Plane, TrendingUp, Loader2, RefreshCw, AlertTriangle, Zap, ArrowUpRight, ArrowDownRight, ShieldAlert } from 'lucide-react';
import { aiLifestyleInsights, LifestyleInsightOutput } from '@/ai/flows/ai-lifestyle-insights-flow';
import { aiIdentifySpendingPatterns, IdentifySpendingPatternsOutput } from '@/ai/flows/ai-identify-spending-patterns';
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
      const d = typeof t.date === 'string' ? parseISO(t.date) : t.date;
      return isValid(d) && d.getMonth() === currentMonth && d.getFullYear() === currentYear;
    });

    const previous = transactions.filter(t => {
      const d = typeof t.date === 'string' ? parseISO(t.date) : t.date;
      const prevMonth = currentMonth === 0 ? 11 : currentMonth - 1;
      const prevYear = currentMonth === 0 ? currentYear - 1 : currentYear;
      return isValid(d) && d.getMonth() === prevMonth && d.getFullYear() === prevYear;
    });

    const summaryMap = previous.reduce((acc, t) => {
      const cat = t.category || 'Miscellaneous';
      acc[cat] = (acc[cat] || 0) + Math.abs(t.amount || 0);
      return acc;
    }, {} as Record<string, number>);

    return { 
      currentTx: current, 
      prevSummary: Object.entries(summaryMap).map(([category, amount]) => ({ category, amount }))
    };
  }, [transactions]);

  useEffect(() => {
    let isMounted = true;
    async function fetchAllInsights() {
      if (!transactions || transactions.length === 0) return;
      if (transactions.length === lastProcessedTxCount.current && (lifestyleData || patternData)) return;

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
    return () => { isMounted = false; clearTimeout(timer); };
  }, [transactions.length, currentTx, prevSummary]);

  const highPriorityAlerts = useMemo(() => {
    return patternData?.insights.filter(i => i.severity === 'high') || [];
  }, [patternData]);

  return (
    <div className="space-y-6">
      {/* High Priority Alerts */}
      {highPriorityAlerts.length > 0 && (
        <div className="grid grid-cols-1 gap-4 animate-in slide-in-from-top-4 duration-500">
          {highPriorityAlerts.map((alert, idx) => (
            <div key={`alert-${idx}`} className="bg-rose-600 text-white rounded-[1.5rem] p-6 flex items-center gap-4 soft-shadow">
              <div className="bg-white/20 p-3 rounded-2xl shrink-0">
                <ShieldAlert className="h-6 w-6" />
              </div>
              <div>
                <h3 className="text-xs font-black uppercase tracking-widest opacity-80">Critical Spending Alert</h3>
                <p className="text-sm font-bold mt-1">{alert.patternDescription}</p>
                <p className="text-[10px] font-medium opacity-90 mt-1 italic">Tip: {alert.recommendation}</p>
              </div>
            </div>
          ))}
        </div>
      )}

      <Card className="soft-shadow border-none bg-card overflow-hidden">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <div className="space-y-1">
            <CardTitle className="text-lg font-bold flex items-center gap-2">
              <Zap className="h-5 w-5 text-accent animate-pulse" />
              AI Trend Terminal
            </CardTitle>
            <CardDescription className="text-xs">Dynamic behavioral diagnostics</CardDescription>
          </div>
          {isLoading && <RefreshCw className="h-4 w-4 animate-spin text-muted-foreground" />}
        </CardHeader>
        <CardContent className="space-y-6 pt-2">
          {isLoading && !lifestyleData && !patternData ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <Loader2 className="h-8 w-8 animate-spin text-accent/40" />
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Analyzing patterns...</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-3">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Pattern Insights</h3>
                {(patternData?.insights || []).filter(i => i.severity !== 'high').map((insight, idx) => (
                  <div key={`p-${idx}`} className={cn(
                    "p-4 rounded-xl border flex gap-3 transition-colors",
                    insight.severity === 'medium' ? "bg-amber-500/5 border-amber-500/10" : "bg-primary/5 border-primary/10"
                  )}>
                    <div className="shrink-0 mt-1">
                      {insight.isWarning ? <ArrowUpRight className="h-4 w-4 text-rose-500" /> : <ArrowDownRight className="h-4 w-4 text-emerald-500" />}
                    </div>
                    <div className="space-y-1">
                      <p className="text-xs font-bold leading-tight">{insight.patternDescription}</p>
                      <p className="text-[10px] text-muted-foreground font-medium leading-tight">{insight.recommendation}</p>
                      <Badge variant="outline" className="text-[8px] font-black uppercase tracking-tighter mt-1 h-4">
                        {insight.severity} Priority
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>

              <div className="space-y-3">
                <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Opportunity Costs</h3>
                {lifestyleData?.insights.map((insight, idx) => (
                  <div key={`l-${idx}`} className="p-4 rounded-xl bg-accent/5 border border-accent/10 flex gap-3">
                    <Plane className="h-4 w-4 text-accent shrink-0 mt-1" />
                    <div className="space-y-1">
                      <p className="text-xs font-bold leading-tight">{insight.insightText}</p>
                      <p className="text-[10px] text-muted-foreground font-medium leading-tight">Tip: {insight.actionableTip}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
