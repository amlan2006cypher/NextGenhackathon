"use client";

import { useState, useMemo } from 'react';
import { TopNav } from '@/components/nav/top-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';
import { Star, Plus, Trash2, Loader2, CreditCard, Sparkles, CheckCircle2, History, Timer, BrainCircuit, TrendingUp } from 'lucide-react';
import { useUser, useFirestore, useCollection, useDoc, useMemoFirebase, setDocumentNonBlocking, deleteDocumentNonBlocking, updateDocumentNonBlocking } from '@/firebase';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { CountUp } from '@/components/ui/count-up';
import { format, parseISO, isSameMonth, isValid } from 'date-fns';
import { getWishlistPredictions, AiWishlistPredictionOutput } from '@/ai/flows/ai-wishlist-prediction-flow';

export default function WishlistPage() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();

  const [newItem, setNewItem] = useState({ name: '', cost: '' });
  const [isAdding, setIsAdding] = useState(false);
  const [isPredicting, setIsPredicting] = useState(false);
  const [predictions, setPredictions] = useState<AiWishlistPredictionOutput | null>(null);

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
        acc.doneCost += (item.estimatedCost || 0);
      } else {
        acc.pendingCost += (item.estimatedCost || 0);
      }
      return acc;
    }, { totalItems: 0, completedItems: 0, pendingCost: 0, doneCost: 0 });
  }, [items]);

  const runAiStrategy = async () => {
    if (!items || items.length === 0 || !overview || !transactions) {
      toast({
        title: "More Data Needed",
        description: "Set your monthly income and log some transactions to enable AI strategy."
      });
      return;
    }

    setIsPredicting(true);
    try {
      const now = new Date();
      const currentMonthKey = format(now, 'yyyy-MM');
      
      // Calculate historical monthly surplus (Average of all previous months)
      const monthlySurplusMap: Record<string, number> = {};
      
      transactions.forEach(t => {
        try {
          const d = typeof t.date === 'string' ? parseISO(t.date) : t.date;
          if (!isValid(d)) return;
          const key = format(d, 'yyyy-MM');
          
          // Grouping net flow (Income + Expenses) per month
          monthlySurplusMap[key] = (monthlySurplusMap[key] || 0) + t.amount;
        } catch (e) {}
      });

      // Filter out current month to get strictly "previous" months for historical average
      const previousMonthKeys = Object.keys(monthlySurplusMap).filter(key => key !== currentMonthKey);
      
      let avgHistoricalMonthlySurplus = 0;
      if (previousMonthKeys.length > 0) {
        const totalSurplus = previousMonthKeys.reduce((sum, key) => sum + monthlySurplusMap[key], 0);
        avgHistoricalMonthlySurplus = totalSurplus / previousMonthKeys.length;
      } else {
        // Fallback to current month net flow if no previous history exists
        avgHistoricalMonthlySurplus = monthlySurplusMap[currentMonthKey] || 0;
      }

      const currentMonthExpenses = transactions
        .filter(t => {
          const tDate = typeof t.date === 'string' ? parseISO(t.date) : new Date(t.date);
          return t.amount < 0 && isValid(tDate) && isSameMonth(tDate, now);
        })
        .reduce((sum, t) => sum + Math.abs(t.amount), 0);

      const res = await getWishlistPredictions({
        monthlyInflow: overview.monthlyInflow || 0,
        avgMonthlySpending: currentMonthExpenses || 0,
        avgHistoricalMonthlySurplus: avgHistoricalMonthlySurplus,
        wishlistItems: items.filter(i => !i.isDone).map(i => ({
          id: i.id,
          name: i.name,
          estimatedCost: i.estimatedCost
        }))
      });

      if (res.error) {
        throw new Error(res.error);
      }

      setPredictions(res);
      toast({ title: "Strategy Updated", description: "BeKanjoos AI has analyzed your historical savings trend." });
    } catch (err: any) {
      console.error(err);
      toast({ 
        variant: "destructive", 
        title: "AI Strategy Error", 
        description: err.message || "Failed to connect to the brain. Please try again." 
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
      name: newItem.name,
      estimatedCost: parseFloat(newItem.cost) || 0,
      currency: 'INR',
      isDone: false,
      addedDate: now.split('T')[0],
      createdAt: now,
      updatedAt: now
    };

    try {
      setDocumentNonBlocking(docRef, data, { merge: true });
      setNewItem({ name: '', cost: '' });
      toast({ title: "Added to Wishlist", description: `${newItem.name} has been added.` });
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
      completedDate: !currentStatus ? new Date().toISOString().split('T')[0] : null,
      updatedAt: new Date().toISOString()
    });
  };

  const handleDelete = (id: string) => {
    if (!db || !user) return;
    const docRef = doc(db, 'users', user.uid, 'wishlistItems', id);
    deleteDocumentNonBlocking(docRef);
  };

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
              <h1 className="text-3xl font-bold tracking-tight">Personal Wishlist</h1>
              <p className="text-muted-foreground text-sm font-medium">Plan your future rewards using historical savings data.</p>
            </div>
          </div>
          <Button 
            onClick={runAiStrategy} 
            disabled={isPredicting || !items?.length}
            className="rounded-2xl h-12 px-8 font-black shadow-xl gap-2 group"
          >
            {isPredicting ? <Loader2 className="h-4 w-4 animate-spin" /> : <BrainCircuit className="h-4 w-4 group-hover:scale-110 transition-transform" />}
            AI Strategy Prediction
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Left Column: Form & Summary */}
          <div className="md:col-span-1 space-y-6">
            <Card className="soft-shadow border-none bg-card">
              <CardHeader>
                <CardTitle className="text-lg font-bold flex items-center gap-2">
                  <Plus className="h-5 w-5 text-primary" />
                  Add New Goal
                </CardTitle>
                <CardDescription className="text-[10px] font-black uppercase tracking-widest">What are you dreaming of?</CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleAddItem} className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="name" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Item Name</Label>
                    <Input 
                      id="name" 
                      placeholder="e.g. Sony WH-1000XM5" 
                      value={newItem.name} 
                      onChange={(e) => setNewItem(p => ({ ...p, name: e.target.value }))}
                      required
                      className="h-12 rounded-xl bg-muted/30 border-none px-4"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="cost" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Estimated Cost (₹)</Label>
                    <Input 
                      id="cost" 
                      type="number"
                      placeholder="29990" 
                      value={newItem.cost} 
                      onChange={(e) => setNewItem(p => ({ ...p, cost: e.target.value }))}
                      required
                      className="h-12 rounded-xl bg-muted/30 border-none px-4"
                    />
                  </div>
                  <Button type="submit" className="w-full h-12 font-black rounded-xl shadow-lg" disabled={isAdding}>
                    {isAdding ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
                    Add to List
                  </Button>
                </form>
              </CardContent>
              <CardFooter className="pt-0 flex flex-col gap-2">
                <div className="w-full h-[1px] bg-border/50 my-2" />
                <div className="w-full flex justify-between items-center text-[10px] font-bold uppercase tracking-widest text-muted-foreground px-1">
                  <span>List Status</span>
                  <span>{stats.totalItems} Items</span>
                </div>
              </CardFooter>
            </Card>

            {predictions && (
              <Card className="soft-shadow border-none bg-indigo-600 text-white animate-in zoom-in-95 duration-500">
                <CardHeader>
                  <CardTitle className="text-sm font-black flex items-center gap-2 uppercase tracking-widest">
                    <TrendingUp className="h-4 w-4" /> Savings Potential
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm font-medium leading-relaxed opacity-90 italic">
                    "{predictions.overallSummary}"
                  </p>
                  <Button 
                    variant="ghost" 
                    size="sm" 
                    onClick={() => setPredictions(null)}
                    className="w-full h-10 rounded-xl hover:bg-white/10 text-white font-bold text-[10px] uppercase tracking-widest"
                  >
                    Clear Strategy
                  </Button>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Right Column: Wishlist List */}
          <div className="md:col-span-2 space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Card className="soft-shadow border-none bg-primary text-primary-foreground">
                <CardHeader className="p-4 pb-0">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80">Pending Value</p>
                </CardHeader>
                <CardContent className="p-4 pt-1">
                  <p className="text-2xl font-black">₹<CountUp end={stats.pendingCost} duration={800} /></p>
                </CardContent>
              </Card>
              <Card className="soft-shadow border-none bg-emerald-600 text-white">
                <CardHeader className="p-4 pb-0">
                  <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80">Fulfilled Value</p>
                </CardHeader>
                <CardContent className="p-4 pt-1">
                  <p className="text-2xl font-black">₹<CountUp end={stats.doneCost} duration={800} /></p>
                </CardContent>
              </Card>
            </div>

            <div className="space-y-4">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center py-20 gap-4 opacity-30">
                  <Loader2 className="h-10 w-10 animate-spin" />
                  <p className="text-sm font-bold uppercase tracking-widest">Loading your dreams...</p>
                </div>
              ) : items?.length ? (
                items.map((item) => {
                  const prediction = predictions?.predictions.find(p => p.itemId === item.id);
                  return (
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
                                {item.name}
                              </h3>
                              {item.isDone && (
                                <Badge variant="outline" className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[9px] font-black uppercase">
                                  Done
                                </Badge>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                              <p className="text-sm font-black text-primary">₹{item.estimatedCost.toLocaleString('en-IN')}</p>
                              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground font-bold uppercase tracking-widest">
                                <History className="h-3 w-3" />
                                {item.addedDate ? format(parseISO(item.addedDate), 'MMM d, yyyy') : 'Recently'}
                              </div>
                            </div>
                          </div>
                          <div className="flex items-center gap-3 shrink-0">
                            <div className="flex items-center gap-2 pr-2">
                              <Checkbox 
                                checked={item.isDone} 
                                onCheckedChange={() => toggleDone(item.id, item.isDone)}
                                className="h-6 w-6 rounded-lg border-2"
                              />
                              <span className="hidden sm:inline text-[10px] font-black uppercase tracking-widest text-muted-foreground">Mark Done</span>
                            </div>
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

                        {/* AI Prediction Section */}
                        {!item.isDone && prediction && (
                          <div className="bg-indigo-50 dark:bg-indigo-950/30 border-t border-indigo-100 dark:border-indigo-900/50 p-4 px-6 animate-in slide-in-from-top-2 duration-500">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                              <div className="flex items-start gap-3">
                                <Timer className="h-4 w-4 text-indigo-500 mt-0.5" />
                                <div className="space-y-1">
                                  <p className="text-[10px] font-black uppercase tracking-widest text-indigo-600 dark:text-indigo-400">Estimated Fulfillment</p>
                                  <p className="text-sm font-bold">{prediction.estimatedTimespan}</p>
                                  <p className="text-[11px] text-muted-foreground leading-tight italic">{prediction.logic}</p>
                                </div>
                              </div>
                              <div className="flex flex-col items-start sm:items-end gap-2 shrink-0">
                                <Badge className={cn(
                                  "font-black text-[9px] uppercase tracking-tighter px-3 py-1 border-none",
                                  prediction.feasibility === 'high' ? "bg-emerald-500 text-white" :
                                  prediction.feasibility === 'medium' ? "bg-amber-500 text-white" :
                                  "bg-rose-500 text-white"
                                )}>
                                  {prediction.feasibility} Feasibility
                                </Badge>
                                <p className="text-[10px] font-medium text-indigo-600 dark:text-indigo-400 max-w-[200px] text-left sm:text-right">
                                  Tip: {prediction.savingsStrategy}
                                </p>
                              </div>
                            </div>
                          </div>
                        )}
                      </CardContent>
                    </Card>
                  );
                })
              ) : (
                <div className="flex flex-col items-center justify-center py-20 text-center space-y-4">
                  <div className="h-20 w-20 rounded-full bg-muted flex items-center justify-center">
                    <Star className="h-10 w-10 text-muted-foreground/40" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xl font-bold">Your list is empty</p>
                    <p className="text-sm text-muted-foreground max-w-xs">Start adding things you want to buy. We'll help you track the discipline to get them.</p>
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
