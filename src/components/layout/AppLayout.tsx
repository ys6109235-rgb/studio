
'use client';

import React, { useState, useEffect } from 'react';
import { Sidebar } from './Sidebar';
import { 
  Menu, 
  Search, 
  Activity, 
  Bell,
  Clock as ClockIcon,
  Calendar as CalendarIcon,
  User as UserIcon
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { 
  useFirestore, 
  useCollection, 
  useMemoFirebase,
  useUser,
  useDoc
} from '@/firebase';
import { collection, collectionGroup, doc } from 'firebase/firestore';
import { Badge } from '@/components/ui/badge';
import { motion, AnimatePresence } from 'framer-motion';

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const [currentTime, setCurrentTime] = useState<string | null>(null);
  const [currentDate, setCurrentDate] = useState<string | null>(null);

  // Fetch user profile for role display
  const userDocRef = useMemoFirebase(() => user ? doc(firestore, 'users', user.uid) : null, [firestore, user]);
  const { data: userProfile } = useDoc(userDocRef);

  useEffect(() => {
    const updateDateTime = () => {
      const now = new Date();
      setCurrentTime(now.toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }));
      setCurrentDate(now.toLocaleDateString('ar-SA', { weekday: 'long', day: 'numeric', month: 'long' }));
    };
    updateDateTime();
    const timer = setInterval(updateDateTime, 1000 * 60);
    return () => clearInterval(timer);
  }, []);

  const categoriesQuery = useMemoFirebase(() => collection(firestore, 'categories'), [firestore]);
  const { data: categories } = useCollection(categoriesQuery);

  const requestsQuery = useMemoFirebase(() => collection(firestore, 'requests'), [firestore]);
  const { data: requests } = useCollection(requestsQuery);

  const productsQuery = useMemoFirebase(() => collectionGroup(firestore, 'products'), [firestore]);
  const { data: products } = useCollection(productsQuery);

  const pendingRequestsCount = requests?.filter(r => r.status === 'Pending').length || 0;

  if (isUserLoading) {
    return (
      <div className="flex h-screen items-center justify-center bg-slate-50">
        <motion.div 
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="flex flex-col items-center gap-4"
        >
          <div className="w-16 h-16 border-4 border-primary/20 border-t-primary rounded-full animate-spin"></div>
          <div className="h-4 w-32 bg-slate-200 rounded animate-pulse"></div>
        </motion.div>
      </div>
    );
  }

  const userRoleText = userProfile?.role === 'Engineer' ? 'مهندس موقع' : 
                      userProfile?.role === 'Storekeeper' ? 'أمين مخزن' : 
                      userProfile?.role === 'Procurement' ? 'مسؤول مشتريات' : 'مدير النظام';

  return (
    <div className="min-h-screen bg-[#f8fafc] flex font-body" dir="rtl">
      <aside className="hidden lg:block w-72 h-screen sticky top-0 border-l border-slate-200 shadow-xl z-40">
        <Sidebar categories={categories || []} pendingRequestsCount={pendingRequestsCount} />
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navbar */}
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b px-4 md:px-8 h-20 flex items-center justify-between no-print">
          <div className="flex items-center gap-4">
            <div className="lg:hidden">
              <Sheet>
                <SheetTrigger asChild>
                  <Button variant="ghost" size="icon" className="rounded-xl">
                    <Menu className="w-6 h-6" />
                  </Button>
                </SheetTrigger>
                <SheetContent side="right" className="p-0 w-72 border-none">
                  <SheetHeader className="sr-only">
                    <SheetTitle>القائمة</SheetTitle>
                    <SheetDescription>تصفح أقسام النظام</SheetDescription>
                  </SheetHeader>
                  <Sidebar categories={categories || []} pendingRequestsCount={pendingRequestsCount} />
                </SheetContent>
              </Sheet>
            </div>
            
            <div className="hidden md:flex flex-col">
              <div className="flex items-center gap-2 text-slate-400">
                <CalendarIcon className="w-3 h-3" />
                <span className="text-[10px] font-bold">{currentDate}</span>
              </div>
              <div className="flex items-center gap-2 text-slate-900">
                <ClockIcon className="w-4 h-4 text-primary" />
                <span className="text-sm font-black tracking-widest">{currentTime}</span>
              </div>
            </div>
          </div>
          
          <div className="flex-1 max-w-lg mx-6 hidden lg:block">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input 
                placeholder="البحث السريع عن صنف أو كود..." 
                className="pr-10 bg-slate-100/50 border-none rounded-2xl h-12 focus-visible:ring-primary/20 transition-all" 
              />
            </div>
          </div>

          <div className="flex items-center gap-3 md:gap-5">
             <div className="hidden sm:flex flex-col text-left items-end">
               <span className="text-xs font-black text-slate-900">{userProfile?.displayName || user?.email?.split('@')[0]}</span>
               <span className="text-[10px] text-primary font-bold">{userRoleText}</span>
             </div>
             
             <div className="w-10 h-10 md:w-12 md:h-12 bg-primary/5 rounded-2xl flex items-center justify-center border border-primary/10">
               <UserIcon className="w-5 h-5 text-primary" />
             </div>

             <Button variant="ghost" size="icon" className="rounded-xl text-slate-400 relative hover:bg-slate-100">
                <Bell className="w-5 h-5" />
                {pendingRequestsCount > 0 && (
                  <span className="absolute top-2.5 right-2.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white"></span>
                )}
             </Button>
          </div>
        </header>

        {/* Page Content with Transitions */}
        <main className="p-4 md:p-8 lg:p-10 max-w-7xl mx-auto w-full flex-1 overflow-x-hidden">
          <AnimatePresence mode="wait">
            <motion.div
              key={typeof window !== 'undefined' ? window.location.pathname : 'initial'}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.3, ease: "easeOut" }}
            >
              {children}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>
    </div>
  );
}
