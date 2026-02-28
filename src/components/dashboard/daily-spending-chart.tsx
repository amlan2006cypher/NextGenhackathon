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
import { format, startOfMonth, endOfMonth, eachDayOfInterval, isSameDay, parseISO } from 'date-fns';

interface DailySpendingChartProps {
  transactions: any[];
}

export function DailySpendingChart({ transactions }: DailySpendingChartProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const chartData = useMemo(() => {
    if (!transactions) return [];

    const now = new Date();
    const start = startOfMonth(now);
    const end = endOfMonth(now);
    
    // Generate all days for the current month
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
  }, [transactions]);

  if (!isMounted) return null;

  return (
    <Card className="shadow-sm border-none bg-card hover:shadow-lg transition-all duration-300">
      <CardHeader>
        <CardTitle className="text-lg font-bold flex items-center gap-2">
          Daily Spending Velocity
        </CardTitle>
        <CardDescription>
          Daily outflow for {format(new Date(), 'MMMM yyyy')}
        </CardDescription>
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
                interval={4}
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
                animationDuration={1500}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
