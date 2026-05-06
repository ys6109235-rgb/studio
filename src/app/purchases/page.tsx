
'use client';

import React from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  ShoppingBag, 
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

export default function PurchasesPage() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const isAdmin = !!user && !user.isAnonymous;

  const purchaseRequestsQuery = useMemoFirebase(() => collection(firestore, 'purchase_requests'), [firestore]);
  const { data: purchaseRequests, isLoading } = useCollection(purchaseRequestsQuery);

  const handleUpdateStatus = (purchaseId: string, newStatus: string) => {
    if (!isAdmin) return;
    updateDocumentNonBlocking(doc(firestore, 'purchase_requests', purchaseId), {
      status: newStatus,
      updatedAt: serverTimestamp()
    });
    toast({ title: "تم التحديث", description: "تم تغيير حالة طلب الشراء بنجاح" });
  };

  return (
    <AppLayout>
      <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-slate-900">إدارة المشتريات</h1>
            <p className="text-slate-500">تأمين وتوريد النواقص للمواقع والمخزن</p>
          </div>
          <div className="flex gap-4">
             <Badge className="bg-orange-100 text-orange-600 border-none h-12 px-6 rounded-2xl flex items-center gap-2">
                <ShoppingBag className="w-5 h-5" /> إجمالي النواقص: {purchaseRequests?.length || 0}
             </Badge>
          </div>
        </div>

        <Card className="rounded-3xl border-none shadow-xl overflow-hidden bg-white">
          <CardHeader className="bg-slate-50/50 border-b p-8">
            <div className="flex items-center gap-3">
              <Truck className="w-6 h-6 text-orange-500" />
              <div>
                <CardTitle className="text-xl font-bold">قائمة طلبات التوريد</CardTitle>
                <CardDescription>متابعة حالة المواد من الطلب وحتى الوصول للمخزن</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-slate-50/30">
                <TableRow>
                  <TableHead className="text-right font-bold text-slate-700 py-6">اسم المادة</TableHead>
                  <TableHead className="text-right font-bold text-slate-700">الكمية</TableHead>
                  <TableHead className="text-right font-bold text-slate-700">التاريخ</TableHead>
                  <TableHead className="text-right font-bold text-slate-700">الحالة</TableHead>
                  <TableHead className="text-center font-bold text-slate-700">تحديث الحالة</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={5} className="h-64 text-center"><Loader2 className="w-10 h-10 animate-spin mx-auto opacity-20" /></TableCell></TableRow>
                ) : purchaseRequests?.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="h-64 text-center text-slate-400">لا توجد طلبات شراء مسجلة</TableCell></TableRow>
                ) : [...(purchaseRequests || [])].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).map(request => (
                  <TableRow key={request.id} className="hover:bg-slate-50/50 transition-colors">
                    <TableCell className="py-6 font-black text-slate-900">{request.productName}</TableCell>
                    <TableCell className="font-bold text-blue-600">{request.quantity}</TableCell>
                    <TableCell className="text-slate-400 text-xs font-bold">
                      {request.createdAt?.toDate()?.toLocaleDateString('ar-SA')}
                    </TableCell>
                    <TableCell>
                      {request.status === 'Pending' && <Badge className="bg-amber-50 text-amber-700 border-amber-200 gap-1"><Clock className="w-3 h-3" /> معلق</Badge>}
                      {request.status === 'InSupply' && <Badge className="bg-blue-50 text-blue-700 border-blue-200 gap-1"><Truck className="w-3 h-3" /> قيد التوريد</Badge>}
                      {request.status === 'Purchased' && <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1"><CheckCircle2 className="w-3 h-3" /> مكتمل</Badge>}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-2">
                        {request.status === 'Pending' && isAdmin && (
                          <Button size="sm" className="bg-blue-600 hover:bg-blue-700 rounded-xl px-4 font-bold" onClick={() => handleUpdateStatus(request.id, 'InSupply')}>تحديث للتوريد</Button>
                        )}
                        {request.status !== 'Purchased' && isAdmin && (
                          <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 rounded-xl px-4 font-bold" onClick={() => handleUpdateStatus(request.id, 'Purchased')}>تم الوصول</Button>
                        )}
                        {!isAdmin && <span className="text-xs text-slate-400 italic">للعرض فقط</span>}
                      </div>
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
