
"use client";

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, ReceiptText, PieChart, LogOut, User, Menu, HelpCircle } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { BKLogo } from '@/components/brand/bk-logo';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { useState, useMemo } from 'react';
import { ThemeToggle } from '@/components/theme-toggle';
import { signOut } from 'firebase/auth';
import { useAuth, useUser } from '@/firebase';

const NAV_ITEMS = [
  { label: 'Overview', href: '/dashboard', icon: LayoutDashboard },
  { label: 'Transactions', href: '/transactions', icon: ReceiptText },
  { label: 'Budget Planner', href: '/budget', icon: PieChart },
];

export function TopNav() {
  const pathname = usePathname();
  const router = useRouter();
  const auth = useAuth();
  const { user } = useUser();
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push('/');
    } catch (error) {
      console.error('Logout failed:', error);
    }
  };

  const displayName = useMemo(() => {
    const rawName = user?.displayName || user?.email?.split('@')[0] || 'User';
    const firstName = rawName.split(' ')[0];
    return firstName.charAt(0).toUpperCase() + firstName.slice(1).toLowerCase();
  }, [user]);

  return (
    <div className="w-full px-4 pt-4">
      <header className="container mx-auto h-16 bg-card/80 backdrop-blur-md border border-border/40 rounded-2xl shadow-xl flex items-center justify-between px-6 transition-all duration-500">
        {/* Left: Logo */}
        <div className="flex items-center gap-8 min-w-[150px]">
          <Link href="/dashboard" className="flex items-center gap-2 group">
            <div className="w-9 h-9 bg-card rounded-lg flex items-center justify-center soft-shadow group-hover:scale-110 transition-transform duration-500 border border-border/20">
              <BKLogo className="h-7 w-7" />
            </div>
            <span className="text-xl font-bold tracking-tight hidden md:inline-block">
              <span className="text-primary">Be</span>
              <span className="text-accent">Kanjoos</span>
            </span>
          </Link>

          {/* Mobile Menu */}
          <Sheet open={isOpen} onOpenChange={setIsOpen}>
            <SheetTrigger asChild>
              <Button variant="ghost" size="icon" className="md:hidden">
                <Menu className="h-5 w-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="left" className="bg-card/95 backdrop-blur-lg">
              <SheetHeader className="text-left mb-8">
                <SheetTitle className="flex items-center gap-2">
                   <BKLogo className="h-6 w-6" />
                   <span className="text-primary">Be</span>
                   <span className="text-accent">Kanjoos</span>
                </SheetTitle>
              </SheetHeader>
              <nav className="flex flex-col gap-4">
                {NAV_ITEMS.map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setIsOpen(false)}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-bold uppercase tracking-widest transition-all",
                      pathname === item.href ? "bg-primary/10 text-primary" : "text-muted-foreground hover:bg-muted"
                    )}
                  >
                    <item.icon className="h-4 w-4" />
                    {item.label}
                  </Link>
                ))}
              </nav>
            </SheetContent>
          </Sheet>
        </div>

        {/* Center: Navigation Tabs */}
        <nav className="hidden md:flex items-center gap-1">
          {NAV_ITEMS.map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "relative group flex items-center gap-2 px-4 py-2 text-xs font-bold uppercase tracking-widest transition-all duration-500",
                  isActive ? "text-primary" : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span className="relative z-10 flex items-center gap-2">
                  <item.icon className="h-3.5 w-3.5" />
                  {item.label}
                </span>
                
                {/* Expanding Underline Animation (Middle-Out) */}
                <div 
                  className={cn(
                    "absolute bottom-0 h-0.5 bg-primary rounded-full transition-all duration-500 ease-out",
                    isActive 
                      ? "left-4 right-4 opacity-100" 
                      : "left-1/2 right-1/2 opacity-0 group-hover:left-4 group-hover:right-4 group-hover:opacity-100"
                  )} 
                />
              </Link>
            );
          })}
        </nav>

        {/* Right: Personalization & Profile */}
        <div className="flex items-center gap-3 min-w-[150px] justify-end">
          <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-primary/5 rounded-full border border-primary/10 transition-all duration-500 hover:bg-primary/10">
            <span className="text-[10px] font-medium text-muted-foreground">Hi,</span>
            <span className="text-xs font-bold text-primary tracking-tight">{displayName} 👋</span>
          </div>
          
          <div className="hidden sm:block">
            <ThemeToggle />
          </div>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" className="relative h-10 w-10 rounded-full soft-shadow hover:scale-105 transition-transform p-0 border-none outline-none focus:ring-0">
                <Avatar className="h-10 w-10 border-2 border-background shadow-sm hover:border-primary/20 transition-colors">
                  <AvatarImage src={`https://picsum.photos/seed/${user?.uid}/100/100`} />
                  <AvatarFallback><User className="h-5 w-5" /></AvatarFallback>
                </Avatar>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent 
              className="w-48 mt-2 rounded-xl border border-border/50 bg-card shadow-lg p-1 animate-in fade-in zoom-in-95 duration-300 ease-out origin-top-right" 
              align="end" 
              sideOffset={8}
            >
              <DropdownMenuItem asChild className="rounded-lg cursor-pointer hover:bg-muted focus:bg-muted transition-colors">
                <Link href="/profile" className="flex items-center gap-2 w-full px-3 py-2 text-sm font-medium">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span>Profile</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuItem asChild className="rounded-lg cursor-pointer hover:bg-muted focus:bg-muted transition-colors">
                <Link href="/support" className="flex items-center gap-2 w-full px-3 py-2 text-sm font-medium">
                  <HelpCircle className="h-4 w-4 text-muted-foreground" />
                  <span>Support</span>
                </Link>
              </DropdownMenuItem>
              <DropdownMenuSeparator className="my-1 bg-border/50" />
              <DropdownMenuItem 
                className="rounded-lg cursor-pointer text-destructive flex items-center gap-2 px-3 py-2 text-sm font-medium focus:text-destructive focus:bg-destructive/5 transition-colors"
                onClick={handleLogout}
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </header>
    </div>
  );
}
