"use client";

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Loader2, Sparkles, CheckCircle2 } from 'lucide-react';
import { useUser, useFirestore, setDocumentNonBlocking } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { aiCategorizeTransaction } from '@/ai/flows/ai-categorize-transaction-flow';

interface AddTransactionDialogProps {
  triggerClassName?: string;
}

export function AddTransactionDialog({ triggerClassName }: AddTransactionDialogProps) {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [aiResult, setAiResult] = useState<string | null>(null);
  
  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    category: '',
    date: new Date().toISOString().split('T')[0]
  });

  const handleAiCategorize = async () => {
    if (!formData.description || !formData.amount) {
      toast({
        variant: "destructive",
        title: "Missing Details",
        description: "Enter a description and amount first."
      });
      return;
    }

    setIsAnalyzing(true);
    setAiResult(null);

    // Force a 1-second "Analyzing..." animation as requested
    const analysisDelay = new Promise(resolve => setTimeout(resolve, 1000));
    
    try {
      const [aiResponse] = await Promise.all([
        aiCategorizeTransaction({
          description: formData.description,
          amount: parseFloat(formData.amount),
          date: formData.date
        }),
        analysisDelay
      ]);

      if (aiResponse.category) {
        setFormData(prev => ({ ...prev, category: aiResponse.category! }));
        setAiResult(aiResponse.category);
        toast({
          title: "AI Analysis Complete",
          description: `Transaction identified as ${aiResponse.category}.`
        });
      }
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Analysis Failed",
        description: "AI service is currently busy. Please set category manually."
      });
    } finally {
      setIsAnalyzing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !user) {
      toast({
        variant: "destructive",
        title: "Session Error",
        description: "Please sign in again."
      });
      return;
    }

    const rawAmount = parseFloat(formData.amount);
    if (isNaN(rawAmount) || rawAmount === 0) {
      toast({
        variant: "destructive",
        title: "Missing Amount",
        description: "Please enter a valid amount."
      });
      return;
    }

    if (!formData.category) {
      toast({
        variant: "destructive",
        title: "Category required",
        description: "Please enter a category."
      });
      return;
    }

    setIsSaving(true);
    
    // Expenses are stored as negative numbers internally
    const finalAmount = rawAmount > 0 ? -rawAmount : rawAmount;

    const transactionsRef = collection(db, 'users', user.uid, 'transactions');
    const newDocRef = doc(transactionsRef);
    const now = new Date().toISOString();
    
    const categoryName = formData.category || 'Miscellaneous';
    const categoryId = categoryName.toLowerCase().trim().replace(/\s+/g, '-');

    const newTx = {
      id: newDocRef.id,
      userId: user.uid,
      description: formData.description,
      amount: finalAmount,
      category: categoryName,
      date: formData.date,
      type: 'expense',
      isManuallyEntered: true,
      categoryId: categoryId || 'misc',
      createdAt: now,
      updatedAt: now
    };

    try {
      setDocumentNonBlocking(newDocRef, newTx, { merge: true });
      
      toast({
        title: "Transaction Saved",
        description: `Successfully added ₹${Math.abs(rawAmount).toLocaleString('en-IN')}.`
      });

      setFormData({
        description: '',
        amount: '',
        category: '',
        date: new Date().toISOString().split('T')[0]
      });
      setAiResult(null);
      setIsOpen(false);
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Save failed",
        description: "An unexpected error occurred."
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className={cn("w-full sm:w-auto gap-2 shadow-sm font-semibold", triggerClassName)}>
          <Plus className="h-4 w-4" /> Add Transaction
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] rounded-[2rem] border-none soft-shadow p-8">
        <DialogHeader>
          <DialogTitle className="text-xl font-black tracking-tight">New Transaction</DialogTitle>
          <DialogDescription className="text-xs font-bold uppercase tracking-widest opacity-60">
            Record your spending quickly.
          </DialogDescription>
        </DialogHeader>
        
        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="grid gap-5">
            <div className="grid gap-2">
              <Label htmlFor="description" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Description</Label>
              <Input
                id="description"
                placeholder="e.g. Dinner with friends"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                required
                className="h-12 rounded-2xl bg-muted/30 border-none px-4"
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="amount" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Amount (₹)</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                  required
                  className="h-12 rounded-2xl bg-muted/30 border-none px-4"
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="date" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                  required
                  className="h-12 rounded-2xl bg-muted/30 border-none px-4"
                />
              </div>
            </div>

            <div className="grid gap-2 relative">
              <div className="flex items-center justify-between mb-1">
                <Label htmlFor="category" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Category</Label>
                <button
                  type="button"
                  onClick={handleAiCategorize}
                  disabled={isAnalyzing || !formData.description}
                  className="text-[10px] font-black uppercase tracking-widest text-primary hover:text-primary/80 transition-colors flex items-center gap-1.5 disabled:opacity-40"
                >
                  {isAnalyzing ? <Loader2 className="h-3 w-3 animate-spin" /> : <Sparkles className="h-3 w-3" />}
                  AI Categorize
                </button>
              </div>
              
              <div className="relative">
                <Input
                  id="category"
                  placeholder="e.g. Dining Out"
                  value={formData.category}
                  onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                  required
                  className={cn(
                    "h-12 rounded-2xl bg-muted/30 border-none px-4 transition-all",
                    isAnalyzing && "opacity-50 animate-pulse"
                  )}
                />
                {isAnalyzing && (
                  <div className="absolute inset-0 flex items-center px-4 pointer-events-none">
                    <p className="text-xs font-bold text-primary italic animate-in fade-in duration-300">
                      Analyzing transaction...
                    </p>
                  </div>
                )}
                {aiResult && !isAnalyzing && (
                  <div className="absolute right-4 top-1/2 -translate-y-1/2 flex items-center gap-1.5 text-emerald-500 animate-in zoom-in-95 duration-300">
                    <CheckCircle2 className="h-4 w-4" />
                    <span className="text-[10px] font-black uppercase tracking-tighter">AI Success</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <DialogFooter className="pt-2">
            <Button 
              type="submit" 
              className="w-full h-14 font-black rounded-2xl text-lg shadow-xl hover:scale-[1.02] transition-transform" 
              disabled={isSaving || isAnalyzing}
            >
              {isSaving ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : null}
              {isSaving ? "Saving..." : "Save Transaction"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
