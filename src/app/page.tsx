
"use client";

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Wallet, ShieldCheck, BrainCircuit, BarChart3 } from 'lucide-react';

export default function LandingPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    // Simulate auth
    setTimeout(() => {
      router.push('/dashboard');
    }, 1000);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background p-4 sm:p-8">
      <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
        <div className="space-y-8 animate-in fade-in slide-in-from-left-4 duration-700">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center">
              <Wallet className="text-primary-foreground h-6 w-6" />
            </div>
            <span className="text-2xl font-bold font-headline tracking-tight">SpendSmart</span>
          </div>
          
          <h1 className="text-5xl font-extrabold font-headline leading-tight">
            Take Control of Your <span className="text-primary">Wealth</span> with AI
          </h1>
          
          <p className="text-lg text-muted-foreground leading-relaxed max-w-lg">
            SpendSmart Planner uses advanced AI to automatically categorize your spending, detect overspending patterns, and generate a custom budget that works for your lifestyle.
          </p>

          <div className="grid grid-cols-2 gap-6">
            <div className="flex items-start gap-3">
              <div className="mt-1 p-2 bg-accent/10 rounded-lg text-accent">
                <BrainCircuit className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold">AI Insights</h3>
                <p className="text-sm text-muted-foreground">Smart categorization and pattern detection.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="mt-1 p-2 bg-accent/10 rounded-lg text-accent">
                <BarChart3 className="h-5 w-5" />
              </div>
              <div>
                <h3 className="font-semibold">Visual Analytics</h3>
                <p className="text-sm text-muted-foreground">Deep dives into your spending habits.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-center lg:justify-end animate-in fade-in slide-in-from-right-4 duration-700">
          <Card className="w-full max-w-md shadow-2xl border-none">
            <CardHeader className="space-y-1">
              <CardTitle className="text-2xl font-headline font-bold">Sign In</CardTitle>
              <CardDescription>
                Enter your details below to access your planner
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleLogin}>
              <CardContent className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="email">Email</Label>
                  <Input id="email" type="email" placeholder="m@example.com" required />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="password">Password</Label>
                  <Input id="password" type="password" required />
                </div>
                <div className="flex items-center space-x-2">
                  <ShieldCheck className="h-4 w-4 text-primary" />
                  <span className="text-xs text-muted-foreground">Your data is encrypted and secure</span>
                </div>
              </CardContent>
              <CardFooter>
                <Button className="w-full h-11" type="submit" disabled={isLoading}>
                  {isLoading ? "Authenticating..." : "Sign In"}
                </Button>
              </CardFooter>
            </form>
          </Card>
        </div>
      </div>
      
      <footer className="mt-12 text-center text-sm text-muted-foreground">
        <p>&copy; 2024 SpendSmart Planner. Built for the NextGen Hackathon.</p>
      </footer>
    </div>
  );
}
