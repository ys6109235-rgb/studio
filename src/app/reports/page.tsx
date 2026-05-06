
'use client';

import React from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  BarChart3, 
  Printer, 
  TrendingUp, 
  AlertTriangle, 
  Boxes, 
  DollarSign,
  FileText,
  PieChart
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

export default function ReportsPage() {
  const firestore = useFirestore();

  const productsQuery = useMemoFirebase(() => collectionGroup(firestore, 'products'), [firestore]);
  const { data: products, isLoading: isProdsLoading } = useCollection(productsQuery);

  const categoriesQuery = useMemoFirebase(() => collection(firestore, 'categories'), [firestore]);
  const { data: categories } = useCollection(categoriesQuery);

  const requestsQuery = useMemoFirebase(() => collection(firestore, 'requests'), [firestore]);
  const { data: requests } = useCollection(requestsQuery);

  const lowStockThreshold = 10;
  const lowStockItems = products?.filter(p => Number(p.quantity) <= lowStockThreshold) || [];
  
  const totalInventoryValue = products?.reduce((acc, p) => acc + (Number(p.quantity) * (Number(p.price) || 0)), 0) || 0;

  // التحضير للرسوم البيانية
  const chartData = categories?.map(cat => ({
    name: cat.name,
    count: products?.filter(p => p.categoryId === cat.id).length || 0,
    value: products?.filter(p => p.categoryId === cat.id).reduce((acc, p) => acc + (Number(p.quantity) * (Number(p.price) || 0)), 0) || 0
  })) || [];

  const COLORS = ['#1e293b', '#10b981', '#3b82f6', '#f59e0b', '#ef4444'];

  const stats = [
    { title: 'إجمالي الأصناف', value: products?.length || 0, icon: <Boxes className="w-5 h-5 text-blue-500" />, sub: 'صنف مسجل' },
    { title: 'قيمة المخزون', value: `${totalInventoryValue.toLocaleString()} ر.س`, icon: <DollarSign className="w-5 h-5 text-emerald-500" />, sub: 'تقديري' },
    { title: 'أصناف منخفضة', value: lowStockItems.length, icon: <AlertTriangle className="w-5 h-5 text-red-500" />, sub: 'تحت الحد الحرج' },
    { title: 'إجمالي الحركات', value: requests?.length || 0, icon: <TrendingUp className="w-5 h-5 text-slate-500" />, sub: 'طلب صرف' },
  ];

  const handlePrint = () => {
    window.print();
  };

  return (
    <AppLayout>
      <div className="space-y-8 animate-in fade-in duration-500">
        <header className="flex flex-col md:flex-row items-center justify-between gap-6 no-print">
          <div className="flex items-center gap-4 text-right w-full md:w-auto">
            <div className="bg-slate-900 text-white p-3 rounded-2xl shadow-xl">
              <BarChart3 className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl font-black text-slate-900">التقارير والتحليلات</h1>
              <p className="text-slate-500 font-medium">نظرة فنية عميقة على أداء مخزن PartVault</p>
            </div>
          </div>
          
          <Button onClick={handlePrint} className="gap-2 h-12 px-6 rounded-2xl shadow-lg bg-emerald-600 hover:bg-emerald-700 transition-all w-full md:w-auto">
            <Printer className="w-5 h-5" /> استخراج تقرير PDF
          </Button>
        </header>

        {/* Print Only Header */}
        <div className="hidden print-only text-center border-b pb-8 mb-8">
           <h1 className="text-4xl font-black mb-2">تقرير مخزون PartVault</h1>
           <p className="text-slate-500">تاريخ التقرير: {new Date().toLocaleDateString('ar-SA')}</p>
        </div>

        {/* Statistics Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((stat, i) => (
            <Card key={i} className="border-none shadow-sm rounded-3xl overflow-hidden hover:shadow-md transition-all">
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className="p-3 bg-slate-50 rounded-2xl">
                    {stat.icon}
                  </div>
                  <Badge variant="outline" className="text-[10px] rounded-lg">محدث لحظياً</Badge>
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

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 no-print">
          <Card className="rounded-3xl border-none shadow-sm p-6">
            <CardHeader className="p-0 mb-6">
              <CardTitle className="text-xl font-bold flex items-center gap-2">
                <PieChart className="w-5 h-5 text-blue-500" /> توزيع الأصناف حسب التصنيف
              </CardTitle>
            </CardHeader>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie
                    data={chartData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="count"
                  >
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
                <BarChart3 className="w-5 h-5 text-emerald-500" /> قيمة المخزون لكل تصنيف
              </CardTitle>
            </CardHeader>
            <div className="h-[300px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} />
                  <XAxis dataKey="name" axisLine={false} tickLine={false} />
                  <YAxis hide />
                  <Tooltip cursor={{fill: '#f8fafc'}} />
                  <Bar dataKey="value" radius={[10, 10, 0, 0]}>
                    {chartData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </Card>
        </div>

        {/* Inventory Summary Table for Printing */}
        <Card className="rounded-3xl border-none shadow-xl overflow-hidden bg-white">
          <CardHeader className="bg-slate-50 border-b p-8">
            <div className="flex items-center gap-3">
              <FileText className="w-6 h-6 text-primary" />
              <div>
                <CardTitle className="text-xl font-bold">ملخص جرد المخزن</CardTitle>
                <CardDescription>قائمة شاملة بالكميات الحالية والقيمة التقديرية</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-slate-50/50">
                <TableRow>
                  <TableHead className="text-right font-bold text-slate-700 py-6">اسم المادة</TableHead>
                  <TableHead className="text-right font-bold text-slate-700">التصنيف</TableHead>
                  <TableHead className="text-right font-bold text-slate-700">الكمية</TableHead>
                  <TableHead className="text-right font-bold text-slate-700">سعر الوحدة</TableHead>
                  <TableHead className="text-right font-bold text-slate-700">القيمة الإجمالية</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isProdsLoading ? (
                  <TableRow><TableCell colSpan={5} className="h-40 text-center">جاري التحميل...</TableCell></TableRow>
                ) : products?.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="h-40 text-center">لا توجد بيانات</TableCell></TableRow>
                ) : products?.map(product => (
                  <TableRow key={product.id} className="hover:bg-slate-50/50 transition-colors">
                    <TableCell className="py-6 font-bold text-slate-900">{product.name}</TableCell>
                    <TableCell className="text-slate-500">
                      {categories?.find(c => c.id === product.categoryId)?.name || "عام"}
                    </TableCell>
                    <TableCell className="font-bold">
                      {product.quantity} <span className="text-[10px] text-slate-400">{product.unitOfMeasure}</span>
                    </TableCell>
                    <TableCell className="text-slate-600 font-medium">
                      {(Number(product.price) || 0).toLocaleString()} ر.س
                    </TableCell>
                    <TableCell className="font-black text-emerald-600">
                      {(Number(product.quantity) * (Number(product.price) || 0)).toLocaleString()} ر.س
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        
        {/* Low Stock Warning Table */}
        <Card className="rounded-3xl border-red-100 border-2 shadow-sm bg-white no-print">
          <CardHeader className="bg-red-50 p-6 border-b border-red-100">
            <CardTitle className="text-lg font-bold text-red-700 flex items-center gap-2">
              <AlertTriangle className="w-5 h-5" /> تنبيه: النواقص الحرجة
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableBody>
                {lowStockItems.length === 0 ? (
                   <TableRow><TableCell className="p-8 text-center text-slate-400">جميع الأصناف متوفرة بكميات آمنة</TableCell></TableRow>
                ) : lowStockItems.map(item => (
                  <TableRow key={item.id} className="hover:bg-red-50/30 transition-colors border-red-50">
                    <TableCell className="p-4 px-8 font-bold">{item.name}</TableCell>
                    <TableCell className="p-4">الرصيد: <span className="text-red-600 font-black">{item.quantity}</span></TableCell>
                    <TableCell className="p-4 text-left">
                       <Badge className="bg-red-100 text-red-700 hover:bg-red-100 border-none">يحتاج شراء فوراً</Badge>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </AppLayout>
  );
}
