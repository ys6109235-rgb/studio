
'use client';

import React from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { 
  Home, 
  Package, 
  ClipboardList, 
  ShoppingBag, 
  LogOut, 
  LogIn,
  Layers,
  BarChart3,
  Construction,
  Truck,
  Zap,
  ShieldCheck,
  Settings,
  Hammer,
  History,
  UserPlus
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useAuth, useUser, useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { signOut } from 'firebase/auth';
import { doc } from 'firebase/firestore';
import Link from 'next/link';
import { cn } from '@/lib/utils';

const categoryIcons: Record<string, React.ReactNode> = {
  Construction: <Construction className="w-4 h-4" />,
  Truck: <Truck className="w-4 h-4" />,
  Zap: <Zap className="w-4 h-4" />,
  ShieldCheck: <ShieldCheck className="w-4 h-4" />,
  Settings: <Settings className="w-4 h-4" />,
};

interface SidebarProps {
  categories?: any[];
  pendingRequestsCount?: number;
}

export function Sidebar({ categories, pendingRequestsCount = 0 }: SidebarProps) {
  const router = useRouter();
  const pathname = usePathname();
  const { user } = useUser();
  const auth = useAuth();
  const db = useFirestore();

  // جلب بيانات ملف المستخدم للحصول على الدور (Role)
  const userDocRef = useMemoFirebase(() => user ? doc(db, 'users', user.uid) : null, [db, user]);
  const { data: userProfile } = useDoc(userDocRef);

  const isAdmin = !!user && !user.isAnonymous;
  const userRole = userProfile?.role || (isAdmin ? 'Admin' : 'Guest');

  const navItems = [
    { name: 'الرئيسية', href: '/', icon: <Home className="w-5 h-5" />, roles: ['Admin', 'Storekeeper', 'Procurement'] },
    { name: 'المخزن', href: '/inventory', icon: <Package className="w-5 h-5" />, roles: ['Admin', 'Storekeeper', 'Engineer', 'Procurement'] },
    { 
      name: 'طلبات المهندسين', 
      href: '/requests', 
      icon: <ClipboardList className="w-5 h-5" />,
      badge: pendingRequestsCount > 0 ? pendingRequestsCount : null,
      roles: ['Admin', 'Storekeeper'] 
    },
    { name: 'عهدة الأدوات', href: '/custody', icon: <Hammer className="w-5 h-5" />, roles: ['Admin', 'Storekeeper', 'Engineer'] },
    { name: 'قائمة المشتريات', href: '/purchases', icon: <ShoppingBag className="w-5 h-5" />, roles: ['Admin', 'Storekeeper', 'Procurement'] },
    { name: 'التقارير والإحصائيات', href: '/reports', icon: <BarChart3 className="w-5 h-5" />, roles: ['Admin', 'Storekeeper'] },
    { name: 'سجل العمليات', href: '/logs', icon: <History className="w-5 h-5" />, roles: ['Admin', 'Storekeeper'] },
  ];

  return (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100 shadow-2xl overflow-hidden no-print">
      <div className="p-6 pb-4">
        <div className="flex items-center gap-3 mb-6">
          <div className="bg-primary text-white p-2 rounded-xl shadow-lg">
            <Layers className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-black tracking-tight">PartVault</h1>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-6 space-y-2 custom-scrollbar">
        <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-4 px-2">القائمة الرئيسية</p>
        <div className="flex flex-col gap-2">
          {navItems.map((item) => {
            // إظهار العنصر إذا كان متاحاً لهذا الدور
            if (item.roles && !item.roles.includes(userRole)) return null;
            
            const isActive = pathname === item.href;
            return (
              <Link key={item.href} href={item.href}>
                <Button 
                  variant="ghost" 
                  className={cn(
                    "w-full justify-start gap-3 h-12 rounded-xl transition-all duration-200 text-right",
                    isActive ? "bg-primary text-white shadow-lg" : "hover:bg-slate-800 text-slate-400"
                  )}
                >
                  {item.icon}
                  <span className="font-bold flex-1">{item.name}</span>
                  {item.badge && <Badge className="mr-auto bg-red-500">{item.badge}</Badge>}
                </Button>
              </Link>
            );
          })}
        </div>

        {categories && categories.length > 0 && (
          <div className="mt-8 pt-6 border-t border-slate-800">
            <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-4 px-2">التصنيفات</p>
            <div className="flex flex-col gap-1 pb-6">
              {categories?.map(cat => (
                <Button 
                  key={cat.id}
                  variant="ghost" 
                  className="justify-start gap-3 h-10 rounded-xl text-xs text-slate-400 hover:text-white hover:bg-slate-800 text-right"
                  onClick={() => router.push(`/inventory?category=${cat.id}`)}
                >
                  {categoryIcons[cat.icon] || <Package className="w-4 h-4" />}
                  <span className="flex-1">{cat.name}</span>
                </Button>
              ))}
            </div>
          </div>
        )}
      </nav>

      <div className="p-6 pt-4 border-t border-slate-800 bg-slate-900">
        {!user || user.isAnonymous ? (
          <div className="space-y-2">
            <Button 
              variant="outline" 
              className="w-full h-11 rounded-xl gap-2 text-white border-slate-700 bg-slate-800 hover:bg-slate-700" 
              onClick={() => router.push('/login')}
            >
              <LogIn className="w-4 h-4" /> دخول
            </Button>
            <Button 
              variant="ghost" 
              className="w-full h-11 rounded-xl gap-2 text-slate-400 hover:bg-slate-800" 
              onClick={() => router.push('/signup')}
            >
              <UserPlus className="w-4 h-4" /> إنشاء حساب
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
             <div className="px-2">
               <p className="text-[10px] text-slate-500 font-bold uppercase mb-1">المستخدم الحالي</p>
               <div className="flex flex-col">
                 <p className="text-sm font-bold truncate text-emerald-400">{userProfile?.displayName || user?.email?.split('@')[0]}</p>
                 <Badge variant="outline" className="text-[8px] h-4 mt-1 bg-slate-800 border-none text-slate-400">
                   {userRole === 'Engineer' ? 'مهندس' : userRole === 'Storekeeper' ? 'أمين مخزن' : userRole === 'Procurement' ? 'مشتريات' : 'مدير'}
                 </Badge>
               </div>
             </div>
             <Button 
               variant="ghost" 
               className="w-full h-12 rounded-xl gap-2 text-red-400 hover:bg-red-950/30 text-right" 
               onClick={() => signOut(auth).then(() => router.push('/'))}
             >
               <LogOut className="w-5 h-5" /> خروج
             </Button>
          </div>
        )}
      </div>
    </div>
  );
}
