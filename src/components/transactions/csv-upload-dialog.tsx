
'use client';

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Upload, FileText, Loader2, Sparkles, CheckCircle2, AlertCircle } from 'lucide-react';
import { useUser, useFirestore } from '@/firebase';
import { collection, doc } from 'firebase/firestore';
import { setDocumentNonBlocking } from '@/firebase/non-blocking-updates';
import { useToast } from '@/hooks/use-toast';
import { aiCategorizeTransaction } from '@/ai/flows/ai-categorize-transaction-flow';
import { Progress } from '@/components/ui/progress';

export function CSVUploadDialog() {
  const { user } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [isOpen, setIsOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [status, setStatus] = useState<'idle' | 'parsing' | 'categorizing' | 'saving'>('idle');

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !user || !db) return;

    if (!file.name.endsWith('.csv')) {
      toast({ variant: "destructive", title: "Invalid File", description: "Please upload a .csv file." });
      return;
    }

    setIsProcessing(true);
    setStatus('parsing');
    setProgress(5);

    const reader = new FileReader();
    reader.onload = async (e) => {
      try {
        const text = e.target?.result as string;
        const rows = text.split('\n').filter(row => row.trim() !== '');
        
        // Skip header if it exists
        const startIdx = rows[0].toLowerCase().includes('description') ? 1 : 0;
        const dataRows = rows.slice(startIdx);

        if (dataRows.length === 0) throw new Error("No data found in CSV");

        setStatus('categorizing');
        const transactions = [];
        const batchSize = dataRows.length;

        for (let i = 0; i < dataRows.length; i++) {
          const row = dataRows[i];
          const [date, description, amount] = row.split(',').map(s => s.trim());
          const numericAmount = parseFloat(amount);

          if (isNaN(numericAmount) || !description) continue;

          // Sequential AI processing for better reliability with rate limits
          const aiRes = await aiCategorizeTransaction({
            description,
            amount: numericAmount,
            date: date || new Date().toISOString().split('T')[0]
          });

          transactions.push({
            id: crypto.randomUUID(),
            userId: user.uid,
            description,
            amount: numericAmount,
            category: aiRes.category || 'Miscellaneous',
            date: date || new Date().toISOString().split('T')[0],
            type: numericAmount < 0 ? 'expense' : 'income',
            isManuallyEntered: false,
            createdAt: new Date().toISOString()
          });

          setProgress(Math.round(((i + 1) / batchSize) * 90));
        }

        setStatus('saving');
        transactions.forEach(tx => {
          const docRef = doc(db, 'users', user.uid, 'transactions', tx.id);
          setDocumentNonBlocking(docRef, tx, { merge: true });
        });

        setProgress(100);
        toast({ title: "Import Successful", description: `Processed ${transactions.length} transactions with AI.` });
        setIsOpen(false);
      } catch (err: any) {
        toast({ variant: "destructive", title: "Import Failed", description: err.message });
      } finally {
        setIsProcessing(false);
        setStatus('idle');
        setProgress(0);
      }
    };
    reader.readAsText(file);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" className="gap-2 font-bold h-10 border-slate-200 hover:bg-slate-50">
          <Upload className="h-4 w-4" /> Bulk Import
        </Button>
      </DialogTrigger>
      <DialogContent className="sm:max-w-[425px] rounded-[2rem] p-8">
        <DialogHeader>
          <DialogTitle className="text-xl font-black">CSV Bulk Import</DialogTitle>
          <DialogDescription className="text-xs font-bold uppercase tracking-widest opacity-60">
            Upload your bank statement (Date, Description, Amount).
          </DialogDescription>
        </DialogHeader>

        <div className="py-8 space-y-6">
          {!isProcessing ? (
            <div className="border-2 border-dashed border-slate-200 rounded-2xl p-10 flex flex-col items-center justify-center text-center space-y-4 hover:border-primary/40 transition-colors group cursor-pointer relative">
              <input
                type="file"
                className="absolute inset-0 opacity-0 cursor-pointer"
                accept=".csv"
                onChange={handleFileUpload}
              />
              <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                <FileText className="h-8 w-8 text-primary" />
              </div>
              <div>
                <p className="text-sm font-bold">Click or Drag CSV here</p>
                <p className="text-[10px] text-muted-foreground uppercase tracking-widest mt-1">Maximum 50 rows per batch</p>
              </div>
            </div>
          ) : (
            <div className="space-y-4 py-4">
              <div className="flex items-center justify-between text-xs font-bold uppercase tracking-widest text-primary">
                <span className="flex items-center gap-2">
                  <Sparkles className="h-3 w-3 animate-pulse" />
                  {status === 'categorizing' ? 'AI Analyzing Flows...' : 'Processing...'}
                </span>
                <span>{progress}%</span>
              </div>
              <Progress value={progress} className="h-2" />
              <p className="text-[10px] text-muted-foreground text-center animate-pulse">
                BeKanjoos AI is analyzing your spending patterns...
              </p>
            </div>
          )}

          <div className="bg-muted/30 rounded-xl p-4 flex gap-3">
            <AlertCircle className="h-4 w-4 text-primary shrink-0" />
            <p className="text-[10px] leading-relaxed text-muted-foreground font-medium">
              Format: Ensure your CSV has columns for <span className="text-foreground font-bold">Date, Description, Amount</span>. 
              The AI will automatically handle categorization based on the description.
            </p>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
