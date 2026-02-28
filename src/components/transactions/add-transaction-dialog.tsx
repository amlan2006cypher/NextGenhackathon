
"use client";

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Sparkles, Loader2 } from 'lucide-react';
import { aiCategorizeTransaction } from '@/ai/flows/ai-categorize-transaction-flow';
import { useUser, useFirestore, setDocumentNonBlocking } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface AddTransactionDialogProps {
  triggerClassName?: string;
}

export function AddTransactionDialog({ triggerClassName }: AddTransactionDialogProps) {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isCategorizing, setIsCategorizing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    category: '',
    date: new Date().toISOString().split('T')[0]
  });

  const handleCategorize = async () => {
    if (!formData.description) {
      toast({
        variant: "destructive",
        title: "Description required",
        description: "Please enter a description first."
      });
      return;
    }
    
    setIsCategorizing(true);
    try {
      const amountValue = parseFloat(formData.amount) || 0;
      const result = await aiCategorizeTransaction({
        description: formData.description,
        amount: amountValue
      });

      if (result.error) {
        toast({
          variant: "destructive",
          title: "AI is busy",
          description: result.error
        });
      } else if (result.category) {
        setFormData(prev => ({ 
          ...prev, 
          category: result.category || ''
        }));
        toast({
          title: "Categorized!",
          description: `AI suggested: ${result.category}`
        });
      }
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Categorization failed",
        description: "Could not reach the AI service."
      });
    } finally {
      setIsCategorizing(false);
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
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">New Transaction</DialogTitle>
          <DialogDescription>
            Record your spending quickly.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid gap-5">
            <div className="grid gap-2">
              <Label htmlFor="description" className="font-semibold">Description</Label>
              <Input
                id="description"
                placeholder="e.g. Grocery shopping"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                required
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="amount" className="font-semibold">Amount (₹)</Label>
                <Input
                  id="amount"
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  value={formData.amount}
                  onChange={(e) => setFormData(prev => ({ ...prev, amount: e.target.value }))}
                  required
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="date" className="font-semibold">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                  required
                />
              </div>
            </div>
            <div className="grid gap-2 relative">
              <Label htmlFor="category" className="font-semibold">Category</Label>
              <div className="flex gap-2">
                <Input
                  id="category"
                  placeholder="e.g. Dining Out"
                  value={formData.category}
                  onChange={(e) => setFormData(prev => ({ ...prev, category: e.target.value }))}
                  required
                  className="flex-1"
                />
                <Button
                  type="button"
                  size="icon"
                  variant="outline"
                  onClick={handleCategorize}
                  disabled={isCategorizing || !formData.description}
                  className="shrink-0 hover:bg-primary/5 border-primary/20"
                  title="Auto-categorize"
                >
                  {isCategorizing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-primary" />}
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter className="pt-4">
            <Button type="submit" className="w-full h-11 font-bold text-lg" disabled={isSaving}>
              {isSaving ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : null}
              {isSaving ? "Saving..." : "Save Transaction"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
