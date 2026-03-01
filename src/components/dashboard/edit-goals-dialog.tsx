
"use client";

import { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Target, ShieldCheck, Loader2, Edit2, Wallet } from 'lucide-react';
import { useUser, useFirestore, useDoc, useMemoFirebase, setDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

interface EditGoalsDialogProps {
  triggerClassName?: string;
}

export function EditGoalsDialog({ triggerClassName }: EditGoalsDialogProps) {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const overviewRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid, 'financialOverview', 'main');
  }, [db, user]);

  const { data: overview } = useDoc(overviewRef);

  const [formData, setFormData] = useState({
    globalMonthlyBudget: '',
    targetSafetyMargin: '',
    monthlyInflow: '',
  });

  useEffect(() => {
    if (overview) {
      setFormData({
        globalMonthlyBudget: overview.globalMonthlyBudget?.toString() || '',
        targetSafetyMargin: overview.targetSafetyMargin?.toString() || '',
        monthlyInflow: overview.monthlyInflow?.toString() || '',
      });
    }
  }, [overview]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !user || !overviewRef) return;

    const budgetValue = parseFloat(formData.globalMonthlyBudget);
    const marginValue = parseFloat(formData.targetSafetyMargin);
    const inflowValue = parseFloat(formData.monthlyInflow);

    if (isNaN(budgetValue) || budgetValue < 0) {
      toast({ variant: "destructive", title: "Invalid budget amount" });
      return;
    }

    setIsSaving(true);
    
    const updateData = {
      userId: user.uid,
      globalMonthlyBudget: budgetValue,
      targetSafetyMargin: isNaN(marginValue) ? 0 : marginValue,
      monthlyInflow: isNaN(inflowValue) ? 0 : inflowValue,
      updatedAt: new Date().toISOString()
    };

    try {
      setDocumentNonBlocking(overviewRef, updateData, { merge: true });
      toast({
        title: "Goals Updated",
        description: "Your financial targets have been saved successfully."
      });
      setIsOpen(false);
    } catch (err) {
      toast({ variant: "destructive", title: "Failed to update goals" });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button 
          variant="outline" 
          size="sm" 
          className={cn("gap-2 font-bold h-9", triggerClassName)}
        >
          <Edit2 className="h-3.5 w-3.5" /> Edit Goals
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Target className="h-5 w-5 text-primary" />
            Customize Financial Goals
          </DialogTitle>
          <DialogDescription>
            Set your overall monthly spending limit and target savings.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <div className="grid gap-5">
            <div className="grid gap-2">
              <Label htmlFor="monthlyInflow" className="font-semibold flex items-center gap-2">
                <Wallet className="h-4 w-4 text-teal-600" />
                Monthly Income / Inflow (₹)
              </Label>
              <Input
                id="monthlyInflow"
                type="number"
                placeholder="e.g. 75000"
                value={formData.monthlyInflow}
                onChange={(e) => setFormData(prev => ({ ...prev, monthlyInflow: e.target.value }))}
                required
              />
              <p className="text-[10px] text-muted-foreground">Your primary monthly take-home income.</p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="globalMonthlyBudget" className="font-semibold flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" />
                Monthly Spending Limit (₹)
              </Label>
              <Input
                id="globalMonthlyBudget"
                type="number"
                placeholder="e.g. 50000"
                value={formData.globalMonthlyBudget}
                onChange={(e) => setFormData(prev => ({ ...prev, globalMonthlyBudget: e.target.value }))}
                required
              />
              <p className="text-[10px] text-muted-foreground">This is your hard limit for all expenses combined.</p>
            </div>
            <div className="grid gap-2">
              <Label htmlFor="targetSafetyMargin" className="font-semibold flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 text-green-600" />
                Target Safety Margin (₹)
              </Label>
              <Input
                id="targetSafetyMargin"
                type="number"
                placeholder="e.g. 10000"
                value={formData.targetSafetyMargin}
                onChange={(e) => setFormData(prev => ({ ...prev, targetSafetyMargin: e.target.value }))}
              />
              <p className="text-[10px] text-muted-foreground">The "buffer" or savings goal you want to maintain each month.</p>
            </div>
          </div>
          <DialogFooter className="pt-4">
            <Button type="submit" className="w-full h-11 font-bold" disabled={isSaving}>
              {isSaving ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
              Update My Goals
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
