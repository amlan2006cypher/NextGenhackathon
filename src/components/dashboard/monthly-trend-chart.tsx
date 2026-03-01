
"use client";

import { useMemo, useState, useEffect } from 'react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format, subMonths, startOfMonth, isSameMonth, parseISO } from 'date-fns';
import { TrendingUp, CalendarDays } from 'lucide-react';

interface MonthlyTrendChartProps {
  transactions: any[];
}

export function MonthlyTrendChart({ transactions }: MonthlyTrendChartProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [selectedMonthDate, setSelectedMonthDate] = useState<string>(format(new Date(), 'yyyy-MM'));

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Generate last 6 months for the selector options
  const monthOptions = useMemo(() => {
    return Array.from({ length: 6 }).map((_, i) => {
      const date = subMonths(new Date(), i);
      return {
        label: format(date, 'MMMM yyyy'),
        value: format(date, 'yyyy-MM'),
        date: date
      };
    });
  }, []);

  const chartData = useMemo(() => {
    if (!transactions || !isMounted) return [];

    // Parse the selected date to find the end point of our 6-month trend
    const [year, month] = selectedMonthDate.split('-').map(Number);
    const endDate = new Date(year, month - 1, 1);

    // Calculate the 6 months leading up to the selected end date
    const targetMonths = Array.from({ length: 6 }).map((_, i) => {
      return startOfMonth(subMonths(endDate, i));
    }).reverse();

    return targetMonths.map(monthDate => {
      const monthStr = format(monthDate, 'MMM yy');
      const totalSpent = transactions
        .filter(t => {
          const tDate = typeof t.date === 'string' ? parseISO(t.date) : new Date(t.date);
          return isSameMonth(tDate, monthDate) && t.amount < 0;
        })
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);

      return {
        month: monthStr,
        amount: totalSpent,
        fullDate: format(monthDate, 'MMMM yyyy'),
      };
    });
  }, [transactions, selectedMonthDate, isMounted]);

  if (!isMounted) return null;

  const currentMonthLabel = monthOptions.find(m => m.value === selectedMonthDate)?.label || 'Current';

  return (
    <Card className="shadow-sm border-none bg-card hover:shadow-lg transition-all duration-500 rounded-[1.5rem] overflow-hidden">
      <CardHeader className="flex flex-col items-start space-y-4 pb-2">
        <div>
          <CardTitle className="text-lg font-bold flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-primary" />
            Spending Trend
          </CardTitle>
          <CardDescription>Rolling 6-month history ending {currentMonthLabel}</CardDescription>
        </div>
        <div className="flex items-center gap-2 w-full sm:max-w-[200px]">
          <CalendarDays className="h-4 w-4 text-muted-foreground" />
          <Select value={selectedMonthDate} onValueChange={setSelectedMonthDate}>
            <SelectTrigger className="w-full h-9 text-xs font-bold uppercase tracking-widest bg-muted/30 border-none">
              <SelectValue placeholder="Select Month" />
            </SelectTrigger>
            <SelectContent>
              {monthOptions.map((option) => (
                <SelectItem key={option.value} value={option.value} className="text-xs font-medium">
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[250px] w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="trendLineGradient" x1="0" y1="0" x2="1" y2="0">
                  <stop offset="0%" stopColor="hsl(var(--primary))" />
                  <stop offset="100%" stopColor="hsl(var(--accent))" />
                </linearGradient>
                <linearGradient id="trendAreaGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.15} />
                  <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" opacity={0.1} />
              <XAxis 
                dataKey="month" 
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))', fontWeight: 600 }}
                dy={10}
              />
              <YAxis 
                hide 
              />
              <Tooltip 
                cursor={{ stroke: 'hsl(var(--primary))', strokeWidth: 1, strokeDasharray: '4 4' }}
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-background/95 backdrop-blur-md border border-primary/20 p-3 rounded-2xl shadow-2xl text-xs min-w-[140px] animate-in fade-in zoom-in-95">
                        <div className="flex items-center gap-2 mb-1.5 pb-1.5 border-b border-border/50">
                          <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                          <p className="font-bold text-muted-foreground uppercase tracking-widest text-[9px]">
                            {payload[0].payload.fullDate}
                          </p>
                        </div>
                        <p className="text-primary font-black text-sm">
                          ₹{payload[0].value?.toLocaleString('en-IN')}
                        </p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area
                type="monotone"
                dataKey="amount"
                stroke="url(#trendLineGradient)"
                strokeWidth={4}
                fillOpacity={1}
                fill="url(#trendAreaGradient)"
                animationDuration={1000}
                animationEasing="ease-in-out"
                activeDot={{ 
                  r: 6, 
                  strokeWidth: 4, 
                  stroke: 'hsl(var(--background))', 
                  fill: 'hsl(var(--primary))',
                  className: "filter drop-shadow-[0_0_8px_rgba(var(--primary),0.5)]"
                }}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
