
"use client";

import { PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Target, ShieldCheck, Wallet, ArrowDownCircle } from 'lucide-react';
import { CountUp } from '@/components/ui/count-up';

interface SavingsGaugeProps {
  current: number; // This is the OUTFLOW (Spent)
  goal: number;    // This is the BUDGET (Limit)
}

export function SavingsGauge({ current, goal }: SavingsGaugeProps) {
  // We want to show how much of the BUDGET is used by the OUTFLOW
  const percentage = goal > 0 ? Math.min(100, Math.max(0, (current / goal) * 100)) : 0;
  const remainingPercent = 100 - percentage;
  
  // Data for the gauge: [Spent portion, Remaining portion]
  const data = [
    { name: 'Spent', value: percentage },
    { name: 'Remaining', value: remainingPercent },
  ];

  const COLORS = [
    percentage > 90 ? 'hsl(var(--destructive))' : percentage > 70 ? '#fbbf24' : 'hsl(var(--primary))',
    'hsl(var(--muted))'
  ];

  return (
    <Card className="soft-shadow border-none bg-card hover:translate-y-[-2px] transition-all duration-300 overflow-hidden">
      <CardHeader className="pb-0">
        <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground flex items-center gap-2">
          <Target className="h-3.5 w-3.5 text-primary" />
          Budget Remaining Meter
        </CardTitle>
      </CardHeader>
      <CardContent className="flex flex-col items-center">
        <div className="h-[200px] w-full relative">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="80%"
                startAngle={180}
                endAngle={0}
                innerRadius={75}
                outerRadius={100}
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
          <div className="absolute inset-0 flex flex-col items-center justify-end pb-10">
            <span className="text-4xl font-black tracking-tighter">
              <CountUp end={remainingPercent} decimals={0} suffix="%" duration={800} />
            </span>
            <span className="text-[9px] font-bold uppercase text-muted-foreground tracking-widest">
              Remaining
            </span>
          </div>
        </div>

        <div className="w-full grid grid-cols-2 gap-4 mt-2 border-t pt-4">
          <div className="text-center space-y-1">
            <div className="flex items-center justify-center gap-1 opacity-70">
              <ArrowDownCircle className="h-2.5 w-2.5 text-rose-500" />
              <p className="text-[8px] font-bold uppercase text-muted-foreground tracking-tighter">Outflow</p>
            </div>
            <p className="text-sm font-black">₹<CountUp end={current} duration={800} /></p>
          </div>
          <div className="text-center space-y-1">
            <div className="flex items-center justify-center gap-1 opacity-70">
              <Wallet className="h-2.5 w-2.5 text-primary" />
              <p className="text-[8px] font-bold uppercase text-muted-foreground tracking-tighter">Budget</p>
            </div>
            <p className="text-sm font-black text-primary">₹<CountUp end={goal} duration={800} /></p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
