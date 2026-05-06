
'use client';

import React, { useMemo } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  BarChart3, 
  Printer, 
  TrendingUp, 
  AlertTriangle, 
  Boxes, 
  FileText,
  PieChart,
  PackageSearch,
  Layers
} from 'lucide-react';
import { 
  useFirestore, 
  useCollection, 
  useMemoFirebase 
} from '@/firebase';
import { collection, collectionGroup } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell,
  PieChart as RechartsPieChart,
  Pie
} from 'recharts';
import { cn } from '@/lib/utils';

export default function ReportsPage() {
  const firestore = useFirestore();

  const productsQuery = useMemoFirebase(() => collectionGroup(firestore, 'products'), [firestore]);
  const { data: products, isLoading: isProdsLoading } = useCollection(productsQuery);

  const categoriesQuery = useMemoFirebase(() => collection(firestore, 'categories'), [firestore]);
  const { data: categories } = useCollection(categoriesQuery);

  const requestsQuery = useMemoFirebase(() => collection(firestore, 'requests'), [firestore]);
  const { data: requests } = useCollection(requestsQuery);

  const lowStockItems = useMemo(() => {
    return products?.filter(p => Number(p.quantity) <= (Number(p.minThreshold) || 0)) || [];
  }, [products]);
  
  const chartData = useMemo(() => {
    return categories?.map(cat => ({
      name: cat.name,
      count: products?.filter(p => p.categoryId === cat.id).length || 0,
    })) || [];
  }, [categories, products]);

  const COLORS = ['#1e293b', '#10b981', '#3b82f6', '#f59e0b', '#ef4444'];

  const stats = [
    { title: 'إجمالي الأصناف', value: products?.length || 0, icon: <Boxes className="w-5 h-5 text-blue-500" />, sub: 'صنف مسجل' },
    { title: 'أصناف تحت حد الأمان', value: lowStockItems.length, icon: <AlertTriangle className="w-5 h-5 text-red-500" />, sub: 'تحتاج لإعادة طلب' },
    { title: 'إجمالي الحركات', value: requests?.length || 0, icon: <TrendingUp className="w-5 h-5 text-slate-500" />, sub: 'طلب صرف' },
  ];

  const handlePrint = () => {
    window.print();
  };

  return (
    <AppLayout>
      <div className="space-y-8 animate-in fade-in duration-500 relative">
        {/* Print Header (Visible only on print) */}
        <div className="hidden print:flex items-center justify-between mb-12 border-b-2 border-slate-900 pb-8">
          <div className="flex items-center gap-4">
            <div className="bg-slate-900 text-white p-3 rounded-2xl">
              <Layers className="w-10 h-10" />
            </div>
            <div>
              <h1 className="text-4xl font-black text-slate-900">PartVault</h1>
              <p className="text-slate-500 font-bold">تقرير حالة المخزون الدوري</p>
            </div>
          </div>
          <div className="text-left font-bold text-slate-400">
            <p>تاريخ التقرير: {new Date().toLocaleDateString('ar-SA')}</p>
            <p>النظام: إدارة موارد المقاولات</p>
          </div>
        </div>

        <header className="flex flex-col md:flex-row items-center justify-between gap-6 no-print">
          <div className="flex items-center gap-4 text-right w-full md:w-auto">
            <div className="bg-slate-900 text-white p-3 rounded-2xl shadow-xl">
              <BarChart3 className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl font-black text-slate-900">التقارير والتحليلات</h1>
              <p className="text-slate-500 font-medium">مراقبة الكميات والحدود الحرجة للمخزن</p>
            </div>
          </div>
          
          <Button onClick={handlePrint} className="gap-2 h-12 px-6 rounded-2xl shadow-lg bg-emerald-600 hover:bg-emerald-700 transition-all w-full md:w-auto">
            <Printer className="w-5 h-5" /> استخراج تقرير PDF
          </Button>
        </header>

        {lowStockItems.length > 0 && (
          <Card className="border-none shadow-md bg-red-600 text-white p-6 rounded-3xl animate-pulse no-print">
            <div className="flex items-center gap-4">
              <AlertTriangle className="w-10 h-10" />
              <div>
                <h3 className="text-xl font-black">تنبيه: هناك {lowStockItems.length} أصناف تجاوزت حد الأمان!</h3>
                <p className="opacity-90 font-medium">يرجى مراجعة الجدول في الأسفل واتخاذ إجراءات الشراء اللازمة.</p>
              </div>
            </div>
          </Card>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
          {stats.map((stat, i) => (
            <Card key={i} className="border-none shadow-sm rounded-3xl overflow-hidden hover:shadow-md transition-all print:border print:shadow-none">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4 no-print">
                  <div className="p-3 bg-slate-50 rounded-2xl">{stat.icon}</div>
                  <Badge variant="outline" className="text-[10px] rounded-lg">محدث</Badge>
                </div>
                <div>
                  <p className="text-xs font-bold text-slate-500 mb-1">{stat.title}</p>
                  <p className="text-2xl font-black text-slate-900">{stat.value}</p>
                  <p className="text-[10px] text-slate-400 mt-1">{stat.sub}</p>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 no-print">
          <Card className="rounded-3xl border-none shadow-sm p-6">
            <CardHeader className="p-0 mb-6">
              <CardTitle className="text-xl font-bold flex items-center gap-2">
                <PieChart className="w-5 h-5 text-blue-500" /> توزيع الأصناف
              </CardTitle>
            </CardHeader>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie data={chartData} cx="50%" cy="50%" innerRadius={60} outerRadius={80} paddingAngle={5} dataKey="count">
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </RechartsPieChart>
              </ResponsiveContainer>
            </div>
          </Card>

          <Card className="rounded-3xl border-none shadow-sm p-6">
            <CardHeader className="p-0 mb-6">
              <CardTitle className="text-xl font-bold flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-emerald-500" /> الأعداد لكل تصنيف
              </CardTitle>
            </CardHeader>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Tooltip cursor={{fill: '#f8fafc'}} />
                  <Bar dataKey="count" radius={[10, 10, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        <Card className="rounded-3xl border-none shadow-xl overflow-hidden bg-white print:shadow-none print:border">
          <CardHeader className="bg-slate-50 border-b p-8 print:bg-white">
            <div className="flex items-center gap-3">
              <PackageSearch className="w-6 h-6 text-primary no-print" />
              <div>
                <CardTitle className="text-xl font-bold">ملخص الجرد والنواقص الشامل</CardTitle>
                <CardDescription>قائمة المواد مع تحديد الأصناف التي تتطلب تدخلاً فورياً</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-slate-50/50 print:bg-slate-100">
                <TableRow>
                  <TableHead className="text-right font-bold py-6">اسم المادة</TableHead>
                  <TableHead className="text-right font-bold">الموقع</TableHead>
                  <TableHead className="text-right font-bold">الكمية</TableHead>
                  <TableHead className="text-right font-bold">حد الأمان</TableHead>
                  <TableHead className="text-right font-bold">الحالة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products?.map(product => {
                  const isLow = Number(product.quantity) <= (Number(product.minThreshold) || 0);
                  return (
                    <TableRow key={product.id} className={cn("hover:bg-slate-50/50", isLow && "bg-red-50/50 print:bg-red-50")}>
                      <TableCell className="py-6 font-bold text-slate-900">{product.name}</TableCell>
                      <TableCell className="text-slate-500 font-medium">{product.location}</TableCell>
                      <TableCell className={cn("font-black", isLow ? "text-red-600" : "text-slate-900")}>
                        {product.quantity} <span className="text-[10px] text-slate-400">{product.unitOfMeasure}</span>
                      </TableCell>
                      <TableCell className="text-slate-400 font-bold">{product.minThreshold || 0}</TableCell>
                      <TableCell>
                        {isLow ? (
                          <Badge className="bg-red-600 text-white border-none">حرجة - نقص</Badge>
                        ) : (
                          <Badge variant="outline" className="text-emerald-600 border-emerald-200">آمنة</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        {/* Print Footer */}
        <div className="hidden print:block mt-12 text-center text-[10px] text-slate-400 border-t pt-8">
          <p>تم استخراج هذا التقرير آلياً بواسطة نظام PartVault لإدارة المخزون.</p>
          <p>© {new Date().getFullYear()} شركة المقاولات الحديثة - جميع الحقوق محفوظة.</p>
        </div>
      </div>
    </AppLayout>
  );
}
