
"use client";

import { useState, useMemo, useEffect } from 'react';
import { TopNav } from '@/components/nav/top-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import { 
  Star, 
  Plus, 
  Trash2, 
  Loader2, 
  CreditCard, 
  Sparkles, 
  CheckCircle2, 
  History, 
  Timer, 
  BrainCircuit, 
  TrendingUp,
  AlertCircle,
  ArrowRightCircle,
  Wallet
} from 'lucide-react';
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase, setDocumentNonBlocking, deleteDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { CountUp } from '@/components/ui/count-up';
import { format, parseISO, isSameMonth, isValid } from 'date-fns';
import { analyzeWishlistAffordability, AiWishlistAffordabilityOutput } from '@/ai/flows/ai-wishlist-affordability-flow';

export default function WishlistPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const [newItem, setNewItem] = useState({ name: '', cost: '', priority: 'medium' });
  const [isAdding, setIsAdding] = useState(false);
  const [isPredicting, setIsPredicting] = useState(false);
  const [affordabilityResult, setAffordabilityResult] = useState<AiWishlistAffordabilityOutput | null>(null);

  const wishlistQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(
      collection(db, 'users', user.uid, 'wishlistItems'),
      orderBy('createdAt', 'desc')
    );
  }, [db, user]);

  const { data: items, isLoading } = useCollection(wishlistQuery);

  const transactionsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(collection(db, 'users', user.uid, 'transactions'), orderBy('date', 'desc'));
  }, [db, user]);

  const { data: transactions } = useCollection(transactionsQuery);

  const overviewRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid, 'financialOverview', 'main');
  }, [db, user]);

  const { data: overview } = useDoc(overviewRef);

  const stats = useMemo(() => {
    if (!items) return { totalItems: 0, completedItems: 0, pendingCost: 0, doneCost: 0 };
    return items.reduce((acc, item) => {
      acc.totalItems++;
      if (item.isDone) {
        acc.completedItems++;
        acc.doneCost += (item.price || 0);
      } else {
        acc.pendingCost += (item.price || 0);
      }
      return acc;
    }, { totalItems: 0, completedItems: 0, pendingCost: 0, doneCost: 0 });
  }, [items]);

  const runAffordabilityCheck = async () => {
    if (!items || items.length === 0 || !overview || !transactions) {
      toast({
        variant: "destructive",
        title: "More Data Needed",
        description: "Please add items to your wishlist and log transactions to start AI analysis."
      });
      return;
    }

    setIsPredicting(true);
    try {
      const now = new Date();
      const currentSavings = (transactions || []).reduce((sum, t) => sum + (t.amount || 0), 0);
      
      const currentMonthExpenses = (transactions || [])
        .filter(t => {
          const tDate = typeof t.date === 'string' ? parseISO(t.date) : new Date(t.date);
          return t.amount < 0 && isValid(tDate) && isSameMonth(tDate, now);
        })
        .reduce((sum, t) => sum + Math.abs(t.amount || 0), 0);

      const res = await analyzeWishlistAffordability({
        currentSavings,
        monthlyIncome: overview.monthlyInflow || 0,
        monthlyExpenses: currentMonthExpenses,
        wishlistItems: items.filter(i => !i.isDone).map(i => ({
          id: i.id,
          productName: i.productName || 'Untitled',
          price: i.price || 0,
          priority: i.priority || 'medium'
        }))
      });

      if (res.error) {
        toast({ 
          variant: "destructive", 
          title: "AI Analysis Busy", 
          description: "The AI strategist is currently at capacity. Please try again in 60 seconds." 
        });
        return;
      }

      setAffordabilityResult(res);
      toast({ title: "Analysis Complete", description: "Gemini has reviewed your wishlist strategy." });
    } catch (err: any) {
      console.error(err);
      toast({ 
        variant: "destructive", 
        title: "Connection Error", 
        description: "Could not reach the AI strategist. Check your connection." 
      });
    } finally {
      setIsPredicting(false);
    }
  };

  const handleAddItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !user) return;

    setIsAdding(true);
    const id = crypto.randomUUID();
    const docRef = doc(db, 'users', user.uid, 'wishlistItems', id);
    const now = new Date().toISOString();

    const data = {
      id,
      userId: user.uid,
      productName: newItem.name,
      price: parseFloat(newItem.cost) || 0,
      priority: newItem.priority,
      isDone: false,
      createdAt: now,
      updatedAt: now
    };

    try {
      setDocumentNonBlocking(docRef, data, { merge: true });
      setNewItem({ name: '', cost: '', priority: 'medium' });
      toast({ title: "Added to Wishlist", description: `${newItem.name} is now on your list.` });
    } catch (err) {
      toast({ variant: "destructive", title: "Error", description: "Could not add item." });
    } finally {
      setIsAdding(false);
    }
  };

  const toggleDone = (id: string, currentStatus: boolean) => {
    if (!db || !user) return;
    const docRef = doc(db, 'users', user.uid, 'wishlistItems', id);
    updateDocumentNonBlocking(docRef, { 
      isDone: !currentStatus,
      updatedAt: new Date().toISOString()
    });
  };

  const handleDelete = (id: string) => {
    if (!db || !user) return;
    const docRef = doc(db, 'users', user.uid, 'wishlistItems', id);
    deleteDocumentNonBlocking(docRef);
  };

  if (!mounted) return null;

  return (
    <div className="min-h-screen bg-background pb-20">
      <TopNav />
      <main className="container mx-auto px-4 py-8 space-y-8 animate-in fade-in duration-500">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <Star className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl font-black tracking-tight">Wishlist Predictor</h1>
              <p className="text-muted-foreground text-sm font-medium">Analyze affordability with BeKanjoos AI.</p>
            </div>
          </div>
          <Button 
            onClick={runAffordabilityCheck} 
            disabled={isPredicting || !items?.length}
            className="rounded-2xl h-12 px-8 font-black shadow-xl gap-2 group bg-indigo-600 hover:bg-indigo-700 text-white"
          >
            {isPredicting ? <Loader2 className="h-4 w-4 animate-spin" /> : <BrainCircuit className="h-4 w-4 group-hover:scale-110 transition-transform" />}
            Analyze Affordability with AI
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="md:col-span-1 space-y-6">
            <Card className="soft-shadow border-none bg-card">
              <CardHeader>
                <CardTitle className="text-lg font-bold flex items-center gap-2">
                  <Plus className="h-5 w-5 text-primary" />
                  New Goal
                </CardTitle>
                <CardDescription className="text-[10px] font-black uppercase tracking-widest">Target your next win</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddItem} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Product Name</Label>
                    <Input 
                      id="name" 
                      placeholder="e.g. iPhone 16 Pro" 
                      value={newItem.name} 
                      onChange={(e) => setNewItem(p => ({ ...p, name: e.target.value }))}
                      required
                      className="h-12 rounded-xl bg-muted/30 border-none px-4"
                      suppressHydrationWarning
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cost" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Price (₹)</Label>
                    <Input 
                      id="cost" 
                      type="number"
                      placeholder="99900" 
                      value={newItem.cost} 
                      onChange={(e) => setNewItem(p => ({ ...p, cost: e.target.value }))}
                      required
                      className="h-12 rounded-xl bg-muted/30 border-none px-4"
                      suppressHydrationWarning
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Priority</Label>
                    <Select value={newItem.priority} onValueChange={(v) => setNewItem(p => ({ ...p, priority: v }))}>
                      <SelectTrigger className="h-12 rounded-xl bg-muted/30 border-none">
                        <SelectValue placeholder="Select Priority" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="high">High Priority</SelectItem>
                        <SelectItem value="medium">Medium Priority</SelectItem>
                        <SelectItem value="low">Low Priority</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <Button type="submit" className="w-full h-12 font-black rounded-xl shadow-lg" disabled={isAdding}>
                    {isAdding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
                    Add to Wishlist
                  </Button>
                </form>
              </CardContent>
            </Card>

            {affordabilityResult && (
              <Card className="soft-shadow border-none bg-primary text-primary-foreground animate-in zoom-in-95 duration-500">
                <CardHeader>
                  <CardTitle className="text-sm font-black flex items-center gap-2 uppercase tracking-widest">
                    <BrainCircuit className="h-4 w-4" /> AI Strategy Result
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-widest opacity-70">Expert Advice</p>
                    <p className="text-xs font-medium leading-relaxed italic">
                      "{affordabilityResult.financial_advice}"
                    </p>
                  </div>
                  <div className="space-y-2">
                    <p className="text-[10px] font-black uppercase tracking-widest opacity-70">Total Savings Needed</p>
                    <p className="text-xl font-black">₹{affordabilityResult.savings_needed.toLocaleString()}</p>
                  </div>
                  <Button 
                    variant="secondary" 
                    size="sm" 
                    onClick={() => setAffordabilityResult(null)}
                    className="w-full h-10 rounded-xl font-bold text-[10px] uppercase tracking-widest"
                  >
                    Clear Analysis
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>

          <div className="md:col-span-2 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card className="soft-shadow border-none bg-indigo-600 text-white">
                <CardHeader className="p-4 pb-0">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80">Pending Goals Value</p>
                </CardHeader>
                <CardContent className="p-4 pt-1">
                  <p className="text-2xl font-black">₹<CountUp end={stats.pendingCost} duration={800} /></p>
                </CardContent>
              </Card>
              <Card className="soft-shadow border-none bg-emerald-600 text-white">
                <CardHeader className="p-4 pb-0">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80">Fulfilled Goals Value</p>
                </CardHeader>
                <CardContent className="p-4 pt-1">
                  <p className="text-2xl font-black">₹<CountUp end={stats.doneCost} duration={800} /></p>
                </CardContent>
              </Card>
            </div>

            {/* AI Insights Display */}
            {affordabilityResult && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 animate-in slide-in-from-top-4 duration-500">
                <Card className="soft-shadow border-none bg-emerald-50 dark:bg-emerald-950/20 border-emerald-100">
                  <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-xs font-black uppercase tracking-widest text-emerald-600 flex items-center gap-2">
                      <CheckCircle2 className="h-3 w-3" /> Affordable Now
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    {affordabilityResult.affordable_now.length > 0 ? (
                      <ul className="space-y-1">
                        {affordabilityResult.affordable_now.map((name, i) => (
                          <li key={i} className="text-xs font-bold flex items-center gap-2">
                            <ArrowRightCircle className="h-2.5 w-2.5" /> {name}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[10px] text-muted-foreground italic">Patience required...</p>
                    )}
                  </CardContent>
                </Card>
                <Card className="soft-shadow border-none bg-amber-50 dark:bg-amber-950/20 border-amber-100">
                  <CardHeader className="p-4 pb-2">
                    <CardTitle className="text-xs font-black uppercase tracking-widest text-amber-600 flex items-center gap-2">
                      <Timer className="h-3 w-3" /> Save More For
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-4 pt-0">
                    {affordabilityResult.not_affordable.length > 0 ? (
                      <ul className="space-y-1">
                        {affordabilityResult.not_affordable.map((name, i) => (
                          <li key={i} className="text-xs font-bold flex items-center gap-2">
                            <ArrowRightCircle className="h-2.5 w-2.5" /> {name}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-[10px] text-muted-foreground italic">List cleared!</p>
                    )}
                  </CardContent>
                </Card>
              </div>
            )}

            <div className="space-y-4">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4 opacity-30">
                  <Loader2 className="h-10 w-10 animate-spin" />
                  <p className="text-sm font-bold uppercase tracking-widest">Reviewing Ledger...</p>
                </div>
              ) : items?.length ? (
                items.map((item) => (
                  <Card key={item.id} className={cn(
                    "soft-shadow border-none overflow-hidden transition-all duration-300",
                    item.isDone ? "opacity-60 bg-muted/20" : "bg-card hover:-translate-y-1"
                  )}>
                    <CardContent className="p-0">
                      <div className="p-6 flex items-center gap-6">
                        <div className="flex items-center justify-center h-12 w-12 rounded-2xl bg-primary/5 text-primary shrink-0">
                          {item.isDone ? <CheckCircle2 className="h-6 w-6 text-emerald-500" /> : <CreditCard className="h-6 w-6" />}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3">
                            <h3 className={cn("text-lg font-bold truncate tracking-tight", item.isDone && "line-through")}>
                              {item.productName}
                            </h3>
                            {item.priority === 'high' && !item.isDone && (
                              <Badge className="bg-rose-500 text-white border-none text-[8px] font-black uppercase px-2">High</Badge>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                            <p className="text-sm font-black text-primary">₹{(item.price || 0).toLocaleString('en-IN')}</p>
                            <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-bold uppercase tracking-widest">
                              <History className="h-3 w-3" />
                              {item.createdAt ? format(parseISO(item.createdAt), 'MMM d, yyyy') : 'Recently'}
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-3 shrink-0">
                          <Checkbox 
                            checked={item.isDone} 
                            onCheckedChange={() => toggleDone(item.id, item.isDone)}
                            className="h-6 w-6 rounded-lg border-2"
                          />
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            className="h-10 w-10 text-destructive hover:bg-destructive/10 rounded-xl"
                            onClick={() => handleDelete(item.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
                  <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center">
                    <Star className="h-10 w-10 text-muted-foreground/40" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xl font-bold">Your wishlist is empty</p>
                    <p className="text-sm text-muted-foreground max-w-xs">Start adding things you want. BeKanjoos AI will help you afford them.</p>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}
