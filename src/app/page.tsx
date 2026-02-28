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
    <div className="min-h-screen flex flex-col items-center justify-center bg-[#050811] p-6 lg:p-12 relative overflow-hidden selection:bg-primary/30">
      {/* Premium Radial Gradients */}
      <div className="absolute top-[-20%] left-[-10%] w-[60%] h-[60%] bg-primary/20 rounded-full blur-[160px] pointer-events-none animate-pulse duration-[10s]" />
      <div className="absolute bottom-[-20%] right-[-10%] w-[50%] h-[50%] bg-accent/15 rounded-full blur-[140px] pointer-events-none" />

      <div className="max-w-6xl w-full grid grid-cols-1 lg:grid-cols-2 gap-12 lg:gap-24 items-center relative z-10">
        
        {/* Left Side: Minimal Branding & Value Prop */}
        <div className="space-y-8 animate-in fade-in slide-in-from-left-8 duration-1000 hidden lg:block">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-primary/20 backdrop-blur-md rounded-xl flex items-center justify-center border border-primary/20">
              <Wallet className="text-primary h-5 w-5" />
            </div>
            <span className="text-xl font-bold tracking-tight text-white/90">SpendSmart</span>
          </div>
          
          <div className="space-y-4">
            <h1 className="text-5xl font-extrabold leading-[1.1] text-white tracking-tight">
              Design your <br />
              <span className="text-transparent bg-clip-text bg-gradient-to-r from-primary via-indigo-400 to-accent">financial future.</span>
            </h1>
            <p className="text-lg text-slate-400 leading-relaxed max-w-md font-medium">
              A premium asset management terminal designed for high-velocity planning and automated insights.
            </p>
          </div>

          <div className="flex items-center gap-8 pt-4">
            <div className="space-y-1">
              <p className="text-2xl font-bold text-white">99.9%</p>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Uptime Reliability</p>
            </div>
            <div className="w-px h-10 bg-white/10" />
            <div className="space-y-1">
              <p className="text-2xl font-bold text-white">AES-256</p>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-500">Encryption Standard</p>
            </div>
          </div>
        </div>

        {/* Right Side: Glassmorphism Auth Card */}
        <div className="flex justify-center lg:justify-end animate-in fade-in slide-in-from-right-8 duration-1000">
          <Card className="w-full max-w-md bg-[#1e293b]/40 backdrop-blur-2xl border-white/5 shadow-2xl relative overflow-hidden rounded-[2rem]">
            <div className="absolute top-0 left-0 w-full h-[1px] bg-gradient-to-r from-transparent via-primary/50 to-transparent" />
            
            <CardHeader className="space-y-2 pb-8 pt-10">
              <div className="flex justify-between items-center mb-4">
                <div className="flex p-1 bg-black/20 rounded-full border border-white/5">
                  <button 
                    type="button"
                    onClick={() => setAuthMode('login')}
                    className={cn(
                      "px-6 py-1.5 text-xs font-bold rounded-full transition-all tracking-tight",
                      authMode === 'login' ? "bg-white text-black shadow-lg" : "text-slate-400 hover:text-white"
                    )}
                  >
                    Log In
                  </button>
                  <button 
                    type="button"
                    onClick={() => setAuthMode('signup')}
                    className={cn(
                      "px-6 py-1.5 text-xs font-bold rounded-full transition-all tracking-tight",
                      authMode === 'signup' ? "bg-white text-black shadow-lg" : "text-slate-400 hover:text-white"
                    )}
                  >
                    Join
                  </button>
                </div>
              </div>
              <CardTitle className="text-3xl font-bold text-white tracking-tight">
                {authMode === 'login' ? 'Welcome back' : 'Get started'}
              </CardTitle>
              <CardDescription className="text-slate-400 font-medium">
                {authMode === 'login' 
                  ? 'Sign in to access your terminal.' 
                  : 'Create your secure financial profile.'}
              </CardDescription>
            </CardHeader>

            <form onSubmit={handleAuth}>
              <CardContent className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-xs font-semibold text-slate-300 ml-1">Email Address</Label>
                  <Input 
                    id="email" 
                    type="email" 
                    placeholder="name@company.com" 
                    className="bg-white/5 border-white/10 focus:border-primary/50 text-white h-12 rounded-xl text-sm transition-all"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="password" className="text-xs font-semibold text-slate-300 ml-1">Password</Label>
                    {authMode === 'login' && (
                      <button type="button" className="text-[11px] font-bold text-primary hover:text-primary/80 transition-colors tracking-tight">
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <Input 
                    id="password" 
                    type="password" 
                    placeholder="••••••••"
                    className="bg-white/5 border-white/10 focus:border-primary/50 text-white h-12 rounded-xl text-sm transition-all"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required 
                  />
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-4 pb-12 pt-4">
                <Button 
                  className="w-full h-12 font-bold text-sm bg-primary hover:bg-primary/90 text-white rounded-xl shadow-[0_4px_20px_rgba(var(--primary),0.3)] hover:shadow-[0_8px_30px_rgba(var(--primary),0.4)] transition-all group" 
                  type="submit" 
                  disabled={isProcessing}
                >
                  {isProcessing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : "Continue"}
                  {!isProcessing && <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />}
                </Button>

                <div className="relative w-full py-2">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-white/5" />
                  </div>
                  <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-[0.2em] text-slate-600">
                    <span className="bg-[#1e293b]/0 backdrop-blur-none px-4">OR</span>
                  </div>
                </div>

                <Button 
                  variant="ghost" 
                  className="w-full h-12 text-slate-400 hover:text-white hover:bg-white/5 font-bold text-xs tracking-tight rounded-xl"
                  onClick={handleAnonymousSignIn}
                  disabled={isProcessing}
                  type="button"
                >
                  Continue as Guest
                </Button>
              </CardFooter>
            </form>
          </Card>
        </div>
      </div>
      
      <footer className="mt-12 text-center text-[10px] font-medium tracking-tight text-slate-600 relative z-10">
        <div className="flex items-center justify-center gap-2 mb-2">
          <ShieldCheck className="h-3 w-3 text-accent/50" />
          <span>Secured by SpendSmart Enterprise Grade Network</span>
        </div>
        <p>&copy; 2024 SpendSmart Terminal. All rights reserved.</p>
      </footer>
    </div>
  );
}
