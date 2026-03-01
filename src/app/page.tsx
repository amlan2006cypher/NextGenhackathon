
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { ShieldCheck, TrendingUp, Smartphone, CreditCard, Loader2, Eye, EyeOff, AlertCircle } from 'lucide-react';
import { useAuth, initiateAnonymousSignIn, useUser } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';

export default function LandingPage() {
  const router = useRouter();
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  
  const [isProcessing, setIsProcessing] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [showPassword, setShowPassword] = useState(false);
  
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [smartPrompt, setSmartPrompt] = useState<{
    message: string;
    actionLabel: string;
    targetMode: 'login' | 'signup';
  } | null>(null);

  useEffect(() => {
    if (user && !isUserLoading) {
      router.push('/dashboard');
    }
  }, [user, isUserLoading, router]);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    
    setIsProcessing(true);
    setSmartPrompt(null);

    try {
      if (authMode === 'login') {
        await signInWithEmailAndPassword(auth, email, password);
      } else {
        await createUserWithEmailAndPassword(auth, email, password);
      }
    } catch (error: any) {
      // Handle specific Firebase Auth error codes for intelligent prompting
      if (error.code === 'auth/email-already-in-use') {
        setSmartPrompt({
          message: "An account already exists with this email.",
          actionLabel: "Yes, Log In",
          targetMode: 'login'
        });
      } else if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
        // In modern Firebase, invalid-credential is used for both for security
        // but if we are in login mode and it fails, we offer signup as a helpful path
        if (authMode === 'login') {
          setSmartPrompt({
            message: "No account found with this email.",
            actionLabel: "Yes, Sign Up",
            targetMode: 'signup'
          });
        } else {
          toast({
            variant: "destructive",
            title: "Sign Up Failed",
            description: error.message
          });
        }
      } else {
        toast({
          variant: "destructive",
          title: "Authentication Error",
          description: error.message
        });
      }
    } finally {
      setIsProcessing(false);
    }
  };

  const switchMode = (mode: 'login' | 'signup') => {
    setAuthMode(mode);
    setSmartPrompt(null);
  };

  const handleAnonymousSignIn = () => {
    setIsProcessing(true);
    initiateAnonymousSignIn(auth, () => setIsProcessing(false));
  };

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background overflow-x-hidden">
      <section className="min-h-screen flex items-center justify-center p-4 lg:p-12 relative overflow-hidden">
        <div className="max-w-5xl w-full bg-white rounded-[2.5rem] overflow-hidden soft-shadow flex flex-col md:flex-row min-h-[700px] animate-in fade-in slide-in-from-bottom-6 border border-slate-200/60 relative z-10">
          <div className="w-full md:w-1/2 bg-[#0F172A] p-10 lg:p-14 flex flex-col justify-between text-white relative overflow-hidden group">
            <div className="absolute top-[-10%] left-[-10%] w-[80%] h-[80%] bg-indigo-600/20 rounded-full mix-blend-screen filter blur-3xl opacity-40 animate-blob" />
            <div className="relative z-10 space-y-12">
              <div className="flex items-center gap-4">
                <span className="text-3xl font-black tracking-tighter">
                  <span className="text-blue-500">Be</span>
                  <span className="text-teal-400">Kanjoos</span>
                </span>
              </div>
              <div className="space-y-6 pt-10 max-w-sm">
                <h1 className="text-3xl lg:text-5xl font-black leading-tight tracking-tighter">
                  Build <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-blue-400 to-teal-400">Financial</span> <br />
                  Momentum.
                </h1>
                <p className="text-lg text-slate-400 font-medium leading-relaxed">
                  Track smart, spend smart. Total control over every rupee.
                </p>
              </div>
            </div>
            <div className="relative z-10 space-y-6">
              <div className="flex -space-x-4">
                {[CreditCard, Smartphone, TrendingUp].map((Icon, i) => (
                  <div key={i} className="w-12 h-12 rounded-full bg-white/5 backdrop-blur-md border border-white/10 flex items-center justify-center shadow-2xl">
                    <Icon className="h-5 w-5 text-blue-300" />
                  </div>
                ))}
              </div>
              <div className="flex items-center gap-2 text-slate-500/80">
                <ShieldCheck className="h-3.5 w-3.5" />
                <span className="text-[10px] font-black uppercase tracking-[0.2em]">Secured Infrastructure</span>
              </div>
            </div>
          </div>
          <div className="w-full md:w-1/2 bg-white p-10 lg:p-14 flex flex-col justify-center">
            <div className="max-w-sm mx-auto w-full space-y-10">
              <div className="space-y-3">
                <h2 className="text-4xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-teal-400">
                  {authMode === 'login' ? 'Welcome Back' : 'Get Started'}
                </h2>
                <p className="text-slate-500 font-medium text-sm">
                  {authMode === 'login' ? 'Access your financial dashboard.' : 'Start your journey to disciplined saving.'}
                </p>
              </div>

              {smartPrompt && (
                <Alert className="rounded-2xl border-primary/20 bg-primary/5 animate-in zoom-in-95 duration-300">
                  <AlertCircle className="h-4 w-4 text-primary" />
                  <AlertTitle className="text-xs font-black uppercase tracking-widest text-primary">Smart Tip</AlertTitle>
                  <AlertDescription className="text-sm font-medium text-slate-600 mt-1">
                    {smartPrompt.message}
                    <Button 
                      variant="link" 
                      className="p-0 h-auto text-primary font-black ml-2 underline"
                      onClick={() => switchMode(smartPrompt.targetMode)}
                    >
                      {smartPrompt.actionLabel}
                    </Button>
                  </AlertDescription>
                </Alert>
              )}

              <form onSubmit={handleAuth} className="space-y-6">
                <div className="space-y-2.5">
                  <Label htmlFor="email" className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Email</Label>
                  <Input 
                    id="email" 
                    type="email" 
                    value={email} 
                    onChange={(e) => setEmail(e.target.value)} 
                    required 
                    className="h-14 rounded-2xl bg-slate-50 border-slate-200" 
                  />
                </div>
                <div className="space-y-2.5">
                  <Label htmlFor="password" className="text-[11px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Password</Label>
                  <div className="relative">
                    <Input 
                      id="password" 
                      type={showPassword ? "text" : "password"} 
                      value={password} 
                      onChange={(e) => setPassword(e.target.value)} 
                      required 
                      className="h-14 rounded-2xl bg-slate-50 border-slate-200 pr-12" 
                    />
                    <button 
                      type="button" 
                      onClick={() => setShowPassword(!showPassword)} 
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>
                <Button 
                  className="w-full h-14 font-bold rounded-2xl bg-primary text-white shadow-xl hover:scale-[1.01] transition-transform" 
                  type="submit" 
                  disabled={isProcessing}
                >
                  {isProcessing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : (authMode === 'login' ? 'Log in' : 'Create Account')}
                </Button>
              </form>
              <div className="text-center">
                <button 
                  onClick={() => switchMode(authMode === 'login' ? 'signup' : 'login')} 
                  className="text-sm font-bold text-blue-600 hover:underline"
                >
                  {authMode === 'login' ? 'Create an account' : 'Log in instead'}
                </button>
                <div className="my-6 border-t border-slate-100" />
                <Button 
                  variant="ghost" 
                  className="w-full h-14 font-bold text-slate-500 rounded-2xl border border-slate-100" 
                  onClick={handleAnonymousSignIn} 
                  disabled={isProcessing}
                >
                  Continue as Guest
                </Button>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
