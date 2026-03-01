"use client";

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { BrainCircuit, Sparkles } from 'lucide-react';

interface AIInsightsProps {
  transactions: any[];
}

/**
 * AIInsights Component
 * 
 * Provides a dedicated space for AI-driven spending analysis.
 * Currently implemented as a placeholder to allow for future API integration.
 */
export function AIInsights({ transactions }: AIInsightsProps) {
  return (
    <Card className="soft-shadow border-none bg-card rounded-[1.5rem] overflow-hidden hover:translate-y-[-2px] transition-all duration-500">
      <CardHeader className="p-6 border-b border-border/10">
        <CardTitle className="text-lg font-bold flex items-center gap-2">
          <BrainCircuit className="h-5 w-5 text-primary" />
          AI Insights
        </CardTitle>
        <CardDescription className="text-xs font-medium">Personalized behavioral patterns</CardDescription>
      </CardHeader>
      <CardContent className="p-8 flex flex-col items-center justify-center text-center space-y-4">
        <div className="w-16 h-16 bg-primary/5 rounded-full flex items-center justify-center">
          <Sparkles className="h-8 w-8 text-primary/30" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-bold">Smart Analysis Pending</p>
          <p className="text-[11px] text-muted-foreground leading-relaxed max-w-[220px]">
            We&apos;re learning your spending habits. Insights will appear here automatically as your transaction history grows.
          </p>
        </div>
      </CardContent>
    </Card>
  );
}
