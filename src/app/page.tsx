
'use client';

import React from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  Package, 
  ClipboardList, 
  ShoppingBag, 
  AlertTriangle,
  ArrowUpRight,
  TrendingUp,
  Boxes,
  Clock
} from 'lucide-react';
import { 
  useFirestore, 
  useCollection, 
  useMemoFirebase 
} from '@/firebase';
import { collection, collectionGroup } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import Link from 'next/link';
import { cn } from '@/lib/utils';

export default function Home() {
  const firestore = useFirestore();

  const productsQuery = useMemoFirebase(() => collectionGroup(firestore, 'products'), [firestore]);
  const { data: products } = useCollection(productsQuery);

  const requestsQuery = useMemoFirebase(() => collection(firestore, 'requests'), [firestore]);
  const { data: requests } = useCollection(requestsQuery);

  const lowStockThreshold = 10;
  const lowStockItems = products?.filter(p => Number(p.quantity) <= lowStockThreshold) || [];
  const pendingRequests = requests?.filter(r => r.status === 'Pending') || [];

  const stats = [
    { title: 'إجمالي الأصناف', value: products?.length || 0, icon: <Boxes className="w-5 h-5 text-blue-500" />, color: 'bg-blue-50' },
    { title: 'طلبات معلقة', value: pendingRequests.length, icon: <Clock className="w-5 h-5 text-amber-500" />, color: 'bg-amber-50' },
    { title: 'نواقص المخزن', value: lowStockItems.length, icon: <AlertTriangle className="w-5 h-5 text-red-500" />, color: 'bg-red-50' },
    { title: 'إجمالي الحركات', value: requests?.length || 0, icon: <TrendingUp className="w-5 h-5 text-emerald-500" />, color: 'bg-emerald-50' },
  ];

  return (
    <AppLayout>
      <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500">
        <div>
          <h1 className="text-2xl md:text-4xl font-black text-slate-900 mb-2">نظرة عامة على النظام</h1>
          <p className="text-slate-500 text-sm md:text-lg">إحصائيات وتحليلات مخزون PartVault اللحظية</p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
          {stats.map((stat, i) => (
            <Card key={i} className="border-none shadow-sm rounded-3xl overflow-hidden hover:shadow-md transition-shadow">
              <CardContent className="p-5 md:p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className={cn("p-3 rounded-2xl", stat.color)}>
                    {stat.icon}
                  </div>
                  <Badge variant="outline" className="text-[10px] rounded-lg">آخر 24 ساعة</Badge>
                </div>
                <div>
                  <p className="text-xs md:text-sm font-bold text-slate-500 mb-1">{stat.title}</p>
                  <p className="text-2xl md:text-3xl font-black text-slate-900">{stat.value}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 md:gap-8">
          <Card className="border-none shadow-sm rounded-3xl bg-white">
            <CardHeader className="flex flex-row items-center justify-between p-6 md:p-8">
              <div className="space-y-1">
                <CardTitle className="text-lg md:text-xl font-bold flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5 text-red-500" />
                  أصناف قاربت على النفاد
                </CardTitle>
                <CardDescription className="text-xs md:text-sm">تحتاج لمراجعة فورية من قسم المشتريات</CardDescription>
              </div>
              <Link href="/inventory">
                <Button variant="ghost" size="sm" className="gap-2 text-primary font-bold hidden sm:flex">
                  عرض الكل <ArrowUpRight className="w-4 h-4" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100">
                {lowStockItems.length === 0 ? (
                  <p className="p-8 text-center text-slate-400">لا توجد نواقص حالياً</p>
                ) : lowStockItems.slice(0, 5).map(item => (
                  <div key={item.id} className="p-4 md:px-8 flex items-center justify-between hover:bg-slate-50 transition-colors">
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-900 text-sm md:text-base">{item.name}</span>
                      <span className="text-[10px] md:text-xs text-slate-400">الرصيد: {item.quantity} {item.unitOfMeasure}</span>
                    </div>
                    <Badge className="bg-red-100 text-red-600 border-none px-2 md:px-3 text-[10px] md:text-xs">منخفض</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card className="border-none shadow-sm rounded-3xl bg-white">
            <CardHeader className="flex flex-row items-center justify-between p-6 md:p-8">
              <div className="space-y-1">
                <CardTitle className="text-lg md:text-xl font-bold flex items-center gap-2">
                  <ClipboardList className="w-5 h-5 text-blue-500" />
                  آخر طلبات الصرف
                </CardTitle>
                <CardDescription className="text-xs md:text-sm">الطلبات المقدمة من المواقع</CardDescription>
              </div>
              <Link href="/requests">
                <Button variant="ghost" size="sm" className="gap-2 text-primary font-bold hidden sm:flex">
                  إدارة الطلبات <ArrowUpRight className="w-4 h-4" />
                </Button>
              </Link>
            </CardHeader>
            <CardContent className="p-0">
              <div className="divide-y divide-slate-100">
                {pendingRequests.length === 0 ? (
                  <p className="p-8 text-center text-slate-400">لا توجد طلبات معلقة</p>
                ) : pendingRequests.slice(0, 5).map(req => (
                  <div key={req.id} className="p-4 md:px-8 flex items-center justify-between hover:bg-slate-50 transition-colors">
                    <div className="flex flex-col">
                      <span className="font-bold text-slate-900 text-sm md:text-base">{req.productName}</span>
                      <span className="text-[10px] md:text-xs text-slate-400">المشروع: {req.projectCode}</span>
                    </div>
                    <Badge variant="outline" className="bg-amber-50 text-amber-600 border-amber-200 text-[10px] md:text-xs">معلق</Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </AppLayout>
  );
}
