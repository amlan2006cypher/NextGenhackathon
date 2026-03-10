"use client";

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  BrainCircuit, 
  Loader2, 
  TrendingUp, 
  ArrowUpRight, 
  BarChart3,
  CalendarCheck,
  Sparkles,
  RefreshCw
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer
} from 'recharts';
import { predictNextMonthSpending, SpendingPredictionOutput } from '@/ai/flows/ai-spending-prediction-flow';
import { subMonths, startOfMonth, parseISO, isSameMonth, isValid } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { CountUp } from '@/components/ui/count-up';

interface SpendingPredictionProps {
  transactions: any[];
}

export function SpendingPrediction({ transactions }: SpendingPredictionProps) {
  const { toast } = useToast();
  const [prediction, setPrediction] = useState<SpendingPredictionOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const runPrediction = async () => {
    if (!transactions || transactions.length === 0) {
      toast({ variant: "destructive", title: "No Data", description: "Log some transactions first to enable AI forecasting." });
      return;
    }
    
    setIsLoading(true);
    try {
      const now = new Date();
      const currentMonth = startOfMonth(now);
      const historyMonths = Array.from({ length: 6 }).map((_, i) => startOfMonth(subMonths(now, i + 1)));
      
      const categoryMap: Record<string, number[]> = {};
      
      transactions.forEach(t => {
        if (t.amount >= 0) return; // Only expenses
        const d = typeof t.date === 'string' ? parseISO(t.date) : t.date;
        if (!isValid(d)) return;
        
        const cat = t.category || 'Miscellaneous';
        if (!categoryMap[cat]) categoryMap[cat] = new Array(6).fill(0);
        
        historyMonths.forEach((m, idx) => {
          if (isSameMonth(d, m)) {
            categoryMap[cat][idx] += Math.abs(t.amount);
          }
        });
      });

      const inputHistory = Object.entries(categoryMap)
        .map(([category, monthlyTotals]) => ({
          category,
          monthlyTotals: monthlyTotals.filter(v => v >= 0)
        }))
        .filter(h => h.monthlyTotals.some(v => v > 0));

      const currentMonthTotal = transactions
        .filter(t => t.amount < 0 && isSameMonth(typeof t.date === 'string' ? parseISO(t.date) : t.date, currentMonth))
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);

      const res = await predictNextMonthSpending({
        history: inputHistory,
        currentMonthTotal
      });

      setPrediction(res);
      toast({ title: "AI Forecast Generated", description: "BeKanjoos has projected your expenses for next month." });
    } catch (error) {
      console.error(error);
      toast({ variant: "destructive", title: "Prediction Failed", description: "The AI strategist is currently unavailable." });
    } finally {
      setIsLoading(false);
    }
  };

  const chartData = useMemo(() => {
    if (!prediction || !mounted) return [];
    
    const now = new Date();
    const currentMonth = startOfMonth(now);
    
    const currentTotals: Record<string, number> = {};
    transactions.forEach(t => {
      if (t.amount < 0 && isSameMonth(typeof t.date === 'string' ? parseISO(t.date) : t.date, currentMonth)) {
        const cat = t.category || 'Miscellaneous';
        currentTotals[cat] = (currentTotals[cat] || 0) + Math.abs(t.amount);
      }
    });

    return Object.entries(prediction.category_predictions)
      .map(([name, predicted]) => ({
        name,
        current: currentTotals[name] || 0,
        predicted: predicted
      }))
      .sort((a, b) => b.predicted - a.predicted)
      .slice(0, 5);
  }, [prediction, transactions, mounted]);

  if (!mounted) return null;

  return (
    <Card className="soft-shadow border-none bg-card overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div className="space-y-1">
          <CardTitle className="text-lg font-bold flex items-center gap-2">
            <BrainCircuit className="h-5 w-5 text-primary" />
            AI Spending Projection
          </CardTitle>
          <CardDescription className="text-xs">Predictive modeling based on historical trends</CardDescription>
        </div>
        <Button 
          onClick={runPrediction} 
          disabled={isLoading || transactions.length === 0}
          className="rounded-xl h-9 px-4 font-black shadow-lg gap-2 text-[10px] uppercase tracking-widest"
        >
          {isLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <RefreshCw className="h-3 w-3" />}
          Update Forecast
        </Button>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {!prediction ? (
          <div className="flex flex-col items-center justify-center py-12 text-center space-y-4 opacity-40">
            <div className="w-16 h-16 bg-primary/5 rounded-full flex items-center justify-center">
              <BarChart3 className="h-8 w-8 text-primary/40" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold uppercase tracking-widest">Projection Inactive</p>
              <p className="text-[10px] max-w-[220px] leading-relaxed">
                Analyze your history to predict next month's spending and prepare your budget.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                <div className="p-6 bg-primary text-primary-foreground rounded-[1.5rem] soft-shadow relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <TrendingUp className="h-20 w-20" />
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80">Projected Total Outflow</p>
                  <div className="text-4xl font-black mt-1">₹<CountUp end={prediction.total_predicted_spending} duration={800} /></div>
                  <Badge variant="secondary" className="bg-white/20 text-white border-none text-[8px] font-black mt-3 h-5">
                    {prediction.month} FORECAST
                  </Badge>
                </div>

                <div className="bg-primary/5 rounded-2xl p-4 border border-primary/10 flex gap-3 items-start">
                  <CalendarCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <p className="text-[11px] font-medium leading-relaxed italic text-muted-foreground">
                    "{prediction.confidence_insight}"
                  </p>
                </div>
              </div>

              <div className="h-[220px] w-full">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4 ml-1">Current vs Forecast (Top 5)</p>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.1} />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 8, fontWeight: 'bold', fill: 'hsl(var(--muted-foreground))' }} 
                      tickFormatter={(v) => v.length > 8 ? `${v.substring(0, 6)}..` : v}
                    />
                    <YAxis hide />
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="bg-card border border-border/50 soft-shadow p-3 rounded-xl text-[10px] animate-in fade-in zoom-in-95">
                              <p className="font-black uppercase tracking-widest mb-2 border-b pb-1">{payload[0].payload.name}</p>
                              <div className="space-y-1">
                                <div className="flex justify-between gap-4">
                                  <span className="text-muted-foreground uppercase font-bold">Current:</span>
                                  <span className="font-bold">₹{payload[0].value?.toLocaleString()}</span>
                                </div>
                                <div className="flex justify-between gap-4">
                                  <span className="text-primary uppercase font-bold">Forecast:</span>
                                  <span className="font-black text-primary">₹{payload[1].value?.toLocaleString()}</span>
                                </div>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar dataKey="current" fill="hsl(var(--muted))" radius={[4, 4, 0, 0]} barSize={14} />
                    <Bar dataKey="predicted" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={14} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1 flex items-center gap-2">
                <Sparkles className="h-3 w-3 text-amber-500" />
                Category-Wise Projections
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {Object.entries(prediction.category_predictions).slice(0, 6).map(([cat, amount]) => (
                  <div key={cat} className="p-4 rounded-xl border bg-muted/10 flex items-center justify-between group hover:bg-muted/20 transition-all">
                    <div className="space-y-0.5">
                      <p className="text-[9px] font-black uppercase tracking-tighter text-muted-foreground">{cat}</p>
                      <p className="text-sm font-black">₹{amount.toLocaleString()}</p>
                    </div>
                    <div className="w-8 h-8 rounded-lg bg-primary/5 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
                      <ArrowUpRight className="h-4 w-4" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
