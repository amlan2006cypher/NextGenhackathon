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
import { format, subMonths, startOfMonth, isSameMonth, parseISO } from 'date-fns';

interface MonthlyTrendChartProps {
  transactions: any[];
}

export function MonthlyTrendChart({ transactions }: MonthlyTrendChartProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const chartData = useMemo(() => {
    if (!transactions) return [];

    const last6Months = Array.from({ length: 6 }).map((_, i) => {
      return startOfMonth(subMonths(new Date(), i));
    }).reverse();

    return last6Months.map(monthDate => {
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
      };
    });
  }, [transactions]);

  if (!isMounted) return null;

  return (
    <Card className="shadow-sm border-none bg-card hover:shadow-lg transition-all duration-300">
      <CardHeader>
        <CardTitle className="text-lg font-bold">Spending Trend</CardTitle>
        <CardDescription>Overall outflow over the last 6 months</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={chartData} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
              <defs>
                <linearGradient id="colorAmount" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.3} />
                  <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="hsl(var(--muted))" />
              <XAxis 
                dataKey="month" 
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 10, fill: 'hsl(var(--muted-foreground))' }}
              />
              <YAxis 
                hide 
              />
              <Tooltip 
                content={({ active, payload }) => {
                  if (active && payload && payload.length) {
                    return (
                      <div className="bg-popover border p-2 rounded-md shadow-md text-xs">
                        <p className="font-bold text-muted-foreground">{payload[0].payload.month}</p>
                        <p className="text-primary font-black">₹{payload[0].value?.toLocaleString('en-IN')}</p>
                      </div>
                    );
                  }
                  return null;
                }}
              />
              <Area
                type="monotone"
                dataKey="amount"
                stroke="hsl(var(--primary))"
                strokeWidth={3}
                fillOpacity={1}
                fill="url(#colorAmount)"
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </CardContent>
    </Card>
  );
}
