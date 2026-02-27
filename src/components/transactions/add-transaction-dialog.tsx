
"use client";

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Sparkles, Loader2, AlertCircle } from 'lucide-react';
import { aiCategorizeTransaction } from '@/ai/flows/ai-categorize-transaction-flow';
import { useUser, useFirestore, setDocumentNonBlocking } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

export function AddTransactionDialog() {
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
    merchant: '',
    date: new Date().toISOString().split('T')[0]
  });

  const handleCategorize = async () => {
    if (!formData.description) {
      toast({
        variant: "destructive",
        title: "Description required",
        description: "Please enter a description (e.g., 'Blinkit') first."
      });
      return;
    }
    
    setIsCategorizing(true);
    try {
      const amountValue = parseFloat(formData.amount) || 0;
      const result = await aiCategorizeTransaction({
        description: formData.description,
        amount: amountValue,
        merchant: formData.merchant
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
          category: result.category || '', 
          merchant: formData.merchant || formData.description 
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
        description: "Could not reach the AI service. Please type the category yourself."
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
        description: "Please sign in again to save transactions."
      });
      return;
    }

    const rawAmount = parseFloat(formData.amount);
    if (isNaN(rawAmount) || rawAmount === 0) {
      toast({
        variant: "destructive",
        title: "Missing Amount",
        description: "Please enter a valid amount for this transaction."
      });
      return;
    }

    if (!formData.category) {
      toast({
        variant: "destructive",
        title: "Category required",
        description: "Please enter a category or use AI to guess it."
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
      merchant: formData.merchant || formData.description,
      date: formData.date,
      type: 'expense',
      isManuallyEntered: true,
      categoryId: categoryId || 'misc',
      createdAt: now,
      updatedAt: now
    };

    try {
      // Non-blocking call updates UI optimistically
      setDocumentNonBlocking(newDocRef, newTx, { merge: true });
      
      toast({
        title: "Transaction Saved",
        description: `Successfully added ₹${rawAmount.toLocaleString('en-IN')} to ${categoryName}.`
      });

      // Clear form and close dialog
      setFormData({
        description: '',
        amount: '',
        category: '',
        merchant: '',
        date: new Date().toISOString().split('T')[0]
      });
      setIsOpen(false);
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Save failed",
        description: "An unexpected error occurred while saving."
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 shadow-sm font-semibold">
          <Plus className="h-4 w-4" /> Add Transaction
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="text-xl font-bold">New Transaction</DialogTitle>
          <DialogDescription>
            Record your spending. Use the AI magic to save time!
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid gap-5">
            <div className="grid gap-2">
              <Label htmlFor="description" className="font-semibold">Description</Label>
              <Input
                id="description"
                placeholder="e.g. Blinkit Groceries"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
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
                  title="Auto-categorize with AI"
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
