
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
      setFormData(prev => ({ 
        ...prev, 
        category: result.category, 
        merchant: formData.merchant || formData.description 
      }));
      toast({
        title: "Categorized!",
        description: `AI suggested: ${result.category}`
      });
    } catch (error: any) {
      console.error("AI Categorization failed", error);
      const isQuotaError = error.message?.includes('429') || error.message?.includes('RESOURCE_EXHAUSTED');
      toast({
        variant: "destructive",
        title: isQuotaError ? "AI is busy" : "Categorization failed",
        description: isQuotaError 
          ? "The AI is currently at its limit. Please enter the category manually for now."
          : "Could not auto-categorize. Please type the category yourself."
      });
    } finally {
      setIsCategorizing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !user) return;

    const rawAmount = parseFloat(formData.amount);
    if (isNaN(rawAmount) || rawAmount === 0) {
      toast({
        variant: "destructive",
        title: "Invalid amount",
        description: "Please enter a valid amount greater than 0."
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
    
    // Invert positive input to negative (expense) for the database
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
      setDocumentNonBlocking(newDocRef, newTx, { merge: true });
      
      toast({
        title: "Success",
        description: "Transaction saved successfully."
      });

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
        description: "There was an error saving to the database."
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2">
          <Plus className="h-4 w-4" /> Add Transaction
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>New Transaction</DialogTitle>
          <DialogDescription>
            Enter details manually or let AI suggest a category.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                placeholder="e.g. Lunch at Cafe"
                value={formData.description}
                onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
                required
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label htmlFor="amount">Amount (₹)</Label>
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
                <Label htmlFor="date">Date</Label>
                <Input
                  id="date"
                  type="date"
                  value={formData.date}
                  onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                  required
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="merchant">Merchant (Optional)</Label>
              <Input
                id="merchant"
                placeholder="e.g. Starbucks"
                value={formData.merchant}
                onChange={(e) => setFormData(prev => ({ ...prev, merchant: e.target.value }))}
              />
            </div>
            <div className="grid gap-2 relative">
              <Label htmlFor="category">Category</Label>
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
                  className="shrink-0"
                  title="Auto-categorize with AI"
                >
                  {isCategorizing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-accent" />}
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" className="w-full" disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              {isSaving ? "Saving..." : "Save Transaction"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
