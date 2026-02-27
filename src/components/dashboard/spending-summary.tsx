
"use client";

import { useState, useEffect } from 'react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Transaction } from '@/lib/mock-data';

interface SpendingSummaryProps {
  transactions: Transaction[];
}

export function SpendingSummary({ transactions }: SpendingSummaryProps) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // Filter only expenses (negative amounts) and convert to positive for the pie chart
  const categoryData = transactions
    .filter(t => t.amount < 0)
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

  if (!isMounted) {
    return (
      <Card className="col-span-1 shadow-sm h-full">
        <CardHeader>
          <CardTitle>Spending by Category</CardTitle>
          <CardDescription>Visual breakdown of your monthly expenses</CardDescription>
        </CardHeader>
        <CardContent className="h-[300px] flex items-center justify-center">
          <div className="w-32 h-32 rounded-full border-4 border-muted border-t-primary animate-spin" />
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="col-span-1 shadow-sm h-full">
      <CardHeader>
        <CardTitle>Spending by Category</CardTitle>
        <CardDescription>Visual breakdown of your monthly expenses</CardDescription>
      </CardHeader>
      <CardContent className="h-[350px]">
        {categoryData.length > 0 ? (
          <>
            <div className="h-[250px] w-full">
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
                    animationDuration={800}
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
                            <p className="text-primary font-mono">₹{(payload[0].value as number).toLocaleString('en-IN', { minimumFractionDigits: 2 })}</p>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2 overflow-y-auto max-h-[80px] px-2">
              {categoryData.map((item, index) => (
                <div key={item.name} className="flex items-center gap-2 text-[10px] font-medium">
                  <div className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                  <span className="truncate opacity-80">{item.name}</span>
                </div>
              ))}
            </div>
          </>
        ) : (
          <div className="h-full flex flex-col items-center justify-center text-center space-y-2 text-muted-foreground p-8">
            <div className="w-12 h-12 bg-muted rounded-full flex items-center justify-center opacity-20">
              <div className="w-8 h-8 rounded-full border-4 border-current" />
            </div>
            <p className="text-sm font-bold">No expense data</p>
            <p className="text-[10px]">Add some expenses to see your spending breakdown.</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
