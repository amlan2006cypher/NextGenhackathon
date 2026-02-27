"use client";

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Sparkles, Loader2 } from 'lucide-react';
import { aiCategorizeTransaction } from '@/ai/flows/ai-categorize-transaction-flow';
import { useUser, useFirestore, addDocumentNonBlocking } from '@/firebase';
import { collection } from 'firebase/firestore';

export function AddTransactionDialog() {
  const { user } = useUser();
  const db = useFirestore();
  const [isOpen, setIsOpen] = useState(false);
  const [isCategorizing, setIsCategorizing] = useState(false);
  const [formData, setFormData] = useState({
    description: '',
    amount: '',
    category: '',
    merchant: '',
    date: new Date().toISOString().split('T')[0]
  });

  const handleCategorize = async () => {
    const amount = parseFloat(formData.amount);
    if (!formData.description || isNaN(amount)) return;
    
    setIsCategorizing(true);
    try {
      const result = await aiCategorizeTransaction({
        description: formData.description,
        amount: amount,
        merchant: formData.merchant
      });
      setFormData(prev => ({ ...prev, category: result.category }));
    } catch (error) {
      // Error handled by global listener if it was a permission issue, 
      // otherwise we just log it as a flow failure.
      console.error("AI Categorization failed", error);
    } finally {
      setIsCategorizing(false);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !user) return;

    const amount = parseFloat(formData.amount);
    if (isNaN(amount)) return;

    const transactionsRef = collection(db, 'users', user.uid, 'transactions');
    const now = new Date().toISOString();
    
    const newTx = {
      userId: user.uid,
      description: formData.description,
      amount: amount,
      category: formData.category || 'Miscellaneous',
      merchant: formData.merchant || '',
      date: formData.date, // Format: YYYY-MM-DD
      type: amount >= 0 ? 'expense' : 'income', // Simple logic for demo
      isManuallyEntered: true,
      categoryId: formData.category || 'misc', // Placeholder for relationship
      createdAt: now,
      updatedAt: now
    };

    addDocumentNonBlocking(transactionsRef, newTx);
    
    setFormData({
      description: '',
      amount: '',
      category: '',
      merchant: '',
      date: new Date().toISOString().split('T')[0]
    });
    setIsOpen(false);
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
                  disabled={isCategorizing || !formData.description || !formData.amount}
                  title="Auto-categorize with AI"
                >
                  {isCategorizing ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4 text-accent" />}
                </Button>
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" className="w-full">Save Transaction</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}