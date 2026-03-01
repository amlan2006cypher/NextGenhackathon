"use client";

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  ShieldCheck, 
  TrendingUp, 
  Smartphone, 
  CreditCard, 
  Loader2, 
  ArrowRight, 
  BrainCircuit, 
  Zap, 
  Activity,
  Globe,
  Coffee,
  Lock,
  Eye,
  EyeOff
} from 'lucide-react';
import { useAuth, initiateAnonymousSignIn, useUser, initiateEmailSignIn, initiateEmailSignUp } from '@/firebase';
import { cn } from '@/lib/utils';

export default function LandingPage() {
  const router = useRouter();
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const [isProcessing, setIsProcessing] = useState(false);
  const [authMode, setAuthMode] = useState<'login' | 'signup'>('login');
  const [showPassword, setShowPassword] = useState(false);
  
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

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (isUserLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#F8FAFC]">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] font-body selection:bg-blue-100 selection:text-blue-900 overflow-x-hidden">
      
      {/* SECTION 1: HERO & LOGIN */}
      <section className="min-h-screen flex items-center justify-center p-4 sm:p-6 lg:p-12 relative overflow-hidden">
        {/* Background Gradients */}
        <div className="absolute top-0 left-0 w-full h-full pointer-events-none">
          <div className="absolute top-[-10%] right-[-10%] w-[50%] h-[50%] bg-blue-500/5 rounded-full blur-[120px]" />
          <div className="absolute bottom-[-10%] left-[-10%] w-[50%] h-[50%] bg-teal-500/5 rounded-full blur-[120px]" />
        </div>

        <div className="max-w-5xl w-full bg-white rounded-[2.5rem] overflow-hidden soft-shadow transition-all duration-500 flex flex-col md:flex-row min-h-[700px] animate-in fade-in slide-in-from-bottom-6 border border-slate-200/60 relative z-10">
          
          {/* Left Side: Immersive Brand Panel */}
          <div className="w-full md:w-1/2 bg-[#0F172A] p-10 lg:p-14 flex flex-col justify-between text-white relative overflow-hidden group">
            
            {/* Subtle Noise Texture Overlay */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none mix-blend-overlay" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3%3Cfilter id='noiseFilter'%3%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3%3C/filter%23rect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3%3C/svg%3")` }} />

            {/* Central Radial Light Source */}
            <div className="absolute -left-1/4 top-1/4 w-[150%] h-[150%] bg-blue-500/10 rounded-full blur-[120px] pointer-events-none" />

            {/* Layered Animated Blobs */}
            <div className="absolute top-[-10%] left-[-10%] w-[80%] h-[80%] bg-indigo-600/20 rounded-full mix-blend-screen filter blur-3xl opacity-40 animate-blob" />
            <div className="absolute top-[-5%] right-[-10%] w-[70%] h-[70%] bg-blue-600/20 rounded-full mix-blend-screen filter blur-3xl opacity-30 animate-blob animation-delay-2000" />
            <div className="absolute bottom-[-15%] left-[20%] w-[90%] h-[90%] bg-teal-400/15 rounded-full mix-blend-screen filter blur-3xl opacity-20 animate-blob animation-delay-4000" />
            
            <div className="relative z-10 space-y-12">
              <div className="flex items-center gap-4 transition-transform duration-500 ease-out hover:translate-x-1">
                <span className="text-3xl font-black tracking-tighter">
                  <span className="text-blue-500">Be</span>
                  <span className="text-teal-400">Kanjoos</span>
                </span>
              </div>
              
              <div className="space-y-6 pt-10 max-w-sm lg:max-w-md">
                <h1 className="text-3xl lg:text-5xl font-black leading-tight tracking-tighter animate-in fade-in slide-in-from-left-4 duration-500 ease-out delay-150">
                  Build <br />
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-blue-400 to-teal-400 drop-shadow-md brightness-110">Financial</span> <br />
                  Momentum.
                </h1>
                <p className="text-lg text-slate-400 font-medium leading-relaxed animate-in fade-in slide-in-from-left-4 duration-500 ease-out delay-200">
                  Track smart, spend smart.
                </p>
              </div>
            </div>

            <div className="relative z-10 space-y-12">
              <div className="flex items-center gap-4 -translate-y-1.5">
                <div className="flex -space-x-4">
                  {[CreditCard, Smartphone, TrendingUp].map((Icon, i) => (
                    <div key={i} className="w-12 h-12 rounded-full bg-white/5 backdrop-blur-md border border-white/10 flex items-center justify-center shadow-2xl transition-all duration-500 ease-out hover:-translate-y-2 hover:bg-white/10 hover:shadow-blue-500/20">
                      <Icon className="h-5 w-5 text-blue-300" />
                    </div>
                  ))}
                </div>
              </div>

              <div className="space-y-2 animate-in fade-in duration-700 delay-300">
                <div className="flex items-center gap-2 text-slate-500/80">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  <span className="text-[10px] font-black uppercase tracking-[0.2em]">Secured by BeKanjoos Enterprise Grade Network</span>
                </div>
                <p className="text-[10px] font-bold text-slate-600/60 tracking-tight">&copy; 2024 BeKanjoos Terminal. All rights reserved.</p>
              </div>
            </div>
          </div>

          {/* Right Side: Form Panel */}
          <div className="w-full md:w-1/2 bg-white p-10 lg:p-14 flex flex-col justify-center relative">
            <div className="max-w-sm mx-auto w-full space-y-10 animate-in slide-in-from-right-4 duration-500 ease-out">
              <div className="space-y-3">
                <h2 className="text-4xl font-black tracking-tighter bg-clip-text text-transparent bg-gradient-to-r from-blue-600 to-teal-400 pb-1">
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
                    className="bg-slate-50 border-slate-200 focus:bg-white focus:ring-4 focus:ring-blue-500/5 h-14 rounded-2xl text-sm transition-all duration-300 shadow-sm"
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
                  <div className="relative">
                    <Input 
                      id="password" 
                      type={showPassword ? "text" : "password"} 
                      placeholder="••••••••"
                      className="bg-slate-50 border-slate-200 focus:bg-white focus:ring-4 focus:ring-blue-500/5 h-14 rounded-2xl text-sm transition-all duration-300 shadow-sm pr-12"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      required 
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors duration-200"
                    >
                      {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                    </button>
                  </div>
                </div>

                <Button 
                  className="w-full h-14 font-bold text-sm bg-[radial-gradient(circle,_at_center,_#2dd4bf,_#3b82f6)] hover:scale-[1.02] active:scale-[0.98] text-white rounded-2xl shadow-xl shadow-blue-600/20 transition-all duration-300 group mt-4 overflow-hidden relative border-none" 
                  type="submit" 
                  disabled={isProcessing}
                >
                  <span className="relative z-10 flex items-center justify-center">
                    {isProcessing ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : (authMode === 'login' ? 'Log in' : 'Create Account')}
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
                    <span className="bg-white px-4">OR</span>
                  </div>
                </div>

                <Button 
                  variant="ghost" 
                  className="w-full h-14 text-slate-500 hover:text-blue-600 hover:bg-blue-50/50 font-bold text-sm tracking-tight rounded-2xl border border-slate-100 hover:border-blue-100 transition-all duration-300"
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
      </section>

      {/* SECTION 2: DETAILED FEATURES */}
      <section className="pt-24 pb-4 px-4 bg-white">
        <div className="container mx-auto max-w-6xl space-y-16">
          <div className="text-center space-y-4">
            <h2 className="text-xs font-black uppercase tracking-[0.4em] text-blue-600">The BeKanjoos Advantage</h2>
            <h3 className="text-4xl md:text-5xl font-black tracking-tighter">Budgeting built for the <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-600 to-teal-400">modern era</span>.</h3>
            <p className="text-slate-500 max-w-2xl mx-auto font-medium">We combine advanced AI with human-centric design to give you a financial overview that actually makes sense.</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {/* AI Intelligence */}
            <div className="p-8 rounded-[2rem] bg-slate-50 border border-slate-100 soft-shadow hover:-translate-y-2 transition-all duration-300 space-y-6 group">
              <div className="w-14 h-14 rounded-2xl bg-blue-600 flex items-center justify-center shadow-lg shadow-blue-600/20 group-hover:scale-110 transition-transform">
                <BrainCircuit className="h-7 w-7 text-white" />
              </div>
              <div className="space-y-2">
                <h4 className="text-xl font-bold tracking-tight">AI Categorization</h4>
                <p className="text-slate-500 text-sm leading-relaxed">Our Genkit-powered engine automatically tags transactions with 98% accuracy. Stop manual entry forever.</p>
              </div>
            </div>

            {/* Real-time Pulse */}
            <div className="p-8 rounded-[2rem] bg-slate-50 border border-slate-100 soft-shadow hover:-translate-y-2 transition-all duration-300 space-y-6 group">
              <div className="w-14 h-14 rounded-2xl bg-teal-400 flex items-center justify-center shadow-lg shadow-teal-400/20 group-hover:scale-110 transition-transform">
                <Activity className="h-7 w-7 text-white" />
              </div>
              <div className="space-y-2">
                <h4 className="text-xl font-bold tracking-tight">Spending Velocity</h4>
                <p className="text-slate-500 text-sm leading-relaxed">Visualize your daily spending pulse. Know exactly when your "burn rate" is peaking throughout the week.</p>
              </div>
            </div>

            {/* Smart Planning */}
            <div className="p-8 rounded-[2rem] bg-slate-50 border border-slate-100 soft-shadow hover:-translate-y-2 transition-all duration-300 space-y-6 group">
              <div className="w-14 h-14 rounded-2xl bg-indigo-600 flex items-center justify-center shadow-lg shadow-indigo-600/20 group-hover:scale-110 transition-transform">
                <Zap className="h-7 w-7 text-white" />
              </div>
              <div className="space-y-2">
                <h4 className="text-xl font-bold tracking-tight">Adaptive Budgeting</h4>
                <p className="text-slate-500 text-sm leading-relaxed">AI-generated recommendations that learn from your lifestyle. We adjust your goals as you grow.</p>
              </div>
            </div>

            {/* Bank-Grade Security */}
            <div className="p-8 rounded-[2rem] bg-slate-50 border border-slate-100 soft-shadow hover:-translate-y-2 transition-all duration-300 space-y-6 group">
              <div className="w-14 h-14 rounded-2xl bg-slate-900 flex items-center justify-center shadow-lg shadow-slate-900/20 group-hover:scale-110 transition-transform">
                <Lock className="h-7 w-7 text-white" />
              </div>
              <div className="space-y-2">
                <h4 className="text-xl font-bold tracking-tight">Encrypted Terminal</h4>
                <p className="text-slate-500 text-sm leading-relaxed">Your financial data is siloed and encrypted. We use enterprise-grade security to keep your information private.</p>
              </div>
            </div>

            {/* Multi-Device Sync */}
            <div className="p-8 rounded-[2rem] bg-slate-50 border border-slate-100 soft-shadow hover:-translate-y-2 transition-all duration-300 space-y-6 group">
              <div className="w-14 h-14 rounded-2xl bg-blue-400 flex items-center justify-center shadow-lg shadow-blue-400/20 group-hover:scale-110 transition-transform">
                <Globe className="h-7 w-7 text-white" />
              </div>
              <div className="space-y-2">
                <h4 className="text-xl font-bold tracking-tight">Seamless Sync</h4>
                <p className="text-slate-500 text-sm leading-relaxed">Access your budget from any device. Real-time Firestore synchronization keeps your records identical everywhere.</p>
              </div>
            </div>

            {/* Lifestyle Insights */}
            <div className="p-8 rounded-[2rem] bg-slate-50 border border-slate-100 soft-shadow hover:-translate-y-2 transition-all duration-300 space-y-6 group">
              <div className="w-14 h-14 rounded-2xl bg-orange-500 flex items-center justify-center shadow-lg shadow-orange-500/20 group-hover:scale-110 transition-transform">
                <Coffee className="h-7 w-7 text-white" />
              </div>
              <div className="space-y-2">
                <h4 className="text-xl font-bold tracking-tight">Relatable Data</h4>
                <p className="text-slate-500 text-sm leading-relaxed">We translate dry numbers into real-world benchmarks. See how your spending compares to your lifestyle goals.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SECTION 3: GET STARTED CTA */}
      <section className="pt-4 pb-16 px-4 bg-[#F8FAFC]">
        <div className="container mx-auto max-w-5xl">
          <div className="bg-[radial-gradient(circle_at_center,_#1e293b_0%,_#0f172a_100%)] rounded-[2rem] py-16 px-10 sm:py-24 sm:px-16 text-white soft-shadow text-center space-y-10 relative overflow-hidden group">
            
            {/* Ambient Lighting Layers */}
            <div className="absolute inset-0 opacity-[0.03] pointer-events-none mix-blend-overlay" style={{ backgroundImage: `url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3%3Cfilter id='noiseFilter'%3%3CfeTurbulence type='fractalNoise' baseFrequency='0.65' numOctaves='3' stitchTiles='stitch'/%3%3C/filter%23rect width='100%25' height='100%25' filter='url(%23noiseFilter)'/%3%3C/svg%3")` }} />
            <div className="absolute -top-1/2 -left-1/4 w-[150%] h-[150%] bg-blue-500/5 rounded-full blur-[120px] pointer-events-none opacity-50" />
            <div className="absolute -bottom-1/2 -right-1/4 w-[150%] h-[150%] bg-teal-500/5 rounded-full blur-[120px] pointer-events-none opacity-50" />
            
            <div className="relative z-10 space-y-6">
              <h2 className="text-4xl md:text-6xl font-black tracking-tighter leading-tight">
                Ready to gain total <br /> 
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-teal-400 drop-shadow-md brightness-110">
                  financial control?
                </span>
              </h2>
              <p className="text-lg md:text-xl text-slate-400 font-medium max-w-2xl mx-auto leading-relaxed">
                Join thousands of users who are already building momentum with the next generation of financial intelligence.
              </p>
            </div>
            
            <div className="relative z-10 space-y-12">
              <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
                <Button 
                  size="lg" 
                  className="h-16 px-12 rounded-2xl bg-blue-600 text-white font-bold text-xl hover:scale-105 transition-all shadow-2xl shadow-blue-600/30"
                  onClick={scrollToTop}
                >
                  Get Started Now <ArrowRight className="ml-2 h-6 w-6" />
                </Button>
                <Button 
                  variant="outline" 
                  size="lg" 
                  className="h-16 px-12 rounded-2xl border-white/10 bg-white/5 text-white font-bold text-xl hover:bg-white/10 transition-all backdrop-blur-md"
                  onClick={handleAnonymousSignIn}
                >
                  Try Guest Access
                </Button>
              </div>

              <div className="relative z-10 pt-8 flex items-center justify-center gap-12 opacity-40">
                <div className="flex items-center gap-3">
                  <ShieldCheck className="h-6 w-6 text-teal-400" />
                  <span className="text-[11px] font-black uppercase tracking-[0.3em] text-white">Safe & Secure</span>
                </div>
                <div className="flex items-center gap-3">
                  <Zap className="h-6 w-6 text-teal-400" />
                  <span className="text-[11px] font-black uppercase tracking-[0.3em] text-white">Instant Setup</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FINAL FOOTER */}
      <footer className="py-6 border-t border-slate-200 bg-white">
        <div className="container mx-auto px-6 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-2">
            <span className="font-bold tracking-tighter text-xl text-slate-900">BeKanjoos</span>
          </div>
          <p className="text-slate-400 text-xs font-medium">
            &copy; 2024 BeKanjoos Terminal. Enterprise Grade Security.
          </p>
          <div className="flex items-center gap-6">
            <button className="text-slate-500 text-xs font-bold hover:text-blue-600 transition-colors">Privacy</button>
            <button className="text-slate-500 text-xs font-bold hover:text-blue-600 transition-colors">Terms</button>
            <button className="text-slate-500 text-xs font-bold hover:text-blue-600 transition-colors">Support</button>
          </div>
        </div>
      </footer>
    </div>
  );
}