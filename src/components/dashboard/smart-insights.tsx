
"use client";

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, Calendar, Tag, ArrowUpRight, ArrowDownRight, Minus } from 'lucide-react';
import { startOfMonth, subMonths, isSameMonth, parseISO, getDay } from 'date-fns';
import { cn } from '@/lib/utils';

interface Transaction {
  id: string;
  amount: number;
  category: string;
  date: string;
  description: string;
}

interface SmartInsightsProps {
  transactions: Transaction[];
}

export function SmartInsights({ transactions }: SmartInsightsProps) {
  const insights = useMemo(() => {
    if (!transactions || transactions.length === 0) return null;

    const expenses = transactions.filter(t => t.amount < 0);
    if (expenses.length === 0) return null;

    // 1. Highest Spending Category
    const categoryTotals: Record<string, number> = {};
    expenses.forEach(t => {
      categoryTotals[t.category] = (categoryTotals[t.category] || 0) + Math.abs(t.amount);
    });
    const highestCategory = Object.entries(categoryTotals).reduce((a, b) => a[1] > b[1] ? a : b);

    // 2. Month-over-month increase
    const now = new Date();
    const currentMonth = startOfMonth(now);
    const lastMonth = startOfMonth(subMonths(now, 1));

    const currentTotal = expenses
      .filter(t => isSameMonth(parseISO(t.date), currentMonth))
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);
    
    const lastTotal = expenses
      .filter(t => isSameMonth(parseISO(t.date), lastMonth))
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);

    const momPercent = lastTotal === 0 ? 0 : ((currentTotal - lastTotal) / lastTotal) * 100;

    // 3. Most frequent spending day
    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayCounts: Record<number, number> = {};
    expenses.forEach(t => {
      try {
        const day = getDay(parseISO(t.date));
        dayCounts[day] = (dayCounts[day] || 0) + 1;
      } catch (e) {
        // Skip invalid dates
      }
    });
    
    const dayEntries = Object.entries(dayCounts);
    if (dayEntries.length === 0) return null;
    
    const mostFreqDayIndex = dayEntries.reduce((a, b) => a[1] > b[1] ? a : b)[0];
    const mostFreqDay = daysOfWeek[parseInt(mostFreqDayIndex)];

    return {
      highestCategory: {
        name: highestCategory[0],
        amount: highestCategory[1],
      },
      mom: {
        percent: momPercent,
        current: currentTotal,
        last: lastTotal
      },
      frequentDay: {
        day: mostFreqDay,
        count: dayCounts[parseInt(mostFreqDayIndex)]
      }
    };
  }, [transactions]);

  if (!insights) return null;

  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full">
      {/* Highest Spending Category */}
      <Card className="animate-in fade-in slide-in-from-bottom-2 duration-300 delay-75 shadow-sm border-none bg-primary/5 hover:bg-primary/10 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 rounded-2xl">
        <CardHeader className="pb-2">
          <CardTitle className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
            <Tag className="h-3 w-3 text-primary" /> Core Category
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-lg font-black truncate tracking-tight">{insights.highestCategory.name}</div>
          <p className="text-[10px] text-muted-foreground mt-1 uppercase font-bold tracking-tighter">
            ₹{insights.highestCategory.amount.toLocaleString('en-IN')} impact
          </p>
        </CardContent>
      </Card>

      {/* Month-over-month Increase */}
      <Card className="animate-in fade-in slide-in-from-bottom-2 duration-300 delay-100 shadow-sm border-none bg-primary/5 hover:bg-primary/10 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 rounded-2xl">
        <CardHeader className="pb-2">
          <CardTitle className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
            <TrendingUp className="h-3 w-3 text-primary" /> Velocity
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            <div className={cn(
              "text-lg font-black tracking-tight",
              insights.mom.percent > 0 ? "text-destructive" : insights.mom.percent < 0 ? "text-green-600" : "text-foreground"
            )}>
              {insights.mom.percent > 0 ? '+' : ''}{insights.mom.percent.toFixed(1)}%
            </div>
            {insights.mom.percent > 0 ? (
              <ArrowUpRight className="h-4 w-4 text-destructive" />
            ) : insights.mom.percent < 0 ? (
              <ArrowDownRight className="h-4 w-4 text-green-600" />
            ) : (
              <Minus className="h-4 w-4 text-muted-foreground" />
            )}
          </div>
          <p className="text-[10px] text-muted-foreground mt-1 uppercase font-bold tracking-tighter">
            vs last period
          </p>
        </CardContent>
      </Card>

      {/* Most Frequent Spending Day */}
      <Card className="animate-in fade-in slide-in-from-bottom-2 duration-300 delay-150 shadow-sm border-none bg-primary/5 hover:bg-primary/10 hover:shadow-md hover:-translate-y-0.5 transition-all duration-300 rounded-2xl">
        <CardHeader className="pb-2">
          <CardTitle className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
            <Calendar className="h-3 w-3 text-primary" /> Peak Window
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-lg font-black tracking-tight">{insights.frequentDay.day}</div>
          <p className="text-[10px] text-muted-foreground mt-1 uppercase font-bold tracking-tighter">
            {insights.frequentDay.count} events recorded
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
