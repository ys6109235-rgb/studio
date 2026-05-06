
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
  Clock,
  LayoutDashboard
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
import { motion } from 'framer-motion';

export default function Home() {
  const firestore = useFirestore();

  const productsQuery = useMemoFirebase(() => collectionGroup(firestore, 'products'), [firestore]);
  const { data: products } = useCollection(productsQuery);

  const requestsQuery = useMemoFirebase(() => collection(firestore, 'requests'), [firestore]);
  const { data: requests } = useCollection(requestsQuery);

  const lowStockThreshold = 10;
  const lowStockItems = products?.filter(p => Number(p.quantity) <= (Number(p.minThreshold) || lowStockThreshold)) || [];
  const pendingRequests = requests?.filter(r => r.status === 'Pending') || [];

  const stats = [
    { title: 'إجمالي الأصناف', value: products?.length || 0, icon: <Boxes className="w-5 h-5 text-blue-500" />, color: 'bg-blue-50' },
    { title: 'طلبات معلقة', value: pendingRequests.length, icon: <Clock className="w-5 h-5 text-amber-500" />, color: 'bg-amber-50' },
    { title: 'نواقص المخزن', value: lowStockItems.length, icon: <AlertTriangle className="w-5 h-5 text-red-500" />, color: 'bg-red-50' },
    { title: 'إجمالي الحركات', value: requests?.length || 0, icon: <TrendingUp className="w-5 h-5 text-emerald-500" />, color: 'bg-emerald-50' },
  ];

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    visible: { y: 0, opacity: 1 }
  };

  return (
    <AppLayout>
      <motion.div 
        variants={containerVariants}
        initial="hidden"
        animate="visible"
        className="space-y-8"
      >
        <header className="flex items-center gap-4">
          <div className="bg-slate-900 p-3 rounded-2xl shadow-xl">
            <LayoutDashboard className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-slate-900">نظرة عامة</h1>
            <p className="text-slate-500 font-medium">مراقبة حية لأداء وحركة المخزون</p>
          </div>
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, i) => (
            <motion.div variants={itemVariants} key={i}>
              <Card className="border-none shadow-sm rounded-3xl overflow-hidden hover:shadow-md transition-all group">
                <CardContent className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <div className={cn("p-4 rounded-2xl transition-transform group-hover:scale-110", stat.color)}>
                      {stat.icon}
                    </div>
                    <Badge variant="outline" className="text-[10px] rounded-lg border-slate-100">محدث</Badge>
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-500 mb-1">{stat.title}</p>
                    <p className="text-3xl font-black text-slate-900 tracking-tight">{stat.value}</p>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          <motion.div variants={itemVariants}>
            <Card className="border-none shadow-sm rounded-3xl bg-white h-full">
              <CardHeader className="flex flex-row items-center justify-between p-8 border-b border-slate-50">
                <div className="space-y-1 text-right">
                  <CardTitle className="text-xl font-bold flex items-center gap-2">
                    <AlertTriangle className="w-5 h-5 text-red-500" />
                    أصناف قاربت على النفاد
                  </CardTitle>
                  <CardDescription className="text-sm font-medium">تحتاج لمراجعة قسم المشتريات</CardDescription>
                </div>
                <Link href="/inventory">
                  <Button variant="ghost" size="sm" className="gap-2 text-primary font-black">
                    عرض الكل <ArrowUpRight className="w-4 h-4" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-slate-100">
                  {lowStockItems.length === 0 ? (
                    <div className="p-12 text-center text-slate-400 font-medium">المخزن بحالة جيدة، لا توجد نواقص</div>
                  ) : lowStockItems.slice(0, 5).map(item => (
                    <div key={item.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors">
                      <div className="flex flex-col">
                        <span className="font-black text-slate-900">{item.name}</span>
                        <span className="text-xs text-slate-400 font-bold">الرصيد: {item.quantity} {item.unitOfMeasure}</span>
                      </div>
                      <Badge className="bg-red-100 text-red-600 border-none font-black px-3">منخفض</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div variants={itemVariants}>
            <Card className="border-none shadow-sm rounded-3xl bg-white h-full">
              <CardHeader className="flex flex-row items-center justify-between p-8 border-b border-slate-50">
                <div className="space-y-1 text-right">
                  <CardTitle className="text-xl font-bold flex items-center gap-2">
                    <ClipboardList className="w-5 h-5 text-blue-500" />
                    طلبات الصرف المعلقة
                  </CardTitle>
                  <CardDescription className="text-sm font-medium">الطلبات الواردة من المهندسين</CardDescription>
                </div>
                <Link href="/requests">
                  <Button variant="ghost" size="sm" className="gap-2 text-primary font-black">
                    إدارة الطلبات <ArrowUpRight className="w-4 h-4" />
                  </Button>
                </Link>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-slate-100">
                  {pendingRequests.length === 0 ? (
                    <div className="p-12 text-center text-slate-400 font-medium">لا توجد طلبات صرف حالياً</div>
                  ) : pendingRequests.slice(0, 5).map(req => (
                    <div key={req.id} className="p-6 flex items-center justify-between hover:bg-slate-50 transition-colors">
                      <div className="flex flex-col">
                        <span className="font-black text-slate-900">{req.productName}</span>
                        <span className="text-xs text-slate-400 font-bold">المشروع: {req.projectCode}</span>
                      </div>
                      <Badge variant="outline" className="bg-amber-50 text-amber-600 border-amber-200 font-black">معلق</Badge>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>
      </motion.div>
    </AppLayout>
  );
}
