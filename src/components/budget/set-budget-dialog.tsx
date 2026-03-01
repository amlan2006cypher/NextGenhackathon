"use client";

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Plus, Target, Loader2 } from 'lucide-react';
import { useUser, useFirestore, setDocumentNonBlocking } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';

export function SetBudgetDialog() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    categoryName: '',
    budgetedAmount: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !user) return;

    const amountValue = parseFloat(formData.budgetedAmount);
    if (isNaN(amountValue) || amountValue <= 0) {
      toast({ variant: "destructive", title: "Invalid amount" });
      return;
    }

    setIsSaving(true);
    
    const budgetId = formData.categoryName.toLowerCase().trim().replace(/\s+/g, '-');
    const docRef = doc(db, 'users', user.uid, 'budgets', budgetId);
    
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString().split('T')[0];
    const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).toISOString().split('T')[0];

    const budgetData = {
      id: budgetId,
      userId: user.uid,
      categoryId: budgetId,
      categoryName: formData.categoryName,
      budgetedAmount: amountValue,
      startDate: startOfMonth,
      endDate: endOfMonth,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };

    try {
      setDocumentNonBlocking(docRef, budgetData, { merge: true });
      toast({
        title: "Budget Goal Saved",
        description: `Your ${formData.categoryName} goal is now active.`
      });
      setIsOpen(false);
      setFormData({ categoryName: '', budgetedAmount: '' });
    } catch (err) {
      toast({ variant: "destructive", title: "Failed to save budget" });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 flex-1 sm:flex-none">
          <Plus className="h-4 w-4" /> Add Custom Goal
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            Set Budget Goal
          </DialogTitle>
          <DialogDescription>
            Define your custom spending limit for a category.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid gap-4">
            <div className="grid gap-2">
              <Label htmlFor="categoryName">Category Name</Label>
              <Input
                id="categoryName"
                placeholder="e.g. Dining Out"
                value={formData.categoryName}
                onChange={(e) => setFormData(prev => ({ ...prev, categoryName: e.target.value }))}
                required
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="budgetedAmount">Monthly Limit (₹)</Label>
              <Input
                id="budgetedAmount"
                type="number"
                step="100"
                placeholder="0.00"
                value={formData.budgetedAmount}
                onChange={(e) => setFormData(prev => ({ ...prev, budgetedAmount: e.target.value }))}
                required
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" className="w-full" disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Save Budget Goal
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}