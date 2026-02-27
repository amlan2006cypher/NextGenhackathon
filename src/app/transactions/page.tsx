"use client";

import { useState, useEffect, useMemo } from 'react';
import { TopNav } from '@/components/nav/top-nav';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Search, Trash2, Filter, ReceiptText, Loader2, Wallet, ArrowDownRight, Target } from 'lucide-react';
import { AddTransactionDialog } from '@/components/transactions/add-transaction-dialog';
import { Badge } from '@/components/ui/badge';
import { useUser, useFirestore, useCollection, useMemoFirebase, deleteDocumentNonBlocking } from '@/firebase';
import { collection, query, orderBy, doc } from 'firebase/firestore';
import { BUDGET_LIMITS } from '@/lib/mock-data';
import { cn } from '@/lib/utils';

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

  // Calculate Monthly Stats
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

    const totalBudget = Object.values(BUDGET_LIMITS).reduce((sum, limit) => sum + limit, 0);
    const remainingBalance = totalBudget - monthlySpent;

    return { monthlySpent, remainingBalance, totalBudget };
  }, [transactions]);

  const filteredTransactions = (transactions || []).filter(tx => 
    tx.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tx.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    tx.merchant?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleDelete = (transactionId: string) => {
    if (!db || !user) return;
    const docRef = doc(db, 'users', user.uid, 'transactions', transactionId);
    deleteDocumentNonBlocking(docRef);
  };

  return (
    <div className="min-h-screen bg-background">
      <TopNav />
      <main className="container mx-auto px-4 py-8 space-y-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-primary/10 rounded-lg text-primary">
              <ReceiptText className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-3xl font-bold font-headline tracking-tight">Transactions</h1>
              <p className="text-sm text-muted-foreground">Manage and track your financial logs.</p>
            </div>
          </div>
          <AddTransactionDialog />
        </div>

        {/* Financial Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Card className="border-none shadow-sm bg-primary text-primary-foreground overflow-hidden">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs font-bold uppercase tracking-widest opacity-80">Monthly Spending</CardTitle>
                <ArrowDownRight className="h-4 w-4 opacity-70" />
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black">₹{stats.monthlySpent.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</div>
              <p className="text-[10px] mt-2 font-medium opacity-80 italic">
                Scanning current month cycle...
              </p>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm bg-card overflow-hidden">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Remaining Balance</CardTitle>
                <Target className="h-4 w-4 text-primary" />
              </div>
            </CardHeader>
            <CardContent>
              <div className={cn(
                "text-3xl font-black",
                stats.remainingBalance < 0 ? "text-destructive" : "text-green-600"
              )}>
                ₹{stats.remainingBalance.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
              </div>
              <p className="text-[10px] mt-2 font-medium text-muted-foreground italic">
                {stats.remainingBalance < 0 ? "You've exceeded your monthly goal!" : "You are currently within your target range."}
              </p>
            </CardContent>
          </Card>
        </div>

        <Card className="shadow-sm overflow-hidden border-none bg-card">
          <CardHeader className="border-b py-4">
            <div className="flex flex-col sm:flex-row gap-4 items-center justify-between">
              <div className="relative w-full sm:max-w-xs">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input 
                  placeholder="Search logs..." 
                  className="pl-9 bg-muted/30 border-none h-10 text-sm focus-visible:ring-1 focus-visible:ring-primary/20"
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
              </div>
              <Button variant="outline" size="sm" className="gap-2 h-10 border-muted hover:bg-muted/50">
                <Filter className="h-4 w-4" /> Filter
              </Button>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <div className="relative overflow-x-auto">
              <Table>
                <TableHeader className="bg-muted/10">
                  <TableRow>
                    <TableHead className="w-[120px] text-[10px] font-bold uppercase tracking-wider">Date</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider">Description</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider">Category</TableHead>
                    <TableHead className="text-[10px] font-bold uppercase tracking-wider">Merchant</TableHead>
                    <TableHead className="text-right text-[10px] font-bold uppercase tracking-wider">Amount</TableHead>
                    <TableHead className="text-center text-[10px] font-bold uppercase tracking-wider">Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow>
                      <TableCell colSpan={6} className="h-48 text-center">
                        <Loader2 className="h-8 w-8 animate-spin mx-auto text-primary/30" />
                        <p className="text-[10px] font-bold text-muted-foreground mt-4 uppercase tracking-widest">Scanning Logs...</p>
                      </TableCell>
                    </TableRow>
                  ) : filteredTransactions.map((tx) => (
                    <TableRow key={tx.id} className="group hover:bg-muted/20 transition-colors border-border/50">
                      <TableCell className="text-xs text-muted-foreground">
                        {mounted ? new Date(tx.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : ''}
                      </TableCell>
                      <TableCell className="font-semibold text-sm max-w-[200px] truncate">{tx.description}</TableCell>
                      <TableCell>
                        <Badge variant="secondary" className="font-bold text-[9px] uppercase tracking-wide px-2 py-0 bg-accent/10 text-accent-foreground border-none">
                          {tx.category}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground truncate max-w-[150px]">{tx.merchant || '-'}</TableCell>
                      <TableCell className={cn(
                        "text-right font-black tabular-nums text-sm",
                        tx.amount < 0 ? "text-destructive" : "text-green-600"
                      )}>
                        {tx.amount < 0 ? '-' : '+'}₹{Math.abs(tx.amount || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </TableCell>
                      <TableCell className="text-center">
                        <Button 
                          variant="ghost" 
                          size="icon" 
                          className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity text-destructive hover:text-destructive hover:bg-destructive/10"
                          onClick={() => handleDelete(tx.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!isLoading && filteredTransactions.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={6} className="h-64 text-center">
                        <div className="flex flex-col items-center justify-center gap-4 text-muted-foreground">
                          <div className="p-4 bg-muted/20 rounded-full">
                            <Wallet className="h-8 w-8 opacity-20" />
                          </div>
                          <div className="space-y-1">
                            <p className="font-black text-sm text-foreground uppercase tracking-widest">No Logs Detected</p>
                            <p className="text-[10px] max-w-[220px] mx-auto opacity-70">
                              {searchTerm ? "No results matching your query." : "Your financial activity log is currently empty. Add your first transaction to begin tracking."}
                            </p>
                          </div>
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
