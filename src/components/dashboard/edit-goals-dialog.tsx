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
      <DialogContent className="sm:max-w-[425px] rounded-[2rem] border-none soft-shadow p-8">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl font-black">
            <Target className="h-5 w-5 text-primary" />
            Financial Goals
          </DialogTitle>
          <DialogDescription className="text-xs font-bold uppercase tracking-widest opacity-60">
            Configure your monthly inflow and limits.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="grid gap-5">
            <div className="grid gap-2">
              <Label htmlFor="monthlyInflow" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">
                Monthly Inflow (Income)
              </Label>
              <Input
                id="monthlyInflow"
                type="number"
                step="100"
                placeholder="e.g. 75000"
                value={formData.monthlyInflow}
                onChange={(e) => setFormData(prev => ({ ...prev, monthlyInflow: e.target.value }))}
                required
                className="h-12 rounded-2xl bg-muted/30 border-none px-4"
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="globalMonthlyBudget" className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">
                Monthly Budget (Spending Limit)
              </Label>
              <Input
                id="globalMonthlyBudget"
                type="number"
                step="100"
                placeholder="e.g. 50000"
                value={formData.globalMonthlyBudget}
                onChange={(e) => setFormData(prev => ({ ...prev, globalMonthlyBudget: e.target.value }))}
                required
                className="h-12 rounded-2xl bg-muted/30 border-none px-4"
              />
            </div>
          </div>
          <DialogFooter className="pt-4">
            <Button type="submit" className="w-full h-14 font-black rounded-2xl text-lg shadow-xl hover:scale-[1.02] transition-transform" disabled={isSaving}>
              {isSaving ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : null}
              Update Goals
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}