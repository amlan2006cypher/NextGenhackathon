
"use client";

import { useState, useEffect } from 'react';
import { TopNav } from '@/components/nav/top-nav';
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { useUser, useFirestore, useDoc, useMemoFirebase, setDocumentNonBlocking } from '@/firebase';
import { doc } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { useToast } from '@/hooks/use-toast';
import { User, Edit2, Save, X, Lock, Loader2, ShieldCheck, Mail } from 'lucide-react';
import { cn } from '@/lib/utils';

export default function ProfilePage() {
  const { user, isUserLoading: isAuthLoading } = useUser();
  const db = useFirestore();
  const { toast } = useToast();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Firestore reference for the user profile
  const userProfileRef = useMemoFirebase(() => {
    if (!db || !user) return null;
    return doc(db, 'users', user.uid);
  }, [db, user]);

  const { data: profileData, isLoading: isProfileLoading } = useDoc(userProfileRef);

  // Local state for the form
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: ''
  });

  // Sync local state with profile data or auth user
  useEffect(() => {
    if (profileData) {
      setFormData({
        firstName: profileData.firstName || '',
        lastName: profileData.lastName || '',
        email: profileData.email || user?.email || ''
      });
    } else if (user) {
      const names = user.displayName?.split(' ') || [];
      setFormData({
        firstName: names[0] || '',
        lastName: names.slice(1).join(' ') || '',
        email: user.email || ''
      });
    }
  }, [profileData, user]);

  const handleSave = async () => {
    if (!user || !userProfileRef) return;

    setIsSaving(true);
    const fullName = `${formData.firstName} ${formData.lastName}`.trim();

    try {
      // 1. Update Firebase Auth Display Name
      await updateProfile(user, {
        displayName: fullName
      });

      // 2. Update Firestore UserProfile Document
      const now = new Date().toISOString();
      const updatedProfile = {
        id: user.uid,
        email: formData.email,
        firstName: formData.firstName,
        lastName: formData.lastName,
        updatedAt: now,
        createdAt: profileData?.createdAt || now
      };

      setDocumentNonBlocking(userProfileRef, updatedProfile, { merge: true });

      toast({
        title: "Profile Updated",
        description: "Your changes have been saved successfully."
      });
      setIsEditing(false);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "Update Failed",
        description: error.message || "An error occurred while saving."
      });
    } finally {
      setIsSaving(false);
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
    <div className="min-h-screen bg-background pb-12 subtle-gradient">
      <TopNav />
      <main className="container mx-auto px-4 py-12 flex justify-center animate-in fade-in slide-in-from-bottom-4 duration-700">
        <Card className="w-full max-w-2xl soft-shadow border-none bg-card rounded-[2rem] overflow-hidden">
          <div className="h-32 bg-gradient-to-r from-primary via-indigo-600 to-accent relative">
            <div className="absolute -bottom-16 left-1/2 -translate-x-1/2">
              <Avatar className="h-32 w-32 border-4 border-background soft-shadow">
                <AvatarImage src={`https://picsum.photos/seed/${user?.uid}/200/200`} />
                <AvatarFallback className="bg-muted">
                  <User className="h-12 w-12 text-muted-foreground" />
                </AvatarFallback>
              </Avatar>
            </div>
          </div>

          <CardHeader className="pt-20 pb-6 text-center">
            <CardTitle className="text-2xl font-black tracking-tight">
              {formData.firstName} {formData.lastName}
            </CardTitle>
            <CardDescription className="flex items-center justify-center gap-1.5 font-bold uppercase tracking-widest text-[10px]">
              <ShieldCheck className="h-3 w-3 text-emerald-500" />
              Verified Financial Profile
            </CardDescription>
          </CardHeader>

          <CardContent className="px-8 py-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="firstName" className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">First Name</Label>
                <Input
                  id="firstName"
                  value={formData.firstName}
                  onChange={(e) => setFormData(prev => ({ ...prev, firstName: e.target.value }))}
                  disabled={!isEditing}
                  placeholder="Enter first name"
                  className={cn(
                    "bg-muted/30 border-none h-11 rounded-xl transition-all",
                    isEditing && "bg-background border-primary/20 shadow-sm"
                  )}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName" className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Last Name</Label>
                <Input
                  id="lastName"
                  value={formData.lastName}
                  onChange={(e) => setFormData(prev => ({ ...prev, lastName: e.target.value }))}
                  disabled={!isEditing}
                  placeholder="Enter last name"
                  className={cn(
                    "bg-muted/30 border-none h-11 rounded-xl transition-all",
                    isEditing && "bg-background border-primary/20 shadow-sm"
                  )}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="email" className="text-xs font-bold uppercase tracking-wider text-muted-foreground ml-1">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="email"
                  value={formData.email}
                  disabled={true} // Email typically needs special re-auth to change
                  className="bg-muted/30 border-none h-11 rounded-xl pl-10 cursor-not-allowed opacity-70"
                />
              </div>
              <p className="text-[10px] text-muted-foreground mt-1 ml-1 font-medium">Primary contact email linked to your account.</p>
            </div>
          </CardContent>

          <CardFooter className="px-8 py-8 bg-muted/20 border-t flex flex-wrap gap-4 justify-between">
            <div className="flex gap-2 w-full sm:w-auto">
              {!isEditing ? (
                <Button 
                  onClick={() => setIsEditing(true)} 
                  className="gap-2 font-bold px-6 h-11 rounded-xl flex-1 sm:flex-none shadow-lg shadow-primary/20"
                >
                  <Edit2 className="h-4 w-4" /> Edit Profile
                </Button>
              ) : (
                <>
                  <Button 
                    onClick={handleSave} 
                    disabled={isSaving}
                    className="gap-2 font-bold px-6 h-11 rounded-xl flex-1 sm:flex-none shadow-lg shadow-primary/20"
                  >
                    {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
                    Save Changes
                  </Button>
                  <Button 
                    variant="outline" 
                    onClick={() => setIsEditing(false)} 
                    disabled={isSaving}
                    className="gap-2 font-bold px-6 h-11 rounded-xl border-border bg-background flex-1 sm:flex-none"
                  >
                    <X className="h-4 w-4" /> Cancel
                  </Button>
                </>
              )}
            </div>
            
            <Button 
              variant="ghost" 
              className="gap-2 font-bold text-xs uppercase tracking-widest text-muted-foreground hover:text-primary hover:bg-primary/5 h-11 px-6 rounded-xl flex-1 sm:flex-none"
            >
              <Lock className="h-4 w-4" /> Change Password
            </Button>
          </CardFooter>
        </Card>
      </main>
    </div>
  );
}
