"use client";

import { useMemo, useState, useEffect } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, parseISO, subMonths, isSameMonth } from 'date-fns';
import { CalendarDays } from 'lucide-react';

interface DailySpendingChartProps {
  transactions: any[];
}

export function DailySpendingChart({ transactions }: DailySpendingChartProps) {
  const [isMounted, setIsMounted] = useState(false);
  const [selectedMonthDate, setSelectedMonthDate] = useState<string>(format(new Date(), 'yyyy-MM'));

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

  const chartData = useMemo(() => {
    if (!transactions || !isMounted) return [];

    const [year, month] = selectedMonthDate.split('-').map(Number);
    const targetDate = new Date(year, month - 1, 1);
    
    const start = startOfMonth(targetDate);
    const end = endOfMonth(targetDate);
    
    // Generate all days for the selected month
    const daysInMonth = eachDayOfInterval({ start, end });

    return daysInMonth.map(day => {
      const dailyTotal = transactions
        .filter(t => {
          const tDate = typeof t.date === 'string' ? parseISO(t.date) : new Date(t.date);
          // Only count expenses (negative amounts) for the specific day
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

  if (!isMounted) return null;

  const currentMonthLabel = monthOptions.find(m => m.value === selectedMonthDate)?.label || 'Current Month';

  return (
    <Card className="shadow-sm border-none bg-card hover:shadow-lg transition-all duration-300">
      <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between space-y-4 sm:space-y-0 pb-2">
        <div>
          <CardTitle className="text-lg font-bold flex items-center gap-2">
            Daily Spending Velocity
          </CardTitle>
          <CardDescription>
            Daily outflow for {currentMonthLabel}
          </CardDescription>
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <CalendarDays className="h-4 w-4 text-muted-foreground" />
          <Select value={selectedMonthDate} onValueChange={setSelectedMonthDate}>
            <SelectTrigger className="w-full sm:w-[180px] h-9 text-xs font-semibold bg-muted/30 border-none">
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
            <LineChart data={chartData} margin={{ top: 5, right: 5, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" opacity={0.4} />
              <XAxis 
                dataKey="dayNumber" 
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
                interval={Math.floor(chartData.length / 7)}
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
                      <div className="bg-popover border p-3 rounded-lg shadow-xl text-xs">
                        <p className="font-bold text-muted-foreground mb-1">{payload[0].payload.date}</p>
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
                animationDuration={1000}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
