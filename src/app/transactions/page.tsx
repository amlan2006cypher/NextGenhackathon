
"use client";

import { useState, useEffect, useMemo } from 'react';
import { TopNav } from '@/components/nav/top-nav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Trash2, ReceiptText, Loader2, Filter } from 'lucide-react';
import { AddTransactionDialog } from '@/components/transactions/add-transaction-dialog';
import { CSVUploadDialog } from '@/components/transactions/csv-upload-dialog';
import { Badge } from '@/components/ui/badge';
import { useUser, useFirestore, useCollection, useMemoFirebase, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import { cn } from '@/lib/utils';
import { CountUp } from '@/components/ui/count-up';

export default function TransactionsPage() {
  const { user } = useUser();
  const db = useFirestore();
  const [searchTerm, setSearchTerm] = useState('');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const transactionsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(
      collection(db, 'users', user.uid, 'transactions'),
      orderBy('date', 'desc')
    );
  }, [db, user]);

  const { data: transactions, isLoading } = useCollection(transactionsQuery);

  const budgetsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return collection(db, 'users', user.uid, 'budgets');
  }, [db, user]);

  const { data: budgets } = useCollection(budgetsQuery);

  const stats = useMemo(() => {
    if (!transactions) return { monthlySpent: 0, monthlyInflow: 0, remainingBalance: 0, totalBudget: 0 };
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    
    const currentMonthTransactions = (transactions || []).filter(tx => {
      const txDate = new Date(tx.date);
      return txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear;
    });

    const monthlySpent = currentMonthTransactions
      .filter(tx => tx.amount < 0)
      .reduce((sum, tx) => sum + Math.abs(tx.amount), 0);

    const monthlyInflow = currentMonthTransactions
      .filter(tx => tx.amount > 0)
      .reduce((sum, tx) => sum + tx.amount, 0);

    const totalBudget = budgets?.reduce((sum, b) => sum + (b.budgetedAmount || 0), 0) || 0;
    const remainingBalance = totalBudget - monthlySpent;

    return { monthlySpent, monthlyInflow, remainingBalance, totalBudget };
  }, [transactions, budgets]);

  const filteredTransactions = (transactions || []).filter(tx => 
    tx.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (tx.category || '').toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = (transactionId: string) => {
    if (!db || !user) return;
    const docRef = doc(db, 'users', user.uid, 'transactions', transactionId);
    deleteDocumentNonBlocking(docRef);
  };

  const getFriendlyCategory = (category: string) => {
    return `${category} 📦`;
  };

  const getCategoryColor = (category: string) => {
    return 'bg-muted text-muted-foreground border-border';
  };

  return (
    <div className="min-h-screen bg-background pb-12">
      <TopNav />
      <main className="container mx-auto px-4 py-8 space-y-6 animate-in fade-in duration-500">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <ReceiptText className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Records</h1>
              <p className="text-sm text-muted-foreground">Detailed transaction logs & batch imports.</p>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full sm:w-auto">
            <CSVUploadDialog />
            <AddTransactionDialog triggerClassName="soft-shadow" />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="soft-shadow border-none bg-primary text-primary-foreground">
            <CardHeader className="pb-2">
              <CardTitle className="text-[10px] font-bold uppercase tracking-widest">Monthly Spent</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black">₹<CountUp end={stats.monthlySpent} duration={800} /></div>
            </CardContent>
          </Card>
          <Card className="soft-shadow border-none bg-emerald-600 text-white">
            <CardHeader className="pb-2">
              <CardTitle className="text-[10px] font-bold uppercase tracking-widest">Monthly Inflow</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-black">₹<CountUp end={stats.monthlyInflow} duration={800} /></div>
            </CardContent>
          </Card>
          <Card className="soft-shadow border-none">
            <CardHeader className="pb-2">
              <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Remaining Budget</CardTitle>
            </CardHeader>
            <CardContent>
              <div className={cn("text-2xl font-black", stats.remainingBalance < 0 ? "text-destructive" : "text-emerald-600")}>
                ₹<CountUp end={stats.remainingBalance} duration={800} />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="soft-shadow border-none overflow-hidden">
          <CardHeader className="border-b py-4">
            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="relative w-full sm:max-w-[300px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input placeholder="Filter entries..." className="pl-9 bg-muted/30 border-none" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
              </div>
              <Button variant="ghost" size="sm" className="gap-2 text-[10px] font-bold uppercase tracking-widest">
                <Filter className="h-3.5 w-3.5" /> Filter Logs
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Category</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead className="text-center">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={5} className="h-48 text-center"><Loader2 className="h-8 w-8 animate-spin mx-auto text-primary/30" /></TableCell></TableRow>
                ) : filteredTransactions.map((tx) => (
                  <TableRow key={tx.id} className="group hover:bg-muted/20 transition-colors">
                    <TableCell className="text-xs text-muted-foreground">{mounted ? new Date(tx.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : ''}</TableCell>
                    <TableCell className="font-semibold text-sm">{tx.description}</TableCell>
                    <TableCell>
                      <Badge variant="outline" className={cn("font-bold text-[10px] uppercase border px-2 py-0.5 shadow-sm", getCategoryColor(tx.category))}>
                        {tx.category}
                      </Badge>
                    </TableCell>
                    <TableCell className={cn("text-right font-black tabular-nums", tx.amount < 0 ? "text-destructive" : "text-emerald-600")}>
                      {tx.amount < 0 ? '-' : '+'}₹{Math.abs(tx.amount || 0).toLocaleString('en-IN')}
                    </TableCell>
                    <TableCell className="text-center">
                      <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive hover:bg-destructive/10" onClick={() => handleDelete(tx.id)}>
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
