"use client";

import { useState, useEffect, useMemo, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Sparkles, Coffee, Plane, Smartphone, TrendingUp, Loader2, RefreshCw } from 'lucide-react';
import { aiLifestyleInsights, LifestyleInsightOutput } from '@/ai/flows/ai-lifestyle-insights-flow';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { useToast } from '@/hooks/use-toast';

interface LifestyleInsightsProps {
  transactions: any[];
}

export function LifestyleInsights({ transactions }: LifestyleInsightsProps) {
  const { toast } = useToast();
  const [data, setData] = useState<LifestyleInsightOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const lastTxCount = useRef(0);

  useEffect(() => {
    let active = true;

    async function fetchInsights() {
      if (!transactions || transactions.length === 0) return;
      if (transactions.length === lastTxCount.current && data !== null) return;

      setIsLoading(true);
      try {
        const result = await aiLifestyleInsights({
          transactions: transactions.map(t => ({
            category: t.category || 'Misc',
            amount: Math.abs(t.amount || 0),
            date: t.date,
            description: t.description || ''
          }))
        });
        
        if (active) {
          setData(result);
          lastTxCount.current = transactions.length;
        }
      } catch (error) {
        console.error("Lifestyle Analysis Error:", error);
      } finally {
        if (active) setIsLoading(false);
      }
    }

    const timer = setTimeout(fetchInsights, 1500); // Debounce
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [transactions, data]);

  const getIcon = (type: string) => {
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
            <Sparkles className="h-5 w-5 text-accent animate-pulse" />
            Lifestyle Impact
          </CardTitle>
          <CardDescription className="text-xs">The true weight of your spending habits</CardDescription>
        </div>
        {isLoading && <RefreshCw className="h-4 w-4 animate-spin text-muted-foreground" />}
      </CardHeader>
      <CardContent className="space-y-4 pt-2">
        {isLoading && !data ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3 text-muted-foreground">
            <Loader2 className="h-8 w-8 animate-spin text-accent/40" />
            <p className="text-[10px] font-bold uppercase tracking-widest">Calculating Opportunity Costs...</p>
          </div>
        ) : data?.insights && data.insights.length > 0 ? (
          <div className="grid gap-3">
            {data.insights.map((insight, idx) => (
              <div 
                key={idx} 
                className="group relative p-4 rounded-xl bg-accent/5 border border-accent/10 hover:bg-accent/10 transition-colors animate-in fade-in slide-in-from-right-4 duration-500"
                style={{ animationDelay: `${idx * 150}ms` }}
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
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-10 text-center opacity-40">
            <Coffee className="h-10 w-10 mb-2" />
            <p className="text-[10px] font-bold uppercase tracking-widest">Awaiting Transaction Data</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
