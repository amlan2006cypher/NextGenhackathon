
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Wallet, ShieldCheck, TrendingUp, Smartphone, CreditCard, Loader2, ArrowRight } from 'lucide-react';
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
    
    const onComplete = () => setIsProcessing(false);
    
    if (authMode === 'login') {
      initiateEmailSignIn(auth, email, password, onComplete);
    } else {
      initiateEmailSignUp(auth, email, password, onComplete);
    }
  };

  const handleAnonymousSignIn = () => {
    setIsProcessing(true);
    initiateAnonymousSignIn(auth, () => setIsProcessing(false));
  };

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-100 font-body">
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="max-w-5xl w-full bg-white rounded-[24px] overflow-hidden shadow-2xl flex flex-col md:flex-row min-h-[600px] animate-in fade-in zoom-in-95 duration-500 border border-white/20">
          
          {/* Left Side: Brand Panel */}
          <div className="w-full md:w-1/2 bg-gradient-to-br from-blue-600 via-blue-700 to-teal-500 p-8 lg:p-12 flex flex-col justify-between text-white relative overflow-hidden">
            {/* Subtle Glow Effects */}
            <div className="absolute top-0 left-0 w-64 h-64 bg-white/10 rounded-full -translate-x-1/2 -translate-y-1/2 blur-3xl" />
            <div className="absolute bottom-0 right-0 w-64 h-64 bg-teal-300/20 rounded-full translate-x-1/2 translate-y-1/2 blur-3xl" />
            
            <div className="relative z-10 space-y-8">
              <div className="flex items-center gap-2">
                <div className="w-10 h-10 bg-white/20 backdrop-blur-md rounded-xl flex items-center justify-center border border-white/20">
                  <Wallet className="h-5 w-5" />
                </div>
                <span className="text-xl font-bold tracking-tight">
                  <span className="text-white">Be</span>
                  <span className="text-teal-200">Kanjoos</span>
                </span>
              </div>
              
              <div className="space-y-4 pt-12">
                <h1 className="text-4xl lg:text-5xl font-extrabold leading-tight tracking-tight">
                  Build Financial <br />
                  Momentum.
                </h1>
                <p className="text-lg text-blue-50/80 font-medium max-w-xs leading-relaxed">
                  Smart budgeting. Real insights. Total control.
                </p>
              </div>
            </div>

            <div className="relative z-10 space-y-8">
              <div className="flex items-center gap-6">
                <div className="flex -space-x-3 transform -translate-y-[5px]">
                  {[CreditCard, Smartphone, TrendingUp].map((Icon, i) => (
                    <div key={i} className="w-12 h-12 rounded-full bg-white/10 backdrop-blur-md border border-white/20 flex items-center justify-center shadow-lg transform hover:-translate-y-1 transition-transform">
                      <Icon className="h-5 w-5 text-blue-100" />
                    </div>
                  ))}
                </div>
                <div className="h-px flex-1 bg-white/20" />
              </div>

              {/* Footer moved inside the box */}
              <div className="text-[10px] font-medium tracking-tight text-white/60 space-y-1">
                <div className="flex items-center gap-2">
                  <ShieldCheck className="h-3 w-3 text-teal-200/60" />
                  <span>Secured by BeKanjoos Enterprise Grade Network</span>
                </div>
                <p>&copy; 2024 BeKanjoos Terminal. All rights reserved.</p>
              </div>
            </div>
          </div>

          {/* Right Side: Form Panel */}
          <div className="w-full md:w-1/2 bg-white p-8 lg:p-12 flex flex-col justify-center relative">
            <div className="max-w-sm mx-auto w-full space-y-8 animate-in slide-in-from-right-4 duration-500">
              <div className="space-y-2 text-center md:text-left">
                <h2 className="text-3xl font-bold text-slate-900 tracking-tight">
                  {authMode === 'login' ? 'Welcome Back' : 'Create Account'}
                </h2>
                <p className="text-slate-500 font-medium text-sm">
                  {authMode === 'login' 
                    ? 'Sign in to access your financial terminal.' 
                    : 'Get started with your secure financial profile.'}
                </p>
              </div>

              <form onSubmit={handleAuth} className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-1">Email Address</Label>
                  <Input 
                    id="email" 
                    type="email" 
                    placeholder="name@company.com" 
                    className="bg-slate-50 border-slate-200 focus:border-blue-500 h-12 rounded-xl text-sm transition-all shadow-sm"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required 
                  />
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="password" className="text-xs font-bold uppercase tracking-wider text-slate-400 ml-1">Password</Label>
                    {authMode === 'login' && (
                      <button type="button" className="text-[11px] font-bold text-blue-600 hover:text-blue-800 transition-colors tracking-tight">
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <Input 
                    id="password" 
                    type="password" 
                    placeholder="••••••••"
                    className="bg-slate-50 border-slate-200 focus:border-blue-500 h-12 rounded-xl text-sm transition-all shadow-sm"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required 
                  />
                </div>

                <Button 
                  className="w-full h-12 font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-xl shadow-lg shadow-blue-500/20 transition-all group mt-2" 
                  type="submit" 
                  disabled={isProcessing}
                >
                  {isProcessing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : "Continue"}
                  {!isProcessing && <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform" />}
                </Button>
              </form>

              <div className="space-y-4 pt-4 text-center">
                <div className="flex items-center gap-2 justify-center">
                  <span className="text-sm text-slate-500">
                    {authMode === 'login' ? "Don't have an account?" : "Already have an account?"}
                  </span>
                  <button 
                    onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                    className="text-sm font-bold text-blue-600 hover:underline"
                    type="button"
                  >
                    {authMode === 'login' ? 'Create account' : 'Log in'}
                  </button>
                </div>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-slate-100" />
                  </div>
                  <div className="relative flex justify-center text-[10px] uppercase font-bold tracking-[0.2em] text-slate-300">
                    <span className="bg-white px-4">OR</span>
                  </div>
                </div>

                <Button 
                  variant="ghost" 
                  className="w-full h-12 text-slate-500 hover:text-blue-600 hover:bg-blue-50 font-bold text-xs tracking-tight rounded-xl border border-transparent hover:border-blue-100 transition-all"
                  onClick={handleAnonymousSignIn}
                  disabled={isProcessing}
                  type="button"
                >
                  Continue as Guest
                </Button>
              </div>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
