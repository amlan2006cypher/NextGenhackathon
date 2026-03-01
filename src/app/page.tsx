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
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] font-body selection:bg-blue-100 selection:text-blue-900">
      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-8">
        <div className="max-w-5xl w-full bg-white rounded-[2rem] overflow-hidden soft-shadow flex flex-col md:flex-row min-h-[650px] animate-in fade-in slide-in-from-bottom-4 duration-300 ease-in-out border border-slate-100">
          
          {/* Left Side: Brand Panel */}
          <div className="w-full md:w-1/2 bg-[#0F172A] p-10 lg:p-14 flex flex-col justify-between text-white relative overflow-hidden">
            {/* Animated Modern Blobs - Indigo, Blue, Teal */}
            <div className="absolute top-0 -left-20 w-72 h-72 bg-indigo-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob" />
            <div className="absolute top-0 -right-20 w-72 h-72 bg-blue-600 rounded-full mix-blend-multiply filter blur-3xl opacity-20 animate-blob animation-delay-2000" />
            <div className="absolute -bottom-20 left-20 w-72 h-72 bg-teal-500 rounded-full mix-blend-multiply filter blur-3xl opacity-15 animate-blob animation-delay-4000" />
            
            <div className="relative z-10 space-y-12">
              <div className="flex items-center gap-3 transition-transform duration-300 ease-in-out hover:translate-x-1">
                <div className="w-11 h-11 bg-white/5 backdrop-blur-xl rounded-xl flex items-center justify-center border border-white/10 shadow-2xl">
                  <Wallet className="h-6 w-6 text-blue-400" />
                </div>
                <span className="text-2xl font-black tracking-tighter">
                  <span className="text-white">Be</span>
                  <span className="text-blue-400">Kanjoos</span>
                </span>
              </div>
              
              <div className="space-y-6 pt-10">
                <h1 className="text-5xl lg:text-6xl font-black leading-[0.95] tracking-tighter animate-in fade-in slide-in-from-left-4 duration-300 ease-in-out delay-150">
                  Build <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-blue-400 to-teal-400">Financial</span> <br />
                  Momentum.
                </h1>
                <p className="text-lg text-slate-400 font-medium max-w-[280px] leading-relaxed animate-in fade-in slide-in-from-left-4 duration-300 ease-in-out delay-200">
                  The terminal for smart budgeting and intelligent insights.
                </p>
              </div>
            </div>

            <div className="relative z-10 space-y-12">
              <div className="flex items-center gap-4">
                <div className="flex -space-x-4">
                  {[CreditCard, Smartphone, TrendingUp].map((Icon, i) => (
                    <div key={i} className="w-12 h-12 rounded-2xl bg-white/5 backdrop-blur-md border border-white/10 flex items-center justify-center shadow-2xl transition-all duration-300 ease-in-out hover:-translate-y-2 hover:bg-white/10">
                      <Icon className="h-5 w-5 text-blue-300" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Bottom Left Aligned Footer - Anchored inside panel */}
              <div className="space-y-2 animate-in fade-in duration-300 delay-300">
                <div className="flex items-center gap-2 text-slate-500">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span className="text-[11px] font-bold uppercase tracking-widest">Enterprise Grade Network</span>
                </div>
                <p className="text-[11px] font-medium text-slate-600 tracking-tight">&copy; 2024 BeKanjoos Terminal. All rights reserved.</p>
              </div>
            </div>
          </div>

          {/* Right Side: Form Panel */}
          <div className="w-full md:w-1/2 bg-white p-10 lg:p-14 flex flex-col justify-center relative">
            <div className="max-w-sm mx-auto w-full space-y-10 animate-in slide-in-from-right-4 duration-300 ease-in-out">
              <div className="space-y-3">
                <h2 className="text-4xl font-black text-slate-900 tracking-tighter">
                  {authMode === 'login' ? 'Welcome Back' : 'Get Started'}
                </h2>
                <p className="text-slate-500 font-medium text-sm">
                  {authMode === 'login' 
                    ? 'Access your personal financial terminal.' 
                    : 'Create your secure profile in seconds.'}
                </p>
              </div>

              <form onSubmit={handleAuth} className="space-y-6">
                <div className="space-y-2.5">
                  <Label htmlFor="email" className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Email Address</Label>
                  <Input 
                    id="email" 
                    type="email" 
                    placeholder="name@example.com" 
                    className="bg-slate-50 border-slate-200 focus:bg-white focus:ring-4 focus:ring-blue-500/5 h-14 rounded-2xl text-sm transition-all duration-300 ease-in-out shadow-sm"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required 
                  />
                </div>
                <div className="space-y-2.5">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="password" className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Password</Label>
                    {authMode === 'login' && (
                      <button type="button" className="text-[11px] font-bold text-blue-600 hover:text-blue-700 transition-colors duration-300 tracking-tight">
                        Forgot password?
                      </button>
                    )}
                  </div>
                  <Input 
                    id="password" 
                    type="password" 
                    placeholder="••••••••"
                    className="bg-slate-50 border-slate-200 focus:bg-white focus:ring-4 focus:ring-blue-500/5 h-14 rounded-2xl text-sm transition-all duration-300 ease-in-out shadow-sm"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required 
                  />
                </div>

                <Button 
                  className="w-full h-14 font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white rounded-2xl shadow-xl shadow-blue-600/20 transition-all duration-300 ease-in-out hover:scale-[1.02] active:scale-[0.98] group mt-4 overflow-hidden relative" 
                  type="submit" 
                  disabled={isProcessing}
                >
                  <span className="relative z-10 flex items-center justify-center">
                    {isProcessing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : (authMode === 'login' ? 'Sign In' : 'Create Account')}
                    {!isProcessing && <ArrowRight className="ml-2 h-4 w-4 group-hover:translate-x-1 transition-transform duration-300" />}
                  </span>
                </Button>
              </form>

              <div className="space-y-6 pt-6 text-center">
                <div className="flex items-center gap-2 justify-center">
                  <span className="text-sm text-slate-500 font-medium">
                    {authMode === 'login' ? "New here?" : "Joined already?"}
                  </span>
                  <button 
                    onClick={() => setAuthMode(authMode === 'login' ? 'signup' : 'login')}
                    className="text-sm font-bold text-blue-600 hover:text-blue-700 transition-colors duration-300"
                    type="button"
                  >
                    {authMode === 'login' ? 'Create an account' : 'Log in instead'}
                  </button>
                </div>

                <div className="relative">
                  <div className="absolute inset-0 flex items-center">
                    <span className="w-full border-t border-slate-100" />
                  </div>
                  <div className="relative flex justify-center text-[10px] uppercase font-black tracking-[0.3em] text-slate-300">
                    <span className="bg-white px-4">Instant Access</span>
                  </div>
                </div>

                <Button 
                  variant="ghost" 
                  className="w-full h-14 text-slate-500 hover:text-blue-600 hover:bg-blue-50/50 font-bold text-sm tracking-tight rounded-2xl border border-slate-100 hover:border-blue-100 transition-all duration-300 ease-in-out"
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
