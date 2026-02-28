
"use client";

import { useMemo, useState, useEffect } from 'react';
import {
  LineChart,
  Line,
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
  const [view, setView] = useState<string>("line");

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Generate last 6 months for the selector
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

  // Calculate daily spending for the line chart
  const lineData = useMemo(() => {
    if (!transactions || !isMounted) return [];

    const [year, month] = selectedMonthDate.split('-').map(Number);
    const targetDate = new Date(year, month - 1, 1);
    
    const start = startOfMonth(targetDate);
    const end = endOfMonth(targetDate);
    
    const daysInMonth = eachDayOfInterval({ start, end });

    return daysInMonth.map(day => {
      const dailyTotal = transactions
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

  // Calculate category-wise breakdown for the bar chart
  const barData = useMemo(() => {
    if (!transactions || !isMounted) return [];

    const [year, month] = selectedMonthDate.split('-').map(Number);
    const targetMonthDate = new Date(year, month - 1, 1);

    const categories: Record<string, number> = {};
    
    transactions.forEach(t => {
      const tDate = typeof t.date === 'string' ? parseISO(t.date) : new Date(t.date);
      if (isSameMonth(tDate, targetMonthDate) && t.amount < 0) {
        const cat = t.category || 'Misc';
        categories[cat] = (categories[cat] || 0) + Math.abs(t.amount);
      }
    });

    return Object.entries(categories)
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount);
  }, [transactions, selectedMonthDate, isMounted]);

  if (!isMounted) return null;

  const currentMonthLabel = monthOptions.find(m => m.value === selectedMonthDate)?.label || 'Current Month';

  return (
    <Card className="shadow-sm border-none bg-card hover:shadow-lg transition-all duration-500">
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
            <TabsList className="grid w-full grid-cols-2 h-9 bg-muted/30">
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
        <div className="h-[280px] w-full mt-4">
          <ResponsiveContainer width="100%" height="100%">
            {view === 'line' ? (
              <LineChart data={lineData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" opacity={0.4} />
                <XAxis 
                  dataKey="dayNumber" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                  interval={Math.floor(lineData.length / 7)}
                />
                <YAxis 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                  tickFormatter={(value) => `₹${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`}
                />
                <Tooltip 
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-popover border p-3 rounded-lg shadow-xl text-xs border-primary/20">
                          <p className="font-bold text-muted-foreground mb-1 uppercase tracking-widest">{payload[0].payload.date}</p>
                          <p className="text-primary font-black text-sm">₹{payload[0].value?.toLocaleString('en-IN')}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="amount"
                  stroke="hsl(var(--primary))"
                  strokeWidth={3}
                  dot={{ r: 0 }}
                  activeDot={{ r: 6, strokeWidth: 0, fill: 'hsl(var(--primary))' }}
                  animationDuration={600}
                />
              </LineChart>
            ) : (
              <BarChart data={barData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" opacity={0.4} />
                <XAxis 
                  dataKey="name" 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 9, fill: 'hsl(var(--muted-foreground))', fontWeight: 'bold' }}
                  interval={0}
                  tickFormatter={(value) => value.length > 8 ? `${value.substring(0, 8)}...` : value}
                />
                <YAxis 
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                  tickFormatter={(value) => `₹${value >= 1000 ? (value / 1000).toFixed(0) + 'k' : value}`}
                />
                <Tooltip 
                  cursor={{ fill: 'hsl(var(--primary))', opacity: 0.05 }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-popover border p-3 rounded-lg shadow-xl text-xs border-primary/20">
                          <p className="font-bold text-muted-foreground mb-1 uppercase tracking-widest">{payload[0].payload.name}</p>
                          <p className="text-primary font-black text-sm">₹{payload[0].value?.toLocaleString('en-IN')}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar 
                  dataKey="amount" 
                  radius={[4, 4, 0, 0]}
                  animationDuration={600}
                >
                  {barData.map((entry, index) => (
                    <Cell 
                      key={`cell-${index}`} 
                      fill={COLORS[index % COLORS.length]} 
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
