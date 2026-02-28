"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Wallet, ShieldCheck, BrainCircuit, BarChart3, Loader2, ArrowRight } from 'lucide-react';
import { useAuth, initiateAnonymousSignIn, useUser, initiateEmailSignIn, initiateEmailSignUp } from '@/firebase';
import { cn } from '@/lib/utils';

export default function LandingPage() {
  const router = useRouter();
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const [isProcessing, setIsProcessing] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');

  useEffect(() => {
    if (user && !isUserLoading) {
      router.push('/dashboard');
    }
  }, [user, isUserLoading, router]);

  const handleAuth = (e: React.FormEvent) => {
    e.preventDefault();
    setIsProcessing(true);
    
    if (authMode === 'login') {
      initiateEmailSignIn(auth, email, password);
    } else {
      initiateEmailSignUp(auth, email, password);
    }
  };

  const handleAnonymousSignIn = () => {
    setIsProcessing(true);
    initiateAnonymousSignIn(auth);
  };

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#050811]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#050811] p-4 sm:p-8 lg:p-12 relative overflow-hidden">
      {/* Decorative Background Elements */}
      <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[40%] h-[40%] bg-accent/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-center relative z-10">
        <div className="space-y-6 animate-in fade-in slide-in-from-left-4 duration-1000 hidden lg:block">
          <div className="flex items-center gap-2 mb-2">
            <div className="w-10 h-10 bg-primary rounded-xl flex items-center justify-center shadow-[0_0_20px_rgba(var(--primary),0.3)]">
              <Wallet className="text-primary-foreground h-6 w-6" />
            </div>
            <span className="text-2xl font-black font-headline tracking-tighter text-white">SpendSmart</span>
          </div>
          
          <h1 className="text-4xl sm:text-6xl font-black font-headline leading-[1.1] text-white tracking-tighter">
            Architect Your <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary to-accent">Financial Future</span>
          </h1>
          
          <p className="text-base text-slate-400 leading-relaxed max-w-md font-medium">
            Next-gen asset management. Automated categorization and AI-driven pattern detection for high-velocity planning.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="flex items-start gap-3 p-3 bg-white/5 rounded-2xl border border-white/10 soft-shadow group hover:bg-white/10 transition-all">
              <div className="mt-1 p-2 bg-primary/20 rounded-lg text-primary group-hover:scale-110 transition-transform">
                <BrainCircuit className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-white text-xs">Neural Insights</h3>
                <p className="text-[10px] text-slate-400 leading-tight">Deep pattern recognition across assets.</p>
              </div>
            </div>
            <div className="flex items-start gap-3 p-3 bg-white/5 rounded-2xl border border-white/10 soft-shadow group hover:bg-white/10 transition-all">
              <div className="mt-1 p-2 bg-accent/20 rounded-lg text-accent group-hover:scale-110 transition-transform">
                <BarChart3 className="h-4 w-4" />
              </div>
              <div>
                <h3 className="font-bold text-white text-xs">Velocity Metrics</h3>
                <p className="text-[10px] text-slate-400 leading-tight">Real-time spending visualizations.</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex justify-center lg:justify-end animate-in fade-in slide-in-from-right-4 duration-1000">
          <Card className="w-full max-w-md bg-[#1e293b]/80 backdrop-blur-xl border-white/10 shadow-2xl relative overflow-hidden group">
            <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-primary via-accent to-primary animate-pulse" />
            
            <CardHeader className="space-y-1 pb-6">
              <div className="flex justify-between items-center mb-2">
                <div className="flex gap-1 bg-black/20 p-1 rounded-lg border border-white/5">
                  <button 
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className={cn(
                      "px-3 py-1 text-[10px] font-bold rounded-md transition-all uppercase tracking-widest",
                      authMode === 'login' ? "bg-primary text-white shadow-lg" : "text-slate-400 hover:text-white"
                    )}
                  >
                    Login
                  </button>
                  <button 
                    type="button"
                    onClick={() => setAuthMode('signup')}
                    className={cn(
                      "px-3 py-1 text-[10px] font-bold rounded-md transition-all uppercase tracking-widest",
                      authMode === 'signup' ? "bg-primary text-white shadow-lg" : "text-slate-400 hover:text-white"
                    )}
                  >
                    Sign Up
                  </button>
                </div>
              </div>
              <CardTitle className="text-2xl font-black text-white tracking-tighter">
                {authMode === 'login' ? 'Welcome Back' : 'Create Account'}
              </CardTitle>
              <CardDescription className="text-slate-400 font-medium text-xs">
                {authMode === 'login' 
                  ? 'Access your private financial dashboard' 
                  : 'Start your journey with secure AI insights'}
              </CardDescription>
            </CardHeader>

            <form onSubmit={handleAuth}>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="email" className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Email Address</Label>
                  <Input 
                    id="email" 
                    type="email" 
                    placeholder="name@company.com" 
                    className="bg-black/20 border-white/10 focus:border-primary/50 text-white h-10 text-sm"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required 
                  />
                </div>
                <div className="space-y-1.5">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="password" className="text-[10px] font-bold uppercase tracking-widest text-slate-400">Password</Label>
                    {authMode === 'login' && (
                      <button type="button" className="text-[9px] font-bold text-primary hover:text-primary/80 transition-colors uppercase tracking-widest">
                        Forgot?
                      </button>
                    )}
                  </div>
                  <Input 
                    id="password" 
                    type="password" 
                    className="bg-black/20 border-white/10 focus:border-primary/50 text-white h-10 text-sm"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required 
                  />
                </div>
                <div className="flex items-center space-x-2 pt-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-accent" />
                  <span className="text-[9px] font-bold uppercase tracking-widest text-slate-500">End-to-end encrypted storage</span>
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-3 pb-8">
                <Button className="w-full h-11 font-black text-xs uppercase tracking-widest bg-primary hover:bg-primary/90 shadow-[0_4px_15px_rgba(var(--primary),0.3)] group" type="submit" disabled={isProcessing}>
                  {isProcessing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                  {authMode === 'login' ? 'Authorize Session' : 'Establish Profile'}
                  {!isProcessing && <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />}
                </Button>

                <div className="relative w-full py-1">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-white/5" />
                  </div>
                  <div className="relative flex justify-center text-[9px] uppercase font-black tracking-[0.2em]">
                    <span className="bg-[#1e293b] px-2 text-slate-500">Or</span>
                  </div>
                </div>

                <Button 
                  variant="outline" 
                  className="w-full h-11 border-white/10 bg-transparent text-white hover:bg-white/5 font-bold text-[10px] uppercase tracking-widest"
                  onClick={handleAnonymousSignIn}
                  disabled={isProcessing}
                  type="button"
                >
                  Enter as Guest
                </Button>
              </CardFooter>
            </form>
          </Card>
        </div>
      </div>
      
      <footer className="mt-8 text-center text-[9px] font-black uppercase tracking-[0.3em] text-slate-600 relative z-10">
        <p>&copy; 2024 SpendSmart Terminal. Global Secure Network.</p>
      </footer>
    </div>
  );
}
