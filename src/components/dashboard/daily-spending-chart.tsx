"use client";

import { useMemo, useState, useEffect } from 'react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, parseISO, subMonths, isSameMonth } from 'date-fns';
import { CalendarDays, LineChart as LineIcon, BarChart3 } from 'lucide-react';

interface DailySpendingChartProps {
  transactions: any[];
}

const COLORS = [
  'hsl(var(--primary))',
  'hsl(var(--accent))',
  '#4ade80',
  '#f87171',
  '#fbbf24',
  '#818cf8',
  '#c084fc',
  '#2dd4bf',
  '#f472b6',
];

export function DailySpendingChart({ transactions }: DailySpendingChartProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [selectedMonthDate, setSelectedMonthDate] = useState<string>(format(new Date(), 'yyyy-MM'));
  const [view, setView] = useState<string>("bar");

  useEffect(() => {
    setIsMounted(true);
  }, []);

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

  const dailyData = useMemo(() => {
    if (!isMounted) return [];

    const [year, month] = selectedMonthDate.split('-').map(Number);
    const targetDate = new Date(year, month - 1, 1);
    
    const start = startOfMonth(targetDate);
    const end = endOfMonth(targetDate);
    
    const daysInMonth = eachDayOfInterval({ start, end });

    return daysInMonth.map(day => {
      const dailyTotal = (transactions || [])
        .filter(t => {
          const tDate = typeof t.date === 'string' ? parseISO(t.date) : new Date(t.date);
          return isSameDay(tDate, day) && t.amount < 0;
        })
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);

      return {
        date: format(day, 'dd MMM'),
        dayNumber: format(day, 'd'),
        amount: dailyTotal,
      };
    });
  }, [transactions, selectedMonthDate, isMounted]);

  const barData = useMemo(() => {
    if (!isMounted) return [];

    const [year, month] = selectedMonthDate.split('-').map(Number);
    const targetMonthDate = new Date(year, month - 1, 1);

    const categories: Record<string, number> = {};
    
    if (transactions && transactions.length > 0) {
      transactions.forEach(t => {
        const tDate = typeof t.date === 'string' ? parseISO(t.date) : new Date(t.date);
        if (isSameMonth(tDate, targetMonthDate) && t.amount < 0) {
          const cat = t.category || 'Misc';
          categories[cat] = (categories[cat] || 0) + Math.abs(t.amount);
        }
      });
    }

    const result = Object.entries(categories)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);

    // If empty, return a placeholder to keep the chart structure
    return result.length > 0 ? result : [{ name: 'None', amount: 0 }];
  }, [transactions, selectedMonthDate, isMounted]);

  if (!isMounted) return null;

  const currentMonthLabel = monthOptions.find(m => m.value === selectedMonthDate)?.label || 'Current Month';

  return (
    <Card className="border-none bg-card rounded-[1.5rem] overflow-hidden soft-shadow">
      <CardHeader className="flex flex-col lg:flex-row items-start lg:items-center justify-between space-y-4 lg:space-y-0 pb-2">
        <div className="space-y-1">
          <CardTitle className="text-lg font-bold flex items-center gap-2">
            Spending Analysis
          </CardTitle>
          <CardDescription>
            {view === 'line' ? 'Daily outflow velocity' : 'Category-wise breakdown'} for {currentMonthLabel}
          </CardDescription>
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full lg:w-auto">
          <Tabs value={view} onValueChange={setView} className="w-auto">
            <TabsList className="grid w-full grid-cols-2 h-9 bg-muted/30 p-1">
              <TabsTrigger value="line" className="text-[10px] font-bold uppercase tracking-widest gap-2">
                <LineIcon className="h-3.5 w-3.5" /> Daily
              </TabsTrigger>
              <TabsTrigger value="bar" className="text-[10px] font-bold uppercase tracking-widest gap-2">
                <BarChart3 className="h-3.5 w-3.5" /> Category
              </TabsTrigger>
            </TabsList>
          </Tabs>

          <div className="flex items-center gap-2 flex-1 sm:flex-none">
            <CalendarDays className="h-4 w-4 text-muted-foreground hidden sm:block" />
            <Select value={selectedMonthDate} onValueChange={setSelectedMonthDate}>
              <SelectTrigger className="w-full sm:w-[160px] h-9 text-xs font-bold uppercase tracking-tighter bg-muted/30 border-none">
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
        </div>
      </CardHeader>
      <CardContent>
        <div className="h-[300px] w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            {view === 'line' ? (
              <AreaChart data={dailyData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="lineGradient" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="hsl(var(--primary))" />
                    <stop offset="100%" stopColor="hsl(var(--accent))" />
                  </linearGradient>
                  <linearGradient id="areaGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.15} />
                    <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" opacity={0.1} />
                <XAxis 
                  dataKey="dayNumber" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))', fontWeight: 500 }}
                  interval={Math.floor(dailyData.length / 8)}
                  dy={10}
                />
                <YAxis 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))', fontWeight: 500 }}
                  tickFormatter={(value) => `₹${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`}
                  dx={-10}
                  domain={[0, 'auto']}
                  allowDataOverflow={false}
                />
                <Tooltip 
                  cursor={{ stroke: 'hsl(var(--primary))', strokeWidth: 1, strokeDasharray: '4 4' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-background/95 backdrop-blur-md border border-primary/20 p-3 rounded-2xl shadow-2xl text-xs min-w-[120px] animate-in fade-in zoom-in-95">
                          <div className="flex items-center gap-2 mb-1.5 pb-1.5 border-b border-border/50">
                            <div className="w-1.5 h-1.5 rounded-full bg-primary animate-pulse" />
                            <p className="font-bold text-muted-foreground uppercase tracking-widest text-[9px]">
                              {payload[0].payload.date}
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
                  stroke="url(#lineGradient)"
                  strokeWidth={4}
                  fill="url(#areaGradient)"
                  animationDuration={800}
                  animationEasing="ease-in-out"
                  activeDot={{ 
                    r: 6, 
                    strokeWidth: 4, 
                    stroke: 'hsl(var(--background))', 
                    fill: 'hsl(var(--primary))'
                  }}
                  dot={false}
                />
              </AreaChart>
            ) : (
              <BarChart data={barData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" opacity={0.1} />
                <XAxis 
                  dataKey="name" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))', fontWeight: 'bold' }}
                  interval={0}
                  tickFormatter={(value) => value.length > 8 ? `${value.substring(0, 8)}...` : value}
                  dy={10}
                />
                <YAxis 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))', fontWeight: 500 }}
                  tickFormatter={(value) => `₹${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`}
                  dx={-10}
                  domain={[0, 'auto']}
                />
                <Tooltip 
                  cursor={{ fill: 'hsl(var(--primary))', opacity: 0.03 }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-background/95 backdrop-blur-md border border-primary/20 p-3 rounded-2xl shadow-2xl text-xs min-w-[120px] animate-in fade-in zoom-in-95">
                          <div className="flex items-center gap-2 mb-1.5 pb-1.5 border-b border-border/50">
                            <div className="w-1.5 h-1.5 rounded-full bg-accent" />
                            <p className="font-bold text-muted-foreground uppercase tracking-widest text-[9px]">
                              {payload[0].payload.name}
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
                <Bar 
                  dataKey="amount" 
                  radius={0}
                  animationDuration={800}
                  barSize={30}
                >
                  {barData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={entry.amount === 0 ? 'transparent' : COLORS[index % COLORS.length]} 
                      className="transition-all duration-300 hover:opacity-80"
                    />
                  ))}
                </Bar>
              </BarChart>
            )}
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
