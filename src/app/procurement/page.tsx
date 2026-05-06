
'use client';

import React from 'react';
import { 
  ShoppingBag, 
  ArrowRight, 
  Clock, 
  CheckCircle2, 
  Truck, 
  Loader2,
  PackageSearch,
  LayoutDashboard
} from 'lucide-react';
import { 
  useFirestore, 
  useCollection, 
  useMemoFirebase,
  useUser,
  updateDocumentNonBlocking
} from '@/firebase';
import { collection, doc, serverTimestamp } from 'firebase/firestore';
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
import { useToast } from '@/hooks/use-toast';
import Link from 'next/link';

export default function ProcurementPage() {
  const firestore = useFirestore();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  
  const isAdmin = !!user && !user.isAnonymous;

  const purchaseRequestsQuery = useMemoFirebase(() => {
    return collection(firestore, 'purchase_requests');
  }, [firestore]);
  const { data: purchaseRequests, isLoading } = useCollection(purchaseRequestsQuery);

  const handleUpdateStatus = (purchaseId: string, newStatus: string) => {
    if (!isAdmin) return;
    const ref = doc(firestore, 'purchase_requests', purchaseId);
    updateDocumentNonBlocking(ref, {
      status: newStatus,
      updatedAt: serverTimestamp()
    });
    toast({
      title: "تم التحديث",
      description: `تم تغيير حالة طلب الشراء بنجاح`,
    });
  };

  if (isUserLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-muted-foreground font-medium">جاري التحميل...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] p-4 md:p-8 font-body" dir="rtl">
      <div className="max-w-7xl mx-auto space-y-8">
        <header className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 text-right w-full md:w-auto">
            <div className="bg-orange-500 text-white p-3 rounded-2xl shadow-xl">
              <ShoppingBag className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl font-black text-primary">إدارة المشتريات</h1>
              <p className="text-muted-foreground">متابعة طلبات شراء المواد للمواقع</p>
            </div>
          </div>
          
          <Link href="/">
            <Button variant="outline" className="gap-2 rounded-xl">
              <LayoutDashboard className="w-4 h-4" /> العودة للوحة المخزن
            </Button>
          </Link>
        </header>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="rounded-2xl border-none shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold text-muted-foreground">إجمالي الطلبات</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black text-primary">{purchaseRequests?.length || 0}</div>
            </CardContent>
          </Card>
          <Card className="rounded-2xl border-none shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold text-muted-foreground">قيد التوريد</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black text-orange-500">
                {purchaseRequests?.filter(r => r.status === 'InSupply').length || 0}
              </div>
            </CardContent>
          </Card>
          <Card className="rounded-2xl border-none shadow-sm">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-bold text-muted-foreground">تم الشراء</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-black text-emerald-500">
                {purchaseRequests?.filter(r => r.status === 'Purchased').length || 0}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="rounded-3xl border-none shadow-2xl overflow-hidden bg-white">
          <CardHeader className="bg-slate-50 border-b p-6">
            <div className="flex items-center gap-2">
              <PackageSearch className="w-5 h-5 text-primary" />
              <CardTitle className="text-xl font-bold">جدول طلبات الشراء</CardTitle>
            </div>
            <CardDescription>قائمة المواد التي تتطلب شراءً فورياً من الموردين</CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-slate-50/50">
                <TableRow>
                  <TableHead className="text-right font-bold text-primary">اسم المادة</TableHead>
                  <TableHead className="text-right font-bold text-primary">الكمية المطلوبة</TableHead>
                  <TableHead className="text-right font-bold text-primary">تاريخ الطلب</TableHead>
                  <TableHead className="text-right font-bold text-primary">الحالة</TableHead>
                  <TableHead className="text-center font-bold text-primary">الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={5} className="h-64 text-center"><Loader2 className="w-10 h-10 animate-spin mx-auto opacity-20" /></TableCell></TableRow>
                ) : purchaseRequests?.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="h-64 text-center text-muted-foreground">لا توجد طلبات شراء حالية</TableCell></TableRow>
                ) : [...(purchaseRequests || [])].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).map(request => (
                  <TableRow key={request.id} className="hover:bg-slate-50/50 transition-colors">
                    <TableCell className="text-right font-black text-primary">{request.productName}</TableCell>
                    <TableCell className="text-right font-bold text-blue-600">{request.quantity}</TableCell>
                    <TableCell className="text-right text-xs text-muted-foreground">
                      {request.createdAt?.toDate()?.toLocaleDateString('ar-SA')}
                    </TableCell>
                    <TableCell className="text-right">
                      {request.status === 'Pending' && <Badge className="bg-amber-100 text-amber-700 gap-1"><Clock className="w-3 h-3" /> معلق</Badge>}
                      {request.status === 'InSupply' && <Badge className="bg-blue-100 text-blue-700 gap-1"><Truck className="w-3 h-3" /> قيد التوريد</Badge>}
                      {request.status === 'Purchased' && <Badge className="bg-emerald-100 text-emerald-700 gap-1"><CheckCircle2 className="w-3 h-3" /> تم الشراء</Badge>}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-2">
                        {request.status === 'Pending' && (
                          <Button 
                            size="sm" 
                            className="bg-blue-600 hover:bg-blue-700 gap-1 rounded-lg"
                            onClick={() => handleUpdateStatus(request.id, 'InSupply')}
                            disabled={!isAdmin}
                          >
                            <Truck className="w-4 h-4" /> قيد التوريد
                          </Button>
                        )}
                        {request.status !== 'Purchased' && (
                          <Button 
                            size="sm" 
                            className="bg-emerald-600 hover:bg-emerald-700 gap-1 rounded-lg"
                            onClick={() => handleUpdateStatus(request.id, 'Purchased')}
                            disabled={!isAdmin}
                          >
                            <CheckCircle2 className="w-4 h-4" /> تم الشراء
                          </Button>
                        )}
                        {!isAdmin && (
                          <span className="text-xs text-muted-foreground italic">للعرض فقط</span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
