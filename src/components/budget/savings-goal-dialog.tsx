
'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Target, Loader2, Sparkles, Plus } from 'lucide-react';
import { useUser, useFirestore } from '@/firebase';
import { doc } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useToast } from '@/hooks/use-toast';

export function SavingsGoalDialog() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    targetAmount: '',
    deadline: '',
    emoji: '🎯'
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!db || !user) return;

    const target = parseFloat(formData.targetAmount);
    if (isNaN(target) || target <= 0) {
      toast({ variant: "destructive", title: "Invalid target amount" });
      return;
    }

    setIsSaving(true);
    const goalId = crypto.randomUUID();
    const docRef = doc(db, 'users', user.uid, 'savingsGoals', goalId);

    const goalData = {
      id: goalId,
      userId: user.uid,
      title: formData.title,
      targetAmount: target,
      currentAmount: 0,
      deadline: formData.deadline,
      emoji: formData.emoji,
      createdAt: new Date().toISOString()
    };

    try {
      setDocumentNonBlocking(docRef, goalData, { merge: true });
      toast({ title: "Financial Goal Set", description: `You're now tracking: ${formData.title}` });
      setIsOpen(false);
      setFormData({ title: '', targetAmount: '', deadline: '', emoji: '🎯' });
    } catch (err) {
      toast({ variant: "destructive", title: "Failed to save goal" });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="gap-2 h-10 px-6 font-bold shadow-lg">
          <Plus className="h-4 w-4" /> New Savings Goal
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] rounded-[2rem] p-8">
        <DialogHeader>
          <DialogTitle className="text-xl font-black">Financial Target</DialogTitle>
          <DialogDescription className="text-xs font-bold uppercase tracking-widest opacity-60">
            What are we saving for today?
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          <div className="grid gap-5">
            <div className="grid gap-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Goal Name</Label>
              <Input
                placeholder="e.g. Dream Vacation or MacBook Pro"
                value={formData.title}
                onChange={(e) => setFormData(p => ({ ...p, title: e.target.value }))}
                required
                className="h-12 rounded-xl bg-muted/30 border-none"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="grid gap-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Target (₹)</Label>
                <Input
                  type="number"
                  placeholder="50000"
                  value={formData.targetAmount}
                  onChange={(e) => setFormData(p => ({ ...p, targetAmount: e.target.value }))}
                  required
                  className="h-12 rounded-xl bg-muted/30 border-none"
                />
              </div>
              <div className="grid gap-2">
                <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Emoji</Label>
                <Input
                  placeholder="🏝️"
                  value={formData.emoji}
                  onChange={(e) => setFormData(p => ({ ...p, emoji: e.target.value }))}
                  className="h-12 rounded-xl bg-muted/30 border-none text-center text-xl"
                />
              </div>
            </div>
            <div className="grid gap-2">
              <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Target Date</Label>
              <Input
                type="date"
                value={formData.deadline}
                onChange={(e) => setFormData(p => ({ ...p, deadline: e.target.value }))}
                className="h-12 rounded-xl bg-muted/30 border-none"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="submit" className="w-full h-14 font-black rounded-2xl text-lg shadow-xl" disabled={isSaving}>
              {isSaving ? <Loader2 className="h-5 w-5 animate-spin mr-2" /> : <Sparkles className="h-5 w-5 mr-2" />}
              Set Goal
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
