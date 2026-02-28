
"use client";

import { useState, useEffect, useMemo } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { isSameMonth, parseISO } from 'date-fns';

interface SpendingSummaryProps {
  transactions: any[];
}

export function SpendingSummary({ transactions }: SpendingSummaryProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const categoryData = useMemo(() => {
    const now = new Date();
    return transactions
      .filter(t => {
        const tDate = typeof t.date === 'string' ? parseISO(t.date) : new Date(t.date);
        return t.amount < 0 && isSameMonth(tDate, now);
      })
      .reduce((acc, curr) => {
        const existing = acc.find(item => item.name === curr.category);
        const absAmount = Math.abs(curr.amount);
        if (existing) {
          existing.value += absAmount;
        } else {
          acc.push({ name: curr.category, value: absAmount });
        }
        return acc;
      }, [] as { name: string; value: number }[])
      .sort((a, b) => b.value - a.value);
  }, [transactions]);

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

  if (!isMounted) return null;

  return (
    <Card className="col-span-1 shadow-sm border-none bg-card hover:shadow-lg transition-all duration-500">
      <CardHeader>
        <CardTitle className="text-lg font-bold">Category Distribution</CardTitle>
        <CardDescription>Breakdown for {new Date().toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}</CardDescription>
      </CardHeader>
      <CardContent className="h-[300px]">
        {categoryData.length > 0 ? (
          <>
            <div className="h-[220px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                    animationBegin={0}
                    animationDuration={600}
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        return (
                          <div className="bg-popover border p-2 rounded-md shadow-md text-xs">
                            <p className="font-bold">{payload[0].name}</p>
                            <p className="text-primary font-black">₹{(payload[0].value as number).toLocaleString('en-IN')}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-4 overflow-y-auto max-h-[60px] px-2">
              {categoryData.map((item, index) => (
                <div key={item.name} className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-tight">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="truncate text-muted-foreground">{item.name}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-2 text-muted-foreground p-8">
            <p className="text-sm font-bold uppercase tracking-widest opacity-20">No monthly data</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
