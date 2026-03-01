"use client";

import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Target, ShieldCheck } from 'lucide-react';
import { CountUp } from '@/components/ui/count-up';

interface SavingsGaugeProps {
  current: number;
  goal: number;
}

export function SavingsGauge({ current, goal }: SavingsGaugeProps) {
  // Ensure we don't divide by zero and cap the percentage at 100% for the visual
  const percentage = goal > 0 ? Math.min(100, Math.max(0, (current / goal) * 100)) : 0;
  
  // Data for the gauge: [Filled portion, Remaining portion]
  const data = [
    { name: 'Progress', value: percentage },
    { name: 'Remaining', value: 100 - percentage },
  ];

  const COLORS = ['hsl(var(--primary))', 'hsl(var(--muted))'];

  return (
    <Card className="soft-shadow border-none bg-card hover:translate-y-[-2px] transition-all duration-300 overflow-hidden">
      <CardHeader className="pb-0">
        <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
          <ShieldCheck className="h-3.5 w-3.5 text-primary" />
          Savings Goal Meter
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center">
        <div className="h-[180px] w-full relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="80%"
                startAngle={180}
                endAngle={0}
                innerRadius={70}
                outerRadius={95}
                paddingAngle={0}
                dataKey="value"
                stroke="none"
              >
                {data.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                ))}
              </Pie>
            </PieChart>
          </ResponsiveContainer>
          
          {/* Central Progress Indicator */}
          <div className="absolute inset-0 flex flex-col items-center justify-end pb-8">
            <span className="text-3xl font-black tracking-tighter">
              <CountUp end={percentage} decimals={0} suffix="%" duration={800} />
            </span>
            <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-widest">
              Achieved
            </span>
          </div>
        </div>

        <div className="w-full grid grid-cols-2 gap-4 mt-2 border-t pt-4">
          <div className="text-center">
            <p className="text-[9px] font-bold uppercase text-muted-foreground tracking-tighter mb-1">Current Savings</p>
            <p className="text-sm font-black">₹<CountUp end={current} duration={800} /></p>
          </div>
          <div className="text-center">
            <p className="text-[9px] font-bold uppercase text-muted-foreground tracking-tighter mb-1">Target Goal</p>
            <p className="text-sm font-black text-primary">₹<CountUp end={goal} duration={800} /></p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}