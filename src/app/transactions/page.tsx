"use client";

import { useState, useEffect, useMemo } from 'react';
import { TopNav } from '@/components/nav/top-nav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Trash2, Filter, ReceiptText, Loader2, ArrowDownRight, Target } from 'lucide-react';
import { AddTransactionDialog } from '@/components/transactions/add-transaction-dialog';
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
    if (!transactions) return { monthlySpent: 0, remainingBalance: 0, totalBudget: 0 };

    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();

    const currentMonthTransactions = transactions.filter(tx => {
      const txDate = new Date(tx.date);
      return txDate.getMonth() === currentMonth && txDate.getFullYear() === currentYear;
    });

    const monthlySpent = currentMonthTransactions
      .filter(tx => tx.amount < 0)
      .reduce((sum, tx) => sum + Math.abs(tx.amount), 0);

    const totalBudget = budgets?.reduce((sum, b) => sum + (b.budgetedAmount || 0), 0) || 0;
    const remainingBalance = totalBudget - monthlySpent;

    return { monthlySpent, remainingBalance, totalBudget };
  }, [transactions, budgets]);

  const filteredTransactions = (transactions || []).filter(tx => 
    tx.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tx.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = (transactionId: string) => {
    if (!db || !user) return;
    const docRef = doc(db, 'users', user.uid, 'transactions', transactionId);
    deleteDocumentNonBlocking(docRef);
  };

  const getCategoryColor = (category: string) => {
    const cat = (category || 'Misc').toLowerCase();
    if (cat.includes('grocer')) return 'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-900/30 dark:text-emerald-400';
    if (cat.includes('din') || cat.includes('food')) return 'bg-orange-100 text-orange-800 border-orange-200 dark:bg-orange-900/30 dark:text-orange-400';
    if (cat.includes('util')) return 'bg-blue-100 text-blue-800 border-blue-200 dark:bg-blue-900/30 dark:text-blue-400';
    if (cat.includes('rent') || cat.includes('mort')) return 'bg-indigo-100 text-indigo-800 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-400';
    if (cat.includes('transp')) return 'bg-slate-100 text-slate-800 border-slate-200 dark:bg-slate-800 dark:text-slate-300';
    if (cat.includes('shop')) return 'bg-pink-100 text-pink-800 border-pink-200 dark:bg-pink-900/30 dark:text-pink-400';
    if (cat.includes('entert')) return 'bg-purple-100 text-purple-800 border-purple-200 dark:bg-purple-900/30 dark:text-purple-400';
    if (cat.includes('health')) return 'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-900/30 dark:text-rose-400';
    if (cat.includes('trav')) return 'bg-teal-100 text-teal-800 border-teal-200 dark:bg-teal-900/30 dark:text-teal-400';
    if (cat.includes('salary') || cat.includes('income')) return 'bg-lime-100 text-lime-800 border-lime-200 dark:bg-lime-900/30 dark:text-lime-400';
    return 'bg-muted text-muted-foreground border-border dark:bg-muted/30 dark:text-muted-foreground';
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
              <h1 className="text-2xl sm:text-3xl font-bold font-headline tracking-tight text-foreground">Transaction History</h1>
              <p className="text-sm text-muted-foreground">Review and manage your financial records across all categories.</p>
            </div>
          </div>
          <AddTransactionDialog triggerClassName="soft-shadow" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <Card className="border-none bg-primary text-primary-foreground overflow-hidden">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-[10px] font-bold uppercase tracking-widest opacity-80">Monthly Spending</CardTitle>
                <ArrowDownRight className="h-4 w-4 opacity-70" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl sm:text-3xl font-black">
                ₹<CountUp end={stats.monthlySpent} decimals={2} duration={800} />
              </div>
            </CardContent>
          </Card>

          <Card className="border-none bg-card overflow-hidden">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Remaining Budget</CardTitle>
                <Target className="h-4 w-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className={cn(
                "text-2xl sm:text-3xl font-black",
                stats.remainingBalance < 0 ? "text-destructive" : "text-green-600"
              )}>
                ₹<CountUp end={stats.remainingBalance} decimals={2} duration={800} />
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="overflow-hidden border-none bg-card">
          <CardHeader className="border-b py-4">
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
              <div className="relative w-full sm:max-w-[300px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search transactions..." 
                  className="pl-9 bg-muted/30 border-none h-10 text-sm"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button variant="outline" size="sm" className="w-full sm:w-auto gap-2 h-10 border-muted">
                <Filter className="h-4 w-4" /> Filter Results
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0 overflow-x-auto">
            <div className="min-w-[600px] sm:min-w-full">
              <Table>
                <TableHeader className="bg-muted/10">
                  <TableRow>
                    <TableHead className="w-[120px] text-[10px] font-bold uppercase tracking-wider">Date</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider">Description</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider">Category</TableHead>
                    <TableHead className="text-right text-[10px] font-bold uppercase tracking-wider">Amount</TableHead>
                    <TableHead className="text-center text-[10px] font-bold uppercase tracking-wider">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={5} className="h-48 text-center">
                        <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary/30" />
                      </TableCell>
                    </TableRow>
                  ) : filteredTransactions.map((tx) => (
                    <TableRow key={tx.id} className="group hover:bg-muted/20 transition-colors border-border/50">
                      <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                        {mounted ? new Date(tx.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : ''}
                      </TableCell>
                      <TableCell className="font-semibold text-sm max-w-[150px] sm:max-w-[250px] truncate">{tx.description}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn("font-bold text-[9px] uppercase tracking-wide border-none", getCategoryColor(tx.category))}>
                          {tx.category}
                        </Badge>
                      </TableCell>
                      <TableCell className={cn(
                        "text-right font-black tabular-nums text-sm whitespace-nowrap",
                        tx.amount < 0 ? "text-destructive" : "text-green-600"
                      )}>
                        {tx.amount < 0 ? '-' : '+'}₹{Math.abs(tx.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-center">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 text-destructive hover:bg-destructive/10"
                          onClick={() => handleDelete(tx.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!isLoading && filteredTransactions.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={5} className="h-64 text-center">
                        <div className="flex flex-col items-center justify-center gap-4 text-muted-foreground">
                          <p className="font-bold text-sm uppercase tracking-widest text-foreground">No matching records found</p>
                        </div>
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </div>
          </CardContent>
        </Card>
      </main>
    </div>
  );
}