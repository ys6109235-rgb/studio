
'use client';

import React, { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  ClipboardList, 
  Clock, 
  CheckCircle2, 
  ShoppingBag,
  Loader2,
  PackageSearch,
  MessageSquare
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
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription 
} from '@/components/ui/dialog';
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';
import { RequestComments } from '@/components/requests/RequestComments';

export default function RequestsPage() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const isAdmin = !!user && !user.isAnonymous;

  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(null);

  const requestsQuery = useMemoFirebase(() => collection(firestore, 'requests'), [firestore]);
  const { data: requests, isLoading } = useCollection(requestsQuery);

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
      <div className="space-y-6 md:space-y-8 animate-in slide-in-from-bottom-4 duration-500">
        <header className="flex items-center gap-4">
          <div className="bg-slate-900 p-3 rounded-2xl shadow-xl">
            <ClipboardList className="w-8 h-8 text-white" />
          </div>
          <div>
            <h1 className="text-2xl md:text-3xl font-black text-slate-900">طلبات صرف المواد</h1>
            <p className="text-slate-500 text-sm">مراجعة واعتماد طلبات المهندسين من المواقع ومتابعة الملاحظات</p>
          </div>
        </header>

        {/* Desktop Table */}
        <div className="hidden md:block">
          <Card className="rounded-3xl border-none shadow-xl overflow-hidden bg-white">
            <CardHeader className="bg-slate-50/50 border-b p-8">
              <div className="flex items-center gap-3">
                <PackageSearch className="w-6 h-6 text-primary" />
                <div>
                  <CardTitle className="text-xl font-bold">قائمة الطلبات الواردة</CardTitle>
                  <CardDescription>إدارة عمليات صرف المخزون والتحويل للمشتريات مع نظام تعليقات داخلي</CardDescription>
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
                    <TableRow><TableCell colSpan={5} className="h-64 text-center text-slate-400">لا توجد طلبات صرف</TableCell></TableRow>
                  ) : [...(requests || [])].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).map(request => (
                    <TableRow key={request.id} className="hover:bg-slate-50/50 transition-colors">
                      <TableCell className="py-6">
                        <div className="flex flex-col">
                          <span className="font-black text-slate-900">{request.productName}</span>
                          <span className="text-[10px] text-slate-400">بتاريخ: {request.createdAt?.toDate()?.toLocaleDateString('ar-SA')}</span>
                        </div>
                      </TableCell>
                      <TableCell className="font-bold text-slate-500">{request.projectCode}</TableCell>
                      <TableCell className="font-bold text-blue-600">{request.quantity}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn(
                          "gap-1",
                          request.status === 'Pending' && "bg-amber-50 text-amber-700 border-amber-200",
                          request.status === 'Approved' && "bg-emerald-50 text-emerald-700 border-emerald-200",
                          request.status === 'ForwardedToProcurement' && "bg-orange-50 text-orange-700 border-orange-200"
                        )}>
                          {request.status === 'Pending' && <Clock className="w-3 h-3" />}
                          {request.status === 'Approved' && <CheckCircle2 className="w-3 h-3" />}
                          {request.status === 'ForwardedToProcurement' && <ShoppingBag className="w-3 h-3" />}
                          {request.status === 'Pending' ? "قيد المراجعة" : request.status === 'Approved' ? "تم الاعتماد" : "حول للمشتريات"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-2">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="rounded-xl h-9 gap-2 text-slate-500 hover:bg-slate-100"
                            onClick={() => setSelectedRequestId(request.id)}
                          >
                            <MessageSquare className="w-4 h-4" /> ملاحظات
                          </Button>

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

        {/* Mobile View */}
        <div className="md:hidden space-y-4">
          {isLoading ? (
            <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>
          ) : requests?.length === 0 ? (
            <div className="text-center p-12 text-slate-400">لا توجد طلبات</div>
          ) : [...(requests || [])].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).map(request => (
            <Card key={request.id} className="rounded-2xl border-none shadow-sm">
              <CardContent className="p-5">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex flex-col">
                    <span className="font-bold text-slate-900">{request.productName}</span>
                    <span className="text-[10px] text-slate-400">مشروع: {request.projectCode}</span>
                  </div>
                  <Badge variant="outline" className={cn(
                    "text-[10px]",
                    request.status === 'Pending' && "bg-amber-50 text-amber-700 border-amber-100",
                    request.status === 'Approved' && "bg-emerald-50 text-emerald-700 border-emerald-100"
                  )}>
                    {request.status === 'Pending' ? "معلق" : "مقبول"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-blue-600">{request.quantity} وحدة</span>
                  <div className="flex gap-2">
                    <Button 
                      variant="ghost" 
                      size="icon" 
                      className="rounded-xl"
                      onClick={() => setSelectedRequestId(request.id)}
                    >
                      <MessageSquare className="w-4 h-4 text-slate-400" />
                    </Button>
                    {request.status === 'Pending' && isAdmin && (
                      <>
                        <Button size="sm" className="bg-emerald-600 h-9 rounded-xl text-xs" onClick={() => handleApprove(request)}>موافقة</Button>
                        <Button size="sm" variant="outline" className="text-orange-600 border-orange-200 h-9 rounded-xl text-xs" onClick={() => handleForwardToProcurement(request)}>شراء</Button>
                      </>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Comments Dialog */}
      <Dialog open={!!selectedRequestId} onOpenChange={(open) => !open && setSelectedRequestId(null)}>
        <DialogContent className="w-[95vw] max-w-[500px] rounded-3xl p-0 overflow-hidden" dir="rtl">
          <DialogHeader className="p-6 pb-0 sr-only">
            <DialogTitle>تعليقات الطلب</DialogTitle>
            <DialogDescription>متابعة الملاحظات على طلب الصرف</DialogDescription>
          </DialogHeader>
          {selectedRequestId && <RequestComments requestId={selectedRequestId} />}
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
