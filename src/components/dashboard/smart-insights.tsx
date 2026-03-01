
"use client";

import { useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { TrendingUp, Tag, ArrowUpRight, ArrowDownRight, Minus, Zap, Target } from 'lucide-react';
import { startOfMonth, isSameMonth, parseISO, getDay, getDaysInMonth, getDate, format } from 'date-fns';
import { cn } from '@/lib/utils';
import { CountUp } from '@/components/ui/count-up';
import { useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';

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
  const { user } = useUser();
  const db = useFirestore();

  const overviewRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid, 'financialOverview', 'main');
  }, [db, user]);

  const { data: overview } = useDoc(overviewRef);

  const getFriendlyCategory = (category: string) => {
    const cat = (category || '').toLowerCase();
    if (cat.includes('food') || cat.includes('din')) return `${category} 🍔`;
    if (cat.includes('travel') || cat.includes('transp')) return `${category} 🚗`;
    if (cat.includes('shop')) return `${category} 🛍️`;
    if (cat.includes('grocer')) return `${category} 🛒`;
    if (cat.includes('util')) return `${category} ⚡`;
    if (cat.includes('rent') || cat.includes('mort')) return `${category} 🏠`;
    if (cat.includes('entert')) return `${category} 🎬`;
    if (cat.includes('health')) return `${category} 🏥`;
    if (cat.includes('educ')) return `${category} 🎓`;
    if (cat.includes('insur')) return `${category} 🛡️`;
    if (cat.includes('salary') || cat.includes('incom')) return `${category} 💰`;
    if (cat.includes('invest')) return `${category} 📈`;
    if (cat.includes('person')) return `${category} ✨`;
    if (cat.includes('pet')) return `${category} 🐾`;
    if (cat.includes('home')) return `${category} 🛠️`;
    if (cat.includes('subscr')) return `${category} 📺`;
    if (cat.includes('debt')) return `${category} 💳`;
    if (cat.includes('gift') || cat.includes('donat')) return `${category} 🎁`;
    return `${category} 📦`;
  };

  const insights = useMemo(() => {
    if (!transactions || transactions.length === 0) return null;

    const expenses = transactions.filter(t => t.amount < 0);
    if (expenses.length === 0) return null;

    // 1. Highest Spending Category
    const categoryTotals: Record<string, number> = {};
    expenses.forEach(t => {
      const cat = t.category || 'Miscellaneous';
      categoryTotals[cat] = (categoryTotals[cat] || 0) + Math.abs(t.amount);
    });
    const highestCategory = Object.entries(categoryTotals).reduce((a, b) => a[1] > b[1] ? a : b);

    // 2. Trend (Compare Current Month to Average Monthly Expenditure)
    const now = new Date();
    const currentMonthStart = startOfMonth(now);

    const currentTotal = expenses
      .filter(t => {
        const d = typeof t.date === 'string' ? parseISO(t.date) : t.date;
        return isSameMonth(d, currentMonthStart);
      })
      .reduce((sum, t) => sum + Math.abs(t.amount), 0);
    
    // Group all expenses by month to find the historical average
    const monthlyMap: Record<string, number> = {};
    expenses.forEach(tx => {
      try {
        const d = typeof tx.date === 'string' ? parseISO(tx.date) : tx.date;
        const key = format(d, 'yyyy-MM');
        monthlyMap[key] = (monthlyMap[key] || 0) + Math.abs(tx.amount);
      } catch (e) {
        // Skip invalid dates
      }
    });

    const monthlyValues = Object.values(monthlyMap);
    const averageExpense = monthlyValues.length > 0 
      ? monthlyValues.reduce((sum, val) => sum + val, 0) / monthlyValues.length 
      : 0;

    const trendPercent = averageExpense === 0 ? 0 : ((currentTotal - averageExpense) / averageExpense) * 100;

    // 3. Busiest Day (Most frequent spending day)
    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const dayCounts: Record<number, number> = {};
    expenses.forEach(t => {
      try {
        const d = typeof t.date === 'string' ? parseISO(t.date) : t.date;
        const day = getDay(d);
        dayCounts[day] = (dayCounts[day] || 0) + 1;
      } catch (e) {
        // Skip invalid dates
      }
    });
    
    const dayEntries = Object.entries(dayCounts);
    if (dayEntries.length === 0) return null;
    
    const mostFreqDayIndex = dayEntries.reduce((a, b) => a[1] > b[1] ? a : b)[0];
    const mostFreqDay = daysOfWeek[parseInt(mostFreqDayIndex)];

    // 4. Dynamic Daily Limit Calculation (Corrective Formula)
    const budget = overview?.globalMonthlyBudget || 0;
    const remainingBudget = budget - currentTotal;
    const totalDaysInMonth = getDaysInMonth(now);
    const currentDay = getDate(now);
    const remainingDays = totalDaysInMonth - currentDay + 1;
    
    const dailyLimit = remainingDays > 0 ? Math.max(0, remainingBudget / remainingDays) : 0;

    return {
      highestCategory: {
        name: highestCategory[0],
        amount: highestCategory[1],
      },
      trend: {
        percent: trendPercent,
        current: currentTotal,
        average: averageExpense
      },
      frequentDay: {
        day: mostFreqDay,
        count: dayCounts[parseInt(mostFreqDayIndex)]
      },
      dailyLimit
    };
  }, [transactions, overview]);

  if (!insights) return (
    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 w-full">
      {[1, 2, 3, 4].map((i) => (
        <Card key={i} className="h-32 bg-card/50 border-dashed border-2 flex items-center justify-center soft-shadow opacity-50">
          <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground italic">Awaiting data...</p>
        </Card>
      ))}
    </div>
  );

  return (
    <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 w-full">
      {/* Top Spending Category */}
      <Card className="animate-in fade-in slide-in-from-bottom-4 duration-800 shadow-none border-none bg-card hover:-translate-y-1 transition-all duration-300 rounded-2xl soft-shadow overflow-hidden group">
        <CardHeader className="pb-2 px-6 pt-6">
          <CardTitle className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
            <Tag className="h-3 w-3 text-primary" /> Top Spending Category
          </CardTitle>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          <div className="text-xl font-black truncate tracking-tight text-foreground group-hover:text-primary transition-colors">
            {getFriendlyCategory(insights.highestCategory.name)}
          </div>
          <div className="text-[11px] text-muted-foreground mt-1 font-bold tracking-tight">
            ₹<CountUp end={insights.highestCategory.amount} duration={800} /> money spent
          </div>
        </CardContent>
      </Card>

      {/* Trend */}
      <Card className="animate-in fade-in slide-in-from-bottom-4 duration-800 delay-100 shadow-none border-none bg-card hover:-translate-y-1 transition-all duration-300 rounded-2xl soft-shadow overflow-hidden group">
        <CardHeader className="pb-2 px-6 pt-6">
          <CardTitle className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
            <TrendingUp className="h-3 w-3 text-primary" /> Trend
          </CardTitle>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          <div className="flex items-center gap-2">
            <div className={cn(
              "text-xl font-black tracking-tight",
              insights.trend.percent > 0 ? "text-destructive" : insights.trend.percent < 0 ? "text-emerald-600" : "text-foreground"
            )}>
              {insights.trend.percent > 0 ? '+' : ''}
              <CountUp end={insights.trend.percent} decimals={1} duration={800} />%
            </div>
            {insights.trend.percent > 0 ? (
              <ArrowUpRight className="h-4 w-4 text-destructive animate-pulse" />
            ) : insights.trend.percent < 0 ? (
              <ArrowDownRight className="h-4 w-4 text-emerald-600" />
            ) : (
              <Minus className="h-4 w-4 text-muted-foreground" />
            )}
          </div>
          <p className="text-[11px] text-muted-foreground mt-1 font-bold tracking-tight">
            Relative to monthly average
          </p>
        </CardContent>
      </Card>

      {/* Busiest Day */}
      <Card className="animate-in fade-in slide-in-from-bottom-4 duration-800 delay-200 shadow-none border-none bg-card hover:-translate-y-1 transition-all duration-300 rounded-2xl soft-shadow overflow-hidden group">
        <CardHeader className="pb-2 px-6 pt-6">
          <CardTitle className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
            <Zap className="h-3 w-3 text-amber-500" /> Busiest Day
          </CardTitle>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          <div className="text-xl font-black tracking-tight text-foreground group-hover:text-amber-500 transition-colors">
            {insights.frequentDay.day}s
          </div>
          <p className="text-[11px] text-muted-foreground mt-1 font-bold tracking-tight">
            <CountUp end={insights.frequentDay.count} duration={800} /> events detected
          </p>
        </CardContent>
      </Card>

      {/* Daily Limit */}
      <Card className="animate-in fade-in slide-in-from-bottom-4 duration-800 delay-300 shadow-none border-none bg-card hover:-translate-y-1 transition-all duration-300 rounded-2xl soft-shadow overflow-hidden group">
        <CardHeader className="pb-2 px-6 pt-6">
          <CardTitle className="text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground flex items-center gap-2">
            <Target className="h-3 w-3 text-primary" /> Daily Limit
          </CardTitle>
        </CardHeader>
        <CardContent className="px-6 pb-6">
          <div className="text-xl font-black tracking-tight text-foreground group-hover:text-primary transition-colors">
            ₹<CountUp end={insights.dailyLimit} duration={800} />
          </div>
          <p className="text-[11px] text-muted-foreground mt-1 font-bold tracking-tight">
            suggested spending per day
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
