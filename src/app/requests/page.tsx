
'use client';

import React from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  ClipboardList, 
  Clock, 
  CheckCircle2, 
  XCircle, 
  ShoppingBag,
  Loader2,
  PackageSearch
} from 'lucide-react';
import { 
  useFirestore, 
  useCollection, 
  useMemoFirebase,
  useUser,
  updateDocumentNonBlocking,
  addDocumentNonBlocking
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

export default function RequestsPage() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const isAdmin = !!user && !user.isAnonymous;

  const requestsQuery = useMemoFirebase(() => collection(firestore, 'requests'), [firestore]);
  const { data: requests, isLoading } = useCollection(requestsQuery);

  const productsQuery = useMemoFirebase(() => collection(firestore, 'categories'), [firestore]);
  // سيتم جلب المنتجات عبر subcollection لاحقاً أو collectionGroup
  // لتبسيط العملية سنعتمد على بيانات الطلب نفسه للتأكد من الرصيد

  const handleApprove = (request: any) => {
    if (!isAdmin) return;
    updateDocumentNonBlocking(doc(firestore, 'requests', request.id), { 
      status: 'Approved', 
      updatedAt: serverTimestamp() 
    });
    toast({ title: "تم الاعتماد", description: "تمت الموافقة على الطلب بنجاح" });
  };

  const handleForwardToProcurement = (request: any) => {
    if (!isAdmin) return;
    updateDocumentNonBlocking(doc(firestore, 'requests', request.id), { 
      status: 'ForwardedToProcurement', 
      updatedAt: serverTimestamp() 
    });
    addDocumentNonBlocking(collection(firestore, 'purchase_requests'), {
      productName: request.productName,
      quantity: Number(request.quantity),
      status: 'Pending',
      requestId: request.id,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    toast({ title: "تم التحويل", description: "تم إرسال الطلب لقسم المشتريات" });
  };

  return (
    <AppLayout>
      <div className="space-y-8 animate-in slide-in-from-bottom-4 duration-500">
        <div>
          <h1 className="text-3xl font-black text-slate-900">طلبات صرف المواد</h1>
          <p className="text-slate-500">مراجعة واعتماد طلبات المهندسين من المواقع</p>
        </div>

        <Card className="rounded-3xl border-none shadow-xl overflow-hidden bg-white">
          <CardHeader className="bg-slate-50/50 border-b p-8">
            <div className="flex items-center gap-3">
              <PackageSearch className="w-6 h-6 text-primary" />
              <div>
                <CardTitle className="text-xl font-bold">قائمة الطلبات الواردة</CardTitle>
                <CardDescription>إدارة عمليات صرف المخزون والتحويل للمشتريات</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-slate-50/30">
                <TableRow>
                  <TableHead className="text-right font-bold text-slate-700 py-6">المادة المطلوبة</TableHead>
                  <TableHead className="text-right font-bold text-slate-700">كود المشروع</TableHead>
                  <TableHead className="text-right font-bold text-slate-700">الكمية</TableHead>
                  <TableHead className="text-right font-bold text-slate-700">الحالة</TableHead>
                  <TableHead className="text-center font-bold text-slate-700">الإجراءات</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={5} className="h-64 text-center"><Loader2 className="w-10 h-10 animate-spin mx-auto opacity-20" /></TableCell></TableRow>
                ) : requests?.length === 0 ? (
                  <TableRow><TableCell colSpan={5} className="h-64 text-center text-slate-400">لا توجد طلبات صرف مسجلة حالياً</TableCell></TableRow>
                ) : [...(requests || [])].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).map(request => (
                  <TableRow key={request.id} className="hover:bg-slate-50/50 transition-colors">
                    <TableCell className="py-6 font-black text-slate-900">{request.productName}</TableCell>
                    <TableCell className="font-bold text-slate-500">{request.projectCode}</TableCell>
                    <TableCell className="font-bold text-blue-600">{request.quantity}</TableCell>
                    <TableCell>
                      {request.status === 'Pending' && <Badge className="bg-amber-50 text-amber-700 border-amber-200 gap-1"><Clock className="w-3 h-3" /> قيد المراجعة</Badge>}
                      {request.status === 'Approved' && <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1"><CheckCircle2 className="w-3 h-3" /> تم الاعتماد</Badge>}
                      {request.status === 'ForwardedToProcurement' && <Badge className="bg-orange-50 text-orange-700 border-orange-200 gap-1"><ShoppingBag className="w-3 h-3" /> حول للمشتريات</Badge>}
                    </TableCell>
                    <TableCell className="text-center">
                      <div className="flex items-center justify-center gap-2">
                        {request.status === 'Pending' && isAdmin ? (
                          <>
                            <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 rounded-xl px-4 font-bold" onClick={() => handleApprove(request)}>موافقة</Button>
                            <Button size="sm" variant="outline" className="text-orange-600 border-orange-200 rounded-xl px-4 font-bold" onClick={() => handleForwardToProcurement(request)}>شراء</Button>
                          </>
                        ) : (
                          <span className="text-xs text-slate-400 italic">مكتمل</span>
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
    </AppLayout>
  );
}
