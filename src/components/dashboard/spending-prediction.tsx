
"use client";

import { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  BrainCircuit, 
  Loader2, 
  TrendingUp, 
  ArrowUpRight, 
  ArrowDownRight, 
  BarChart3,
  CalendarCheck,
  Sparkles
} from 'lucide-react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell 
} from 'recharts';
import { predictNextMonthSpending, SpendingPredictionOutput } from '@/ai/flows/ai-spending-prediction-flow';
import { format, subMonths, startOfMonth, parseISO, isSameMonth, isValid } from 'date-fns';
import { useToast } from '@/hooks/use-toast';
import { CountUp } from '@/components/ui/count-up';

interface SpendingPredictionProps {
  transactions: any[];
}

export function SpendingPrediction({ transactions }: SpendingPredictionProps) {
  const { toast } = useToast();
  const [prediction, setPrediction] = useState<SpendingPredictionOutput | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const runPrediction = async () => {
    if (!transactions || transactions.length === 0) return;
    
    setIsLoading(true);
    try {
      // 1. Aggregate historical data (Last 6 months)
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

      const inputHistory = Object.entries(categoryMap).map(([category, monthlyTotals]) => ({
        category,
        monthlyTotals: monthlyTotals.filter(v => v > 0) // Only include months with data
      })).filter(h => h.monthlyTotals.length > 0);

      const currentMonthTotal = transactions
        .filter(t => t.amount < 0 && isSameMonth(typeof t.date === 'string' ? parseISO(t.date) : t.date, currentMonth))
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);

      const res = await predictNextMonthSpending({
        history: inputHistory,
        currentMonthTotal
      });

      setPrediction(res);
      toast({ title: "AI Prediction Ready", description: "Your financial forecast for next month has been generated." });
    } catch (error) {
      console.error(error);
      toast({ variant: "destructive", title: "Prediction Failed", description: "Could not connect to the brain." });
    } finally {
      setIsLoading(false);
    }
  };

  const chartData = useMemo(() => {
    if (!prediction) return [];
    
    const now = new Date();
    const currentMonth = startOfMonth(now);
    
    const currentTotals: Record<string, number> = {};
    transactions.forEach(t => {
      if (t.amount < 0 && isSameMonth(typeof t.date === 'string' ? parseISO(t.date) : t.date, currentMonth)) {
        const cat = t.category || 'Miscellaneous';
        currentTotals[cat] = (currentTotals[cat] || 0) + Math.abs(t.amount);
      }
    });

    return Object.entries(prediction.category_predictions).map(([name, predicted]) => ({
      name,
      current: currentTotals[name] || 0,
      predicted: predicted
    })).sort((a, b) => b.predicted - a.predicted).slice(0, 5);
  }, [prediction, transactions]);

  if (!isMounted) return null;

  return (
    <Card className="soft-shadow border-none bg-card overflow-hidden">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div className="space-y-1">
          <CardTitle className="text-lg font-bold flex items-center gap-2">
            <BrainCircuit className="h-5 w-5 text-primary" />
            AI Spending Projection
          </CardTitle>
          <CardDescription className="text-xs">Predictive modeling for next month</CardDescription>
        </div>
        <Button 
          onClick={runPrediction} 
          disabled={isLoading || transactions.length === 0}
          className="rounded-xl h-9 px-4 font-black shadow-lg gap-2 text-[10px] uppercase tracking-widest"
        >
          {isLoading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
          Forecast
        </Button>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {!prediction ? (
          <div className="flex flex-col items-center justify-center py-12 text-center space-y-4 opacity-40">
            <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center">
              <BarChart3 className="h-8 w-8 text-muted-foreground" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-bold uppercase tracking-widest">No Forecast Generated</p>
              <p className="text-[10px] max-w-[200px] leading-relaxed">
                Click forecast to analyze your history and project next month's spending.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-8 animate-in fade-in zoom-in-95 duration-500">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="p-6 bg-primary text-primary-foreground rounded-2xl soft-shadow relative overflow-hidden">
                  <div className="absolute top-0 right-0 p-4 opacity-10">
                    <TrendingUp className="h-16 w-16" />
                  </div>
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80">Estimated Total Outflow</p>
                  <div className="text-3xl font-black mt-1">₹<CountUp end={prediction.total_predicted_spending} duration={800} /></div>
                  <div className="flex items-center gap-2 mt-3 text-[10px] font-bold uppercase tracking-widest">
                    <Badge variant="secondary" className="bg-white/20 text-white border-none text-[8px] h-5">
                      {prediction.month}
                    </Badge>
                  </div>
                </div>

                <div className="bg-muted/30 rounded-2xl p-4 border flex gap-3 items-start">
                  <CalendarCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                  <p className="text-xs font-medium leading-relaxed italic text-muted-foreground">
                    "{prediction.confidence_insight}"
                  </p>
                </div>
              </div>

              <div className="h-[200px] w-full">
                <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground mb-4 ml-1">Current vs Projected (Top 5)</p>
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={chartData} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} opacity={0.1} />
                    <XAxis 
                      dataKey="name" 
                      axisLine={false} 
                      tickLine={false} 
                      tick={{ fontSize: 8, fontWeight: 'bold' }} 
                      tickFormatter={(v) => v.substring(0, 6)}
                    />
                    <YAxis hide />
                    <Tooltip 
                      content={({ active, payload }) => {
                        if (active && payload && payload.length) {
                          return (
                            <div className="bg-card border soft-shadow p-3 rounded-xl text-[10px]">
                              <p className="font-black uppercase tracking-widest mb-2">{payload[0].payload.name}</p>
                              <div className="space-y-1">
                                <p className="text-muted-foreground">Current: <span className="font-bold text-foreground">₹{payload[0].value?.toLocaleString()}</span></p>
                                <p className="text-primary">Projected: <span className="font-bold">₹{payload[1].value?.toLocaleString()}</span></p>
                              </div>
                            </div>
                          );
                        }
                        return null;
                      }}
                    />
                    <Bar dataKey="current" fill="hsl(var(--muted))" radius={[4, 4, 0, 0]} barSize={12} />
                    <Bar dataKey="predicted" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} barSize={12} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Category Forecasts</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {Object.entries(prediction.category_predictions).slice(0, 6).map(([cat, amount]) => (
                  <div key={cat} className="p-4 rounded-xl border bg-muted/10 flex items-center justify-between group hover:bg-muted/20 transition-colors">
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
