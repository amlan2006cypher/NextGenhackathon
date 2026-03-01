
"use client";

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { TopNav } from '@/components/nav/top-nav';
import { Card, CardContent, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { 
  AlertDialog, 
  AlertDialogAction, 
  AlertDialogCancel, 
  AlertDialogContent, 
  AlertDialogDescription, 
  AlertDialogFooter, 
  AlertDialogHeader, 
  AlertDialogTitle, 
  AlertDialogTrigger 
} from '@/components/ui/alert-dialog';
import { useUser, useFirestore, useDoc, useMemoFirebase, setDocumentNonBlocking } from '@/firebase';
import { doc, deleteDoc } from 'firebase/firestore';
import { updateProfile, deleteUser } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { User, Edit2, Save, X, Loader2, ShieldCheck, Mail, Phone, Calendar, History, Trash2, Camera, CheckCircle2, AlertCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';

export default function ProfilePage() {
  const router = useRouter();
  const { user, isUserLoading: isAuthLoading } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [joinDate, setJoinDate] = useState<string>('');
  const [lastLogin, setLastLogin] = useState<string>('');

  const userProfileRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);

  const { data: profileData } = useDoc(userProfileRef);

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

    // Safely format dates after mount to avoid hydration mismatch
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

  const handleSave = async () => {
    if (!user || !userProfileRef) return;

    setIsSaving(true);
    try {
      await updateProfile(user, { displayName: formData.fullName });

      const nameParts = formData.fullName.split(' ');
      const firstName = nameParts[0] || '';
      const lastName = nameParts.slice(1).join(' ') || '';

      const now = new Date().toISOString();
      const updatedProfile = {
        id: user.uid,
        email: user.email,
        fullName: formData.fullName,
        firstName,
        lastName,
        phoneNumber: formData.phoneNumber,
        updatedAt: now,
        createdAt: profileData?.createdAt || now
      };

      setDocumentNonBlocking(userProfileRef, updatedProfile, { merge: true });

      toast({
        title: "Profile Updated",
        description: "Your details have been synchronized."
      });
      setIsEditing(false);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Update Failed",
        description: error.message || "An error occurred."
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user || !userProfileRef || !db) return;

    try {
      await deleteDoc(userProfileRef);
      await deleteUser(user);
      
      toast({ title: "Account Purged", description: "Your profile has been permanently erased." });
      router.push('/');
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Security Violation",
        description: "Fresh login required for this sensitive operation. Please sign out and sign back in."
      });
    }
  };

  const handleAvatarClick = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      toast({ title: "Upload Started", description: "Preparing profile image..." });
      setTimeout(() => {
        toast({ title: "Success", description: "Profile image updated successfully (simulation)." });
      }, 1000);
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
    <div className="min-h-screen bg-background pb-20 subtle-gradient">
      <TopNav />
      <main className="container mx-auto px-4 py-12 flex justify-center animate-in fade-in slide-in-from-bottom-6 duration-700">
        <Card className="w-full max-w-3xl soft-shadow border-none bg-card rounded-[2.5rem] overflow-hidden">
          <div className="h-40 bg-gradient-to-r from-primary via-indigo-600 to-accent relative">
            <div className="absolute -bottom-20 left-1/2 -translate-x-1/2">
              <div className="relative group">
                <Avatar className="h-40 w-40 border-8 border-background soft-shadow bg-background cursor-pointer hover:opacity-95 transition-opacity" onClick={handleAvatarClick}>
                  <AvatarImage src={`https://picsum.photos/seed/${user?.uid}/400/400`} />
                  <AvatarFallback className="bg-muted text-muted-foreground font-bold">BK</AvatarFallback>
                </Avatar>
                <input type="file" ref={fileInputRef} className="hidden" accept="image/*" onChange={handleFileChange} />
                <button onClick={handleAvatarClick} className="absolute bottom-2 right-2 p-2.5 bg-primary text-primary-foreground rounded-full shadow-xl hover:scale-110 transition-transform border-2 border-background">
                  <Camera className="h-5 w-5" />
                </button>
              </div>
            </div>
          </div>

          <CardHeader className="pt-24 pb-8 text-center">
            <CardTitle className="text-3xl font-black tracking-tight">Account Section</CardTitle>
            <div className="flex items-center justify-center gap-2 mt-2">
              <Badge variant="secondary" className="text-[10px] font-bold uppercase tracking-widest px-2 py-0.5">
                UID: {user?.uid.substring(0, 8)}...
              </Badge>
              {user?.emailVerified ? (
                <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-[10px] font-bold px-2 py-0.5">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Verified
                </Badge>
              ) : (
                <Badge variant="destructive" className="bg-rose-500/10 text-rose-600 border-rose-500/20 text-[10px] font-bold px-2 py-0.5">
                  <AlertCircle className="h-3 w-3 mr-1" /> Unverified
                </Badge>
              )}
            </div>
          </CardHeader>

          <CardContent className="px-8 md:px-12 space-y-10">
            <div className="space-y-6">
              <div className="flex items-center gap-2 pb-2 border-b">
                <ShieldCheck className="h-5 w-5 text-primary" />
                <h3 className="text-sm font-black uppercase tracking-widest">Identity Settings</h3>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                <div className="space-y-2 md:col-span-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Full Name</Label>
                  <Input
                    value={formData.fullName}
                    onChange={(e) => setFormData(p => ({ ...p, fullName: e.target.value }))}
                    disabled={!isEditing}
                    placeholder="Enter full name"
                    className={cn("bg-muted/30 border-none h-12 rounded-2xl transition-all", isEditing && "bg-background ring-2 ring-primary/20")}
                  />
                </div>
                <div className="space-y-2">
                  <Label className="text-[10px] font-black uppercase tracking-widest text-muted-foreground ml-1">Email (Read Only)</Label>
                  <div className="relative">
                    <Mail className="absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                    <Input value={user?.email || ''} disabled className="bg-muted/20 border-none h-12 rounded-2xl pl-11 opacity-60" />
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
                      className={cn("bg-muted/30 border-none h-12 rounded-2xl pl-11 transition-all", isEditing && "bg-background ring-2 ring-primary/20")}
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="space-y-6">
              <div className="flex items-center gap-2 pb-2 border-b">
                <History className="h-5 w-5 text-primary" />
                <h3 className="text-sm font-black uppercase tracking-widest">System Audit</h3>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-muted/10 rounded-2xl border flex items-center gap-4">
                  <Calendar className="h-5 w-5 text-primary/60" />
                  <div>
                    <p className="text-[9px] font-bold uppercase text-muted-foreground tracking-widest">Date Joined</p>
                    <p className="text-sm font-bold text-foreground">{joinDate || '...'}</p>
                  </div>
                </div>
                <div className="p-4 bg-muted/10 rounded-2xl border flex items-center gap-4">
                  <History className="h-5 w-5 text-primary/60" />
                  <div>
                    <p className="text-[9px] font-bold uppercase text-muted-foreground tracking-widest">Last Activity</p>
                    <p className="text-sm font-bold text-foreground">{lastLogin || '...'}</p>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>

          <CardFooter className="px-8 md:px-12 py-10 bg-muted/5 border-t flex flex-col sm:flex-row gap-4 items-center justify-between">
            <div className="flex gap-3 w-full sm:w-auto">
              {!isEditing ? (
                <Button onClick={() => setIsEditing(true)} className="gap-2 font-bold px-8 h-12 rounded-2xl soft-shadow">
                  <Edit2 className="h-4 w-4" /> Edit Profile
                </Button>
              ) : (
                <>
                  <Button onClick={handleSave} disabled={isSaving} className="gap-2 font-bold px-8 h-12 rounded-2xl soft-shadow">
                    {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    Save Changes
                  </Button>
                  <Button variant="outline" onClick={() => setIsEditing(false)} className="gap-2 font-bold px-8 h-12 rounded-2xl">
                    <X className="h-4 w-4" /> Discard
                  </Button>
                </>
              )}
            </div>
            
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="ghost" className="gap-2 font-bold text-[10px] uppercase text-rose-500 hover:bg-rose-500/5 h-12 px-6 rounded-2xl transition-colors">
                  <Trash2 className="h-4 w-4" /> Delete Profile
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="rounded-[2rem] p-8 soft-shadow border-none">
                <AlertDialogHeader>
                  <AlertDialogTitle className="text-2xl font-black">Are you sure?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This will permanently delete your financial profile, custom categories, and all transaction history.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="mt-8 gap-3">
                  <AlertDialogCancel className="rounded-xl font-bold h-11">Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={handleDeleteAccount} className="rounded-xl font-bold bg-rose-600 hover:bg-rose-700 h-11">
                    Purge All Data
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}
