
"use client";

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { Wallet, LayoutDashboard, ReceiptText, PieChart, LogOut, User, Menu } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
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
import { useState } from 'react';
import { ThemeToggle } from '@/components/theme-toggle';
import { signOut } from 'firebase/auth';
import { useAuth, useUser } from '@/firebase';
import { LiveClock } from '@/components/nav/live-clock';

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

  const rawName = user?.displayName || user?.email?.split('@')[0] || 'User';
  // Ensure name is Title Case
  const displayName = rawName.toLowerCase().split(' ').map(word => word.charAt(0).toUpperCase() + word.slice(1)).join(' ');

  return (
    <div className="flex flex-col w-full">
      {/* Main Header */}
      <header className="w-full border-b bg-card/80 backdrop-blur-md">
        <div className="container mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4 md:gap-12">
            {/* Mobile Menu Trigger */}
            <Sheet open={isOpen} onOpenChange={setIsOpen}>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="md:hidden">
                  <Menu className="h-5 w-5" />
                  <span className="sr-only">Toggle menu</span>
                </Button>
              </SheetTrigger>
              <SheetContent side="left" className="w-[280px] sm:w-[350px]">
                <SheetHeader className="text-left mb-6">
                  <SheetTitle className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                      <Wallet className="text-primary-foreground h-5 w-5" />
                    </div>
                    <span className="text-xl font-bold font-headline tracking-tight">
                      <span className="text-primary">Be</span>
                      <span className="text-accent">Kanjus</span>
                    </span>
                  </SheetTitle>
                </SheetHeader>
                <nav className="flex flex-col gap-2">
                  {NAV_ITEMS.map((item) => {
                    const Icon = item.icon;
                    const isActive = pathname === item.href;
                    return (
                      <Link
                        key={item.href}
                        href={item.href}
                        onClick={() => setIsOpen(false)}
                        className={cn(
                          "group relative flex items-center gap-3 px-4 py-3 rounded-lg text-sm font-medium transition-colors",
                          isActive ? "text-primary bg-primary/5" : "text-muted-foreground hover:text-primary"
                        )}
                      >
                        <Icon className="h-5 w-5" />
                        {item.label}
                      </Link>
                    );
                  })}
                </nav>
                <div className="absolute bottom-8 left-4 right-4 flex flex-col gap-4">
                  <div className="flex items-center justify-between px-4 py-2 border rounded-lg">
                    <span className="text-sm font-medium">Appearance</span>
                    <ThemeToggle />
                  </div>
                  <Button variant="outline" className="w-full justify-start gap-3 text-destructive" onClick={handleLogout}>
                    <LogOut className="h-5 w-5" />
                    Log Out
                  </Button>
                </div>
              </SheetContent>
            </Sheet>

            <Link href="/dashboard" className="flex items-center gap-2 group">
              <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center soft-shadow group-hover:scale-110 transition-transform">
                <Wallet className="text-primary-foreground h-5 w-5" />
              </div>
              <span className="text-xl font-bold font-headline tracking-tight hidden sm:inline-block">
                <span className="text-primary">Be</span>
                <span className="text-accent">Kanjus</span>
              </span>
            </Link>

            {/* Personalized Greeting - Decorative & Title Case */}
            <div className="hidden md:flex items-center gap-3">
              <div className="flex items-center gap-2 px-3 py-1.5 bg-primary/5 rounded-full border border-primary/10 soft-shadow animate-in slide-in-from-left-4 duration-500">
                <span className="text-[11px] font-medium text-muted-foreground">Hi,</span>
                <span className="text-sm font-bold text-primary tracking-tight">{displayName}</span>
                <span className="text-sm">👋</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 sm:gap-4">
            <div className="hidden lg:block mr-2">
              <LiveClock />
            </div>
            <div className="hidden sm:block">
              <ThemeToggle />
            </div>
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" className="relative h-10 w-10 rounded-full">
                  <Avatar className="h-10 w-10 border">
                    <AvatarImage src={`https://picsum.photos/seed/${user?.uid}/100/100`} alt="User" />
                    <AvatarFallback><User className="h-5 w-5" /></AvatarFallback>
                  </Avatar>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent className="w-56" align="end" forceMount>
                <DropdownMenuLabel className="font-normal">
                  <div className="flex flex-col space-y-1">
                    <p className="text-sm font-medium leading-none">{displayName}</p>
                    <p className="text-xs leading-none text-muted-foreground">{user?.email}</p>
                  </div>
                </DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem asChild>
                  <Link href="/dashboard">Dashboard</Link>
                </DropdownMenuItem>
                <DropdownMenuItem asChild>
                  <Link href="/transactions">My Transactions</Link>
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem className="text-destructive" onClick={handleLogout}>
                  <LogOut className="mr-2 h-4 w-4" />
                  <span>Log out</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>
      </header>

      {/* Secondary Navigation Bar (Left Aligned with Underline) */}
      <nav className="w-full bg-background border-b py-0">
        <div className="container mx-auto px-4 sm:px-6 flex items-center justify-start gap-8 h-12">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "group relative flex items-center gap-2 h-full text-xs font-bold uppercase tracking-widest transition-all duration-300",
                  isActive ? "text-primary" : "text-muted-foreground hover:text-primary"
                )}
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
                {/* Underline Indicator */}
                <div className={cn(
                  "absolute bottom-0 left-0 w-full h-[2px] bg-primary transition-transform duration-300 origin-left scale-x-0",
                  isActive && "scale-x-100",
                  "group-hover:scale-x-100"
                )} />
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
