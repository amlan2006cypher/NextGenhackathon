
"use client";

import { useState, useMemo } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { Label } from '@/components/ui/label';
import { Calculator, ArrowRight, TrendingDown, Sparkles } from 'lucide-react';
import { cn } from '@/lib/utils';

interface WhatIfCalculatorProps {
  categorySpending: Record<string, number>;
  budgets: any[];
  globalGoal: number;
}

export function WhatIfCalculator({ categorySpending, budgets, globalGoal }: WhatIfCalculatorProps) {
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("");
  const [reductionPercent, setReductionPercent] = useState<number>(10);

  const analysis = useMemo(() => {
    if (!selectedCategoryId) return null;

    const currentSpent = categorySpending[selectedCategoryId] || 0;
    const savings = currentSpent * (reductionPercent / 100);
    
    // Calculate current total spent across all categories
    const totalSpent = Object.values(categorySpending).reduce((a, b) => a + b, 0);
    const currentMargin = globalGoal - totalSpent;
    const newMargin = currentMargin + savings;

    const categoryName = budgets.find(b => b.id === selectedCategoryId)?.categoryName || selectedCategoryId;

    return {
      categoryName,
      savings,
      newMargin,
      currentSpent
    };
  }, [selectedCategoryId, reductionPercent, categorySpending, globalGoal, budgets]);

  return (
    <Card className="shadow-lg border-accent/20 bg-accent/5 overflow-hidden">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg flex items-center gap-2">
          <Calculator className="h-5 w-5 text-accent" />
          What-If Simulator
        </CardTitle>
        <CardDescription className="text-[10px] uppercase font-bold tracking-tight">
          Visualize the impact of your discipline
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div className="space-y-2">
            <Label className="text-xs font-bold uppercase text-muted-foreground">Select Category</Label>
            <Select onValueChange={setSelectedCategoryId} value={selectedCategoryId}>
              <SelectTrigger className="bg-background/50 border-accent/20 h-9 text-xs">
                <SelectValue placeholder="Choose a goal..." />
              </SelectTrigger>
              <SelectContent>
                {budgets.map((b) => (
                  <SelectItem key={b.id} value={b.id} className="text-xs">
                    {b.categoryName || b.id}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-4 pt-2">
            <div className="flex justify-between items-center">
              <Label className="text-xs font-bold uppercase text-muted-foreground">Reduction: {reductionPercent}%</Label>
              <TrendingDown className="h-4 w-4 text-accent" />
            </div>
            <Slider
              value={[reductionPercent]}
              onValueChange={(val) => setReductionPercent(val[0])}
              max={100}
              step={5}
              className="py-2"
            />
          </div>
        </div>

        {analysis ? (
          <div className="p-4 bg-background/60 rounded-xl border border-accent/20 space-y-3 animate-in fade-in zoom-in-95 duration-300">
            <div className="flex items-center gap-2 text-xs text-muted-foreground italic mb-1">
              <Sparkles className="h-3 w-3 text-accent" />
              If you reduce {analysis.categoryName} by {reductionPercent}%:
            </div>
            
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Extra Savings</p>
                <p className="text-lg font-black text-green-600">
                  +₹{Math.round(analysis.savings).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="space-y-1">
                <p className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">New Margin</p>
                <p className="text-lg font-black text-primary">
                  ₹{Math.round(analysis.newMargin).toLocaleString('en-IN')}
                </p>
              </div>
            </div>

            <div className="pt-2 border-t border-accent/10 flex items-center justify-between">
              <span className="text-[10px] font-medium text-muted-foreground">Current Spending</span>
              <span className="text-[10px] font-bold">₹{analysis.currentSpent.toLocaleString('en-IN')}</span>
            </div>
          </div>
        ) : (
          <div className="p-8 text-center border border-dashed rounded-xl opacity-40">
            <p className="text-[10px] font-bold uppercase tracking-widest">Select a category to start simulation</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
