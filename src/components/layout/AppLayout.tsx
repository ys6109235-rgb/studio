
'use client';

import React from 'react';
import { Sidebar } from './Sidebar';
import { 
  Menu, 
  Search, 
  Activity, 
  Bell
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { 
  useFirestore, 
  useCollection, 
  useMemoFirebase,
  useUser 
} from '@/firebase';
import { collection, collectionGroup } from 'firebase/firestore';
import { Badge } from '@/components/ui/badge';

interface AppLayoutProps {
  children: React.ReactNode;
}

export function AppLayout({ children }: AppLayoutProps) {
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();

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
        <div className="animate-pulse flex flex-col items-center gap-4">
          <div className="w-16 h-16 bg-slate-200 rounded-full"></div>
          <div className="h-4 w-32 bg-slate-200 rounded"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] flex font-body" dir="rtl">
      {/* Desktop Sidebar - Hidden on Mobile */}
      <aside className="hidden lg:block w-72 h-screen sticky top-0 border-l border-slate-200 shadow-xl z-40">
        <Sidebar categories={categories || []} pendingRequestsCount={pendingRequestsCount} />
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b px-4 md:px-6 h-16 md:h-20 flex items-center justify-between">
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
            <div className="lg:hidden font-black text-primary text-xl tracking-tight">PartVault</div>
          </div>
          
          <div className="flex-1 max-w-xl mx-4 hidden md:block">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input 
                placeholder="البحث في النظام..." 
                className="pr-10 bg-slate-100/50 border-none rounded-2xl h-11 focus-visible:ring-primary/20" 
              />
            </div>
          </div>

          <div className="flex items-center gap-2 md:gap-4">
             <Button variant="ghost" size="icon" className="rounded-xl text-slate-500 relative">
                <Bell className="w-5 h-5" />
                {pendingRequestsCount > 0 && <span className="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full"></span>}
             </Button>
             <Badge variant="outline" className="hidden sm:flex bg-primary/5 text-primary border-primary/10 h-10 px-4 rounded-xl gap-2">
               <Activity className="w-4 h-4" /> <span className="hidden md:inline">المخزون:</span> {products?.length || 0}
             </Badge>
          </div>
        </header>

        <main className="p-4 md:p-8 lg:p-10 max-w-7xl mx-auto w-full flex-1 overflow-x-hidden">
          {children}
        </main>
      </div>
    </div>
  );
}
