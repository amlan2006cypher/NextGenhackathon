"use client";

import { useState, useEffect, useRef, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { TopNav } from '@/components/nav/top-nav';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogFooter, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger 
} from '@/components/ui/dialog';
import { useUser, useFirestore, useDoc, useCollection, useMemoFirebase, setDocumentNonBlocking } from '@/firebase';
import { doc, deleteDoc, collection, query, orderBy } from 'firebase/firestore';
import { updateProfile, deleteUser, EmailAuthProvider, reauthenticateWithCredential } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { 
  User, Edit2, Save, X, Loader2, ShieldCheck, Mail, Phone, 
  Calendar, History, Trash2, Camera, CheckCircle2, AlertCircle,
  Wallet, Target, TrendingUp, ArrowUpRight, Activity, AlertTriangle, Key
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { format, parseISO } from 'date-fns';
import { CountUp } from '@/components/ui/count-up';

export default function ProfilePage() {
  const router = useRouter();
  const { user, isUserLoading: isAuthLoading } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deletePassword, setDeletePassword] = useState('');
  const [showDeleteDialog, setShowDeleteDialog] = useState(false);
  const [joinDate, setJoinDate] = useState<string>('');
  const [lastLogin, setLastLogin] = useState<string>('');

  const userProfileRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);

  const { data: profileData } = useDoc(userProfileRef);

  const overviewRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid, 'financialOverview', 'main');
  }, [db, user]);

  const { data: overview } = useDoc(overviewRef);

  const transactionsQuery = useMemoFirebase(() => {
    if (!db || !user) return null;
    return query(
      collection(db, 'users', user.uid, 'transactions'),
      orderBy('date', 'desc')
    );
  }, [db, user]);

  const { data: transactions } = useCollection(transactionsQuery);

  const [formData, setFormData] = useState({
    fullName: '',
    phoneNumber: '',
  });

  useEffect(() => {
    if (profileData) {
      setFormData({
        fullName: profileData.fullName || `${profileData.firstName || ''} ${profileData.lastName || ''}`.trim(),
        phoneNumber: profileData.phoneNumber || '',
      });
    } else if (user) {
      setFormData({
        fullName: user.displayName || '',
        phoneNumber: user.phoneNumber || '',
      });
    }

    if (user?.metadata.creationTime) {
      try {
        setJoinDate(format(new Date(user.metadata.creationTime), 'PPP'));
      } catch (e) {
        setJoinDate('Unavailable');
      }
    }
    if (user?.metadata.lastSignInTime) {
      try {
        setLastLogin(format(new Date(user.metadata.lastSignInTime), 'PPP p'));
      } catch (e) {
        setLastLogin('Unavailable');
      }
    }
  }, [profileData, user]);

  const stats = useMemo(() => {
    if (!transactions) return { totalSaved: 0, highestSavingsMonth: '---', avgMonthlyExpense: 0 };

    const monthlyData: Record<string, { income: number; expense: number }> = {};
    let netBalance = 0;

    transactions.forEach(t => {
      netBalance += t.amount;
      try {
        const d = typeof t.date === 'string' ? parseISO(t.date) : t.date;
        const monthKey = format(d, 'yyyy-MM');
        
        if (!monthlyData[monthKey]) monthlyData[monthKey] = { income: 0, expense: 0 };
        if (t.amount > 0) monthlyData[monthKey].income += t.amount;
        else monthlyData[monthKey].expense += Math.abs(t.amount);
      } catch (e) {
        // Skip invalid dates
      }
    });

    const savingsByMonth = Object.entries(monthlyData).map(([month, data]) => ({
      month: format(parseISO(`${month}-01`), 'MMMM yyyy'),
      savings: data.income - data.expense,
      expense: data.expense
    }));

    const highestMonth = savingsByMonth.length > 0 
      ? savingsByMonth.reduce((a, b) => a.savings > b.savings ? a : b).month 
      : '---';

    const avgExpense = savingsByMonth.length > 0
      ? savingsByMonth.reduce((sum, m) => sum + m.expense, 0) / savingsByMonth.length
      : 0;

    return { 
      totalSaved: Math.max(0, netBalance), 
      highestSavingsMonth: highestMonth, 
      avgMonthlyExpense: avgExpense 
    };
  }, [transactions]);

  const handleSave = async () => {
    if (!user || !userProfileRef) return;
    setIsSaving(true);
    try {
      await updateProfile(user, { displayName: formData.fullName });
      const nameParts = formData.fullName.split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';
      const now = new Date().toISOString();
      
      setDocumentNonBlocking(userProfileRef, {
        id: user.uid,
        email: user.email,
        fullName: formData.fullName,
        firstName,
        lastName,
        phoneNumber: formData.phoneNumber,
        updatedAt: now,
        createdAt: profileData?.createdAt || now
      }, { merge: true });

      toast({ title: "Profile Updated", description: "Changes synced successfully." });
      setIsEditing(false);
    } catch (error: any) {
      toast({ variant: "destructive", title: "Update Failed", description: error.message });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user || !userProfileRef) return;
    
    setIsDeleting(true);
    try {
      // Re-authenticate if not anonymous
      if (!user.isAnonymous && user.email) {
        if (!deletePassword) {
          throw new Error("Password is required to delete account.");
        }
        const credential = EmailAuthProvider.credential(user.email, deletePassword);
        await reauthenticateWithCredential(user, credential);
      }

      // 1. Delete Firestore Data
      await deleteDoc(userProfileRef);
      // 2. Delete Auth User
      await deleteUser(user);

      toast({ title: "Account Deleted", description: "All your data has been permanently removed." });
      router.push('/');
    } catch (error: any) {
      console.error(error);
      toast({ 
        variant: "destructive", 
        title: "Deletion Failed", 
        description: error.message || "Could not delete account. Check your password." 
      });
    } finally {
      setIsDeleting(false);
      setDeletePassword('');
      setShowDeleteDialog(false);
    }
  };

  if (isAuthLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background pb-20">
      <TopNav />
      <main className="container mx-auto px-4 py-8 animate-in fade-in slide-in-from-bottom-6 duration-700">
        
        <div className="relative mb-8 rounded-[2rem] overflow-hidden soft-shadow bg-gradient-to-r from-blue-700 via-indigo-700 to-teal-500 h-48 sm:h-64 flex items-center px-8 sm:px-12">
          <div className="absolute top-0 right-0 w-64 h-64 bg-white/10 rounded-full -mr-32 -mt-32 blur-3xl pointer-events-none" />
          <div className="flex flex-col sm:flex-row items-center gap-6 relative z-10">
            <div className="relative group">
              <Avatar className="h-24 w-24 sm:h-32 sm:w-32 border-4 border-white/20 soft-shadow bg-background cursor-pointer hover:scale-105 transition-transform" onClick={() => fileInputRef.current?.click()}>
                <AvatarImage src={user?.uid ? `https://picsum.photos/seed/${user.uid}/400/400` : undefined} />
                <AvatarFallback className="bg-muted text-muted-foreground font-bold text-2xl">
                  {formData.fullName.substring(0, 2).toUpperCase() || 'BK'}
                </AvatarFallback>
              </Avatar>
              <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={() => toast({ title: "Avatar update simulated" })} />
              <button className="absolute bottom-0 right-0 p-2 bg-primary text-white rounded-full shadow-lg border-2 border-background">
                <Camera className="h-4 w-4" />
              </button>
            </div>
            <div className="text-center sm:text-left text-white">
              <h1 className="text-3xl font-black tracking-tighter">{formData.fullName || 'User Profile'}</h1>
              <div className="flex flex-wrap justify-center sm:justify-start items-center gap-2 mt-2 opacity-80">
                <Badge className="bg-white/20 text-white border-none text-[10px] uppercase font-black tracking-widest px-3">
                  UID: {user?.uid.substring(0, 8)}
                </Badge>
                {user?.emailVerified && (
                  <Badge className="bg-emerald-400 text-emerald-950 border-none text-[10px] uppercase font-black tracking-widest px-3">
                    Verified
                  </Badge>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-8">
          
          <div className="lg:col-span-3 space-y-8">
            <Card className="soft-shadow border-none bg-card rounded-[1.5rem] overflow-hidden">
              <CardHeader className="p-8 border-b border-border/10">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-primary/10 rounded-xl">
                    <ShieldCheck className="h-5 w-5 text-primary" />
                  </div>
                  <CardTitle className="text-xl font-bold">Identity & Settings</CardTitle>
                </div>
              </CardHeader>
              <CardContent className="p-8 space-y-10">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                  <div className="space-y-2 md:col-span-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Full Name</Label>
                    <Input
                      value={formData.fullName}
                      onChange={(e) => setFormData(p => ({ ...p, fullName: e.target.value }))}
                      disabled={!isEditing}
                      placeholder="Enter full name"
                      className={cn("h-12 rounded-2xl bg-muted/30 border-none transition-all", isEditing && "bg-background ring-2 ring-primary/20")}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Email</Label>
                    <div className="relative">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input value={user?.email || ''} disabled className="h-12 rounded-2xl bg-muted/10 border-none pl-11 opacity-60" />
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Phone Number</Label>
                    <div className="relative">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                      <Input
                        value={formData.phoneNumber}
                        onChange={(e) => setFormData(p => ({ ...p, phoneNumber: e.target.value }))}
                        disabled={!isEditing}
                        placeholder="+91 XXXXX XXXXX"
                        className={cn("h-12 rounded-2xl bg-muted/30 border-none pl-11 transition-all", isEditing && "bg-background ring-2 ring-primary/20")}
                      />
                    </div>
                  </div>
                </div>

                <div className="pt-6 border-t border-border/10">
                  <h3 className="text-xs font-black uppercase tracking-widest text-muted-foreground mb-4">Account Metadata</h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="p-4 bg-muted/20 rounded-2xl border flex items-center gap-4">
                      <Calendar className="h-5 w-5 text-primary/60" />
                      <div>
                        <p className="text-[9px] font-bold uppercase text-muted-foreground tracking-widest">Date Joined</p>
                        <p className="text-sm font-bold">{joinDate || '...'}</p>
                      </div>
                    </div>
                    <div className="p-4 bg-muted/20 rounded-2xl border flex items-center gap-4">
                      <History className="h-5 w-5 text-primary/60" />
                      <div>
                        <p className="text-[9px] font-bold uppercase text-muted-foreground tracking-widest">Last Activity</p>
                        <p className="text-sm font-bold">{lastLogin || '...'}</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
              <CardFooter className="p-8 bg-muted/10 border-t flex flex-wrap gap-4 items-center justify-between">
                <div className="flex gap-3">
                  {!isEditing ? (
                    <Button onClick={() => setIsEditing(true)} className="gap-2 font-black px-8 h-12 rounded-2xl soft-shadow text-xs uppercase tracking-widest">
                      <Edit2 className="h-4 w-4" /> Edit Profile
                    </Button>
                  ) : (
                    <>
                      <Button onClick={handleSave} disabled={isSaving} className="gap-2 font-black px-8 h-12 rounded-2xl soft-shadow text-xs uppercase tracking-widest">
                        {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                        Save Changes
                      </Button>
                      <Button variant="ghost" onClick={() => setIsEditing(false)} className="gap-2 font-bold px-8 h-12 rounded-2xl text-xs uppercase tracking-widest">
                        Discard
                      </Button>
                    </>
                  )}
                </div>
              </CardFooter>
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-8">
            <h2 className="text-xs font-black uppercase tracking-[0.2em] text-muted-foreground px-1 flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-primary" /> Performance Data
            </h2>

            <Card className="soft-shadow border-none bg-primary text-primary-foreground rounded-[1.5rem] overflow-hidden">
              <CardHeader className="p-6 pb-2">
                <p className="text-[10px] font-black uppercase tracking-[0.2em] opacity-80 flex items-center gap-2">
                  <Wallet className="h-3 w-3" /> Monthly Inflow Setting
                </p>
              </CardHeader>
              <CardContent className="p-6 pt-0">
                <div className="text-3xl font-black">₹<CountUp end={overview?.monthlyInflow || 0} duration={800} /></div>
              </CardContent>
            </Card>

            <Card className="soft-shadow border-none bg-card rounded-[1.5rem] overflow-hidden">
              <CardContent className="p-6 space-y-6">
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Monthly Savings Goal</p>
                      <p className="text-xl font-black text-teal-500 mt-1">₹<CountUp end={overview?.targetSafetyMargin || 0} duration={800} /></p>
                    </div>
                    <div className="w-10 h-10 bg-teal-500/10 rounded-xl flex items-center justify-center">
                      <Target className="h-5 w-5 text-teal-600" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between pt-4 border-t border-border/10">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest text-muted-foreground">Total Saved (All-time)</p>
                      <p className="text-xl font-black text-primary mt-1">₹<CountUp end={stats.totalSaved} duration={800} /></p>
                    </div>
                    <div className="w-10 h-10 bg-primary/10 rounded-xl flex items-center justify-center">
                      <ArrowUpRight className="h-5 w-5 text-primary" />
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="soft-shadow border-none bg-card rounded-[1.5rem] overflow-hidden">
              <CardHeader className="p-6 border-b border-border/5">
                <CardTitle className="text-sm font-bold flex items-center gap-2 uppercase tracking-widest">
                  <Activity className="h-4 w-4 text-accent" /> Efficiency Index
                </CardTitle>
              </CardHeader>
              <CardContent className="p-6 space-y-4">
                <div className="space-y-1">
                  <p className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Highest Savings Month</p>
                  <p className="text-sm font-bold text-foreground">{stats.highestSavingsMonth}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[9px] font-black uppercase tracking-[0.2em] text-muted-foreground">Average Monthly Expense</p>
                  <p className="text-sm font-bold text-foreground">₹<CountUp end={stats.avgMonthlyExpense} duration={800} /></p>
                </div>
              </CardContent>
            </Card>

            <div className="bg-primary/5 rounded-[1.5rem] p-6 border border-primary/10">
              <p className="text-[10px] font-bold uppercase tracking-widest text-primary leading-relaxed">
                Tip: Record your income (salary, gifts, dividends) to see your actual savings grow. Current average monthly expense is ₹{Math.round(stats.avgMonthlyExpense).toLocaleString('en-IN')}.
              </p>
            </div>
          </div>
        </div>

        {/* Full-width Danger Zone at the bottom */}
        <div className="mt-12">
          <Card className="soft-shadow border-rose-500/20 bg-rose-500/5 rounded-[1.5rem] overflow-hidden">
            <CardHeader className="p-8">
              <div className="flex items-center gap-3">
                <div className="p-2 bg-rose-500/10 rounded-xl">
                  <AlertTriangle className="h-5 w-5 text-rose-500" />
                </div>
                <CardTitle className="text-xl font-bold text-rose-600">Danger Zone</CardTitle>
              </div>
            </CardHeader>
            <CardContent className="px-8 pb-8">
              <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                <p className="text-sm text-muted-foreground leading-relaxed max-w-2xl">
                  Permanently delete your account and all associated financial data. This action is irreversible and requires password verification for your security. Once deleted, your records cannot be recovered.
                </p>
                
                <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
                  <DialogTrigger asChild>
                    <Button variant="destructive" className="w-full md:w-auto h-12 px-10 rounded-2xl font-black text-xs uppercase tracking-widest soft-shadow">
                      <Trash2 className="h-4 w-4 mr-2" /> Delete My Account
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="rounded-[2rem] p-8 soft-shadow border-none sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle className="text-2xl font-black text-rose-600">Confirm Deletion</DialogTitle>
                      <DialogDescription className="pt-2">
                        To protect your account, please verify your password before we permanently remove your data.
                      </DialogDescription>
                    </DialogHeader>
                    
                    {!user?.isAnonymous && (
                      <div className="py-6 space-y-4">
                        <div className="space-y-2">
                          <Label htmlFor="confirm-password" className="text-[10px] font-black uppercase tracking-widest">Your Password</Label>
                          <div className="relative">
                            <Key className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <Input
                              id="confirm-password"
                              type="password"
                              value={deletePassword}
                              onChange={(e) => setDeletePassword(e.target.value)}
                              placeholder="••••••••"
                              className="h-12 pl-11 rounded-xl bg-muted/50 border-none"
                            />
                          </div>
                        </div>
                      </div>
                    )}

                    <DialogFooter className="gap-3">
                      <Button variant="ghost" onClick={() => setShowDeleteDialog(false)} className="rounded-xl font-bold h-12 px-6">
                        Cancel
                      </Button>
                      <Button 
                        variant="destructive" 
                        onClick={handleDeleteAccount} 
                        disabled={isDeleting || (!user?.isAnonymous && !deletePassword)}
                        className="rounded-xl font-black h-12 px-8 uppercase text-xs tracking-widest shadow-lg"
                      >
                        {isDeleting ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : <Trash2 className="h-4 w-4 mr-2" />}
                        Confirm Purge
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
