
"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { 
  ShieldCheck, 
  TrendingUp, 
  Smartphone, 
  CreditCard, 
  Loader2, 
  Eye, 
  EyeOff, 
  AlertCircle,
  BrainCircuit,
  Trophy,
  Zap,
  ArrowRight,
  Target,
  Upload
} from 'lucide-react';
import { useAuth, initiateAnonymousSignIn, useUser } from '@/firebase';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { BKLogo } from '@/components/brand/bk-logo';
import { cn } from '@/lib/utils';
import { ThemeToggle } from '@/components/theme-toggle';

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
      if (error.code === 'auth/email-already-in-use') {
        setSmartPrompt({
          message: "An account already exists with this email.",
          actionLabel: "Yes, Log In",
          targetMode: 'login'
        });
      } else if (error.code === 'auth/user-not-found' || error.code === 'auth/invalid-credential') {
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
    if (!auth) return;
    setIsProcessing(true);
    initiateAnonymousSignIn(auth, () => setIsProcessing(false));
  };

  const scrollToAuth = () => {
    const authSection = document.getElementById('get-started');
    authSection?.scrollIntoView({ behavior: 'smooth' });
  };

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-background overflow-x-hidden selection:bg-primary/20">
      
      {/* Navbar Overlay */}
      <nav className="absolute top-0 left-0 right-0 z-50 flex items-center justify-between px-6 py-6 lg:px-12 pointer-events-none">
        <div className="pointer-events-auto">
          <BKLogo size={48} className="items-start" />
        </div>
        <div className="pointer-events-auto flex items-center gap-4">
          <ThemeToggle />
          <Button 
            variant="ghost" 
            className="font-bold text-xs uppercase tracking-widest hidden sm:flex"
            onClick={scrollToAuth}
          >
            Sign In
          </Button>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-screen flex flex-col items-center justify-center text-center px-4 pt-20">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(59,130,246,0.05),transparent_50%)]" />
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-indigo-500/10 rounded-full blur-[100px] animate-blob" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-teal-500/10 rounded-full blur-[100px] animate-blob" style={{ animationDelay: '2s' }} />

        <div className="max-w-5xl mx-auto space-y-8 relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-primary/10 rounded-full border border-primary/20 text-primary animate-in fade-in slide-in-from-bottom-2 duration-500">
            <Zap className="h-3 w-3" />
            <span className="text-[10px] font-black uppercase tracking-widest">Next-Gen Wealth Management</span>
          </div>

          <h1 className="text-6xl md:text-8xl lg:text-[110px] font-black leading-[0.9] tracking-tighter animate-in fade-in slide-in-from-bottom-4 duration-700">
            Build <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 via-indigo-500 to-teal-400">Financial</span> <br />
            Momentum.
          </h1>

          <p className="text-lg md:text-xl text-muted-foreground font-medium max-w-2xl mx-auto leading-relaxed animate-in fade-in slide-in-from-bottom-6 duration-1000">
            Automate your discipline. Master your flow. BeKanjoos uses AI to turn every rupee into a strategic win.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 pt-8 animate-in fade-in slide-in-from-bottom-8 duration-1000">
            <Button 
              size="lg" 
              className="h-16 px-10 rounded-2xl font-black text-sm uppercase tracking-widest bg-primary text-white shadow-2xl hover:scale-[1.02] transition-all group"
              onClick={scrollToAuth}
            >
              Get Started Now <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Button>
            <Button 
              size="lg" 
              variant="outline" 
              className="h-16 px-10 rounded-2xl font-black text-sm uppercase tracking-widest border-slate-200 hover:bg-slate-50 transition-all"
              onClick={() => {
                document.getElementById('features')?.scrollIntoView({ behavior: 'smooth' });
              }}
            >
              Explore Features
            </Button>
          </div>
        </div>
      </section>

      {/* Features Grid */}
      <section id="features" className="py-24 bg-background">
        <div className="container mx-auto px-4">
          <div className="text-center space-y-4 mb-16">
            <h2 className="text-xs font-black uppercase tracking-[0.3em] text-primary">Master Your Money</h2>
            <p className="text-4xl font-black tracking-tight">AI-Powered Discipline.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {[
              {
                title: "AI Categorization",
                desc: "Every transaction is automatically identified and sorted using Gemini AI.",
                icon: BrainCircuit,
                color: "bg-blue-500"
              },
              {
                title: "Budget Mini-Game",
                desc: "Stay disciplined with daily AI-generated missions and spending challenges.",
                icon: Trophy,
                color: "bg-amber-500"
              },
              {
                title: "Trend Analytics",
                desc: "Spot behavioral patterns and overspending trends before they impact your goals.",
                icon: TrendingUp,
                color: "bg-teal-500"
              },
              {
                title: "Secure Terminal",
                desc: "Your data is private, encrypted, and isolated under your own secure profile.",
                icon: ShieldCheck,
                color: "bg-indigo-600"
              },
              {
                title: "Savings Goals",
                desc: "Set and track long-term targets like emergency funds or dream vacations with ease.",
                icon: Target,
                color: "bg-rose-500"
              },
              {
                title: "Bulk CSV Import",
                desc: "Upload bank statements and watch our AI categorize months of data in seconds.",
                icon: Upload,
                color: "bg-violet-600"
              }
            ].map((feature, i) => (
              <div 
                key={i} 
                className="bg-white text-slate-900 dark:bg-slate-800 dark:text-white p-8 rounded-[2rem] soft-shadow border border-slate-100 dark:border-white/5 transition-all hover:-translate-y-2 group"
              >
                <div className={cn("w-14 h-14 rounded-2xl flex items-center justify-center mb-6 text-white shadow-lg", feature.color)}>
                  <feature.icon className="h-7 w-7" />
                </div>
                <h3 className="text-xl font-bold mb-3 tracking-tight">{feature.title}</h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  {feature.desc}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Auth / Get Started Section */}
      <section id="get-started" className="min-h-screen flex items-center justify-center p-4 lg:p-12 relative overflow-hidden">
        <div className="max-w-5xl w-full bg-white rounded-[2.5rem] overflow-hidden soft-shadow flex flex-col md:flex-row min-h-[700px] border border-slate-200/60 relative z-10">
          <div className="w-full md:w-1/2 bg-[#0F172A] p-10 lg:p-14 flex flex-col justify-between text-white relative overflow-hidden group">
            <div className="absolute top-[-10%] left-[-10%] w-[80%] h-[80%] bg-indigo-600/20 rounded-full mix-blend-screen filter blur-3xl opacity-40 animate-blob" />
            <div className="relative z-10 space-y-12">
              <div className="flex items-center gap-4">
                <BKLogo size={80} showTagline={true} className="items-start" />
              </div>
              <div className="space-y-6 pt-10 max-w-sm">
                <h1 className="text-5xl lg:text-7xl font-black leading-tight tracking-tighter">
                  Build <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-blue-400 to-teal-400">Financial</span> <br />
                  Momentum.
                </h1>
                <p className="text-lg text-slate-400 font-medium leading-relaxed">
                  Total control over every rupee.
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
              <div className="space-y-3 text-center md:text-left">
                <h2 className="text-4xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-r from-blue-600 to-teal-400">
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
                    className="h-14 rounded-2xl bg-slate-50 border-slate-200 text-black" 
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
                      className="h-14 rounded-2xl bg-slate-50 border-slate-200 pr-12 text-black" 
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

      {/* Footer */}
      <footer className="py-12 border-t border-background dark:border-background text-center">
        <div className="container mx-auto px-4 flex flex-col items-center gap-6">
          <BKLogo size={32} />
          <div className="flex gap-8 text-[10px] font-bold uppercase tracking-[0.2em] text-muted-foreground">
            <button className="hover:text-primary transition-colors">Privacy Policy</button>
            <button className="hover:text-primary transition-colors">Terms of Service</button>
            <button className="hover:text-primary transition-colors">Security</button>
          </div>
          <p className="text-[10px] text-muted-foreground font-medium">
            © {new Date().getFullYear()} BeKanjoos. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
