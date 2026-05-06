
'use client';

import React, { useState } from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  Hammer, 
  Plus, 
  User, 
  Clock, 
  CheckCircle2, 
  RotateCcw,
  Loader2,
  AlertCircle
} from 'lucide-react';
import { 
  useFirestore, 
  useCollection, 
  useMemoFirebase,
  useUser,
  addDocumentNonBlocking,
  updateDocumentNonBlocking
} from '@/firebase';
import { collection, doc, serverTimestamp } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
} from '@/components/ui/dialog';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useToast } from '@/hooks/use-toast';
import { cn } from '@/lib/utils';

export default function CustodyPage() {
  const firestore = useFirestore();
  const { user } = useUser();
  const { toast } = useToast();
  const isAdmin = !!user && !user.isAnonymous;

  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [toolName, setToolName] = useState('');
  const [engineerName, setEngineerName] = useState('');

  const custodyQuery = useMemoFirebase(() => collection(firestore, 'tools_custody'), [firestore]);
  const { data: custodyList, isLoading } = useCollection(custodyQuery);

  const handleAddCustody = () => {
    if (!toolName || !engineerName) {
      toast({ title: "خطأ", description: "يرجى ملء جميع البيانات", variant: "destructive" });
      return;
    }

    addDocumentNonBlocking(collection(firestore, 'tools_custody'), {
      toolName,
      engineerName,
      status: 'Received',
      receivedAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    toast({ title: "تم التسجيل", description: "تم تسجيل العهدة بنجاح" });
    setIsAddDialogOpen(false);
    setToolName('');
    setEngineerName('');
  };

  const handleReturnTool = (custodyId: string) => {
    if (!isAdmin) return;
    updateDocumentNonBlocking(doc(firestore, 'tools_custody', custodyId), {
      status: 'Returned',
      returnedAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });
    toast({ title: "تم الاستلام", description: "تم رد العهدة بنجاح" });
  };

  return (
    <AppLayout>
      <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500">
        <header className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-4 text-right w-full md:w-auto">
            <div className="bg-slate-900 text-white p-3 rounded-2xl shadow-xl">
              <Hammer className="w-8 h-8" />
            </div>
            <div>
              <h1 className="text-3xl font-black text-slate-900">عهدة الأدوات</h1>
              <p className="text-slate-500 font-medium">متابعة المعدات المسلمة للمهندسين في المواقع</p>
            </div>
          </div>
          
          {isAdmin && (
            <Button onClick={() => setIsAddDialogOpen(true)} className="gap-2 h-12 px-6 rounded-2xl shadow-lg bg-primary hover:bg-primary/90 transition-all w-full md:w-auto">
              <Plus className="w-5 h-5" /> تسجيل عهدة جديدة
            </Button>
          )}
        </header>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          <Card className="border-none shadow-sm rounded-3xl bg-blue-50/50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <Badge className="bg-blue-100 text-blue-700 hover:bg-blue-100 border-none">إجمالي العُهد</Badge>
                <Hammer className="w-4 h-4 text-blue-500" />
              </div>
              <p className="text-3xl font-black text-slate-900">{custodyList?.length || 0}</p>
            </CardContent>
          </Card>
          <Card className="border-none shadow-sm rounded-3xl bg-amber-50/50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <Badge className="bg-amber-100 text-amber-700 hover:bg-amber-100 border-none">قيد الاستخدام</Badge>
                <Clock className="w-4 h-4 text-amber-500" />
              </div>
              <p className="text-3xl font-black text-slate-900">{custodyList?.filter(c => c.status === 'Received').length || 0}</p>
            </CardContent>
          </Card>
          <Card className="border-none shadow-sm rounded-3xl bg-emerald-50/50">
            <CardContent className="p-6">
              <div className="flex items-center justify-between mb-2">
                <Badge className="bg-emerald-100 text-emerald-700 hover:bg-emerald-100 border-none">تم ردها</Badge>
                <CheckCircle2 className="w-4 h-4 text-emerald-500" />
              </div>
              <p className="text-3xl font-black text-slate-900">{custodyList?.filter(c => c.status === 'Returned').length || 0}</p>
            </CardContent>
          </Card>
        </div>

        {/* Desktop View */}
        <div className="hidden md:block">
          <Card className="rounded-3xl border-none shadow-xl overflow-hidden bg-white">
            <CardHeader className="bg-slate-50 border-b p-8">
              <CardTitle className="text-xl font-bold flex items-center gap-2">
                <Hammer className="w-6 h-6 text-primary" /> قائمة العُهد الحالية
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <Table>
                <TableHeader className="bg-slate-50/50">
                  <TableRow>
                    <TableHead className="text-right font-bold py-6">اسم الأداة</TableHead>
                    <TableHead className="text-right font-bold">المهندس المستلم</TableHead>
                    <TableHead className="text-right font-bold">تاريخ الاستلام</TableHead>
                    <TableHead className="text-right font-bold">الحالة</TableHead>
                    <TableHead className="text-center font-bold">الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isLoading ? (
                    <TableRow><TableCell colSpan={5} className="h-64 text-center"><Loader2 className="w-10 h-10 animate-spin mx-auto opacity-20" /></TableCell></TableRow>
                  ) : custodyList?.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="h-64 text-center text-slate-400">لا توجد سجلات عُهد حالياً</TableCell></TableRow>
                  ) : [...(custodyList || [])].sort((a, b) => (b.receivedAt?.seconds || 0) - (a.receivedAt?.seconds || 0)).map(custody => (
                    <TableRow key={custody.id} className="hover:bg-slate-50/50 transition-colors">
                      <TableCell className="py-6 font-black text-slate-900">{custody.toolName}</TableCell>
                      <TableCell className="font-bold text-slate-600 flex items-center gap-2">
                        <User className="w-4 h-4 text-slate-400" /> {custody.engineerName}
                      </TableCell>
                      <TableCell className="text-slate-400 text-xs font-bold">
                        {custody.receivedAt?.toDate()?.toLocaleDateString('ar-SA')}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn(
                          "gap-1",
                          custody.status === 'Received' ? "bg-amber-50 text-amber-700 border-amber-200" : "bg-emerald-50 text-emerald-700 border-emerald-200"
                        )}>
                          {custody.status === 'Received' ? <Clock className="w-3 h-3" /> : <CheckCircle2 className="w-3 h-3" />}
                          {custody.status === 'Received' ? "مستلمة" : "تم الرد"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-center">
                        {custody.status === 'Received' && isAdmin ? (
                          <Button 
                            size="sm" 
                            className="bg-emerald-600 hover:bg-emerald-700 rounded-xl px-4 font-bold gap-2"
                            onClick={() => handleReturnTool(custody.id)}
                          >
                            <RotateCcw className="w-4 h-4" /> تأكيد الرد
                          </Button>
                        ) : custody.status === 'Returned' ? (
                          <span className="text-xs text-emerald-500 font-bold">مكتملة</span>
                        ) : (
                          <span className="text-xs text-slate-400 italic">للعرض فقط</span>
                        )}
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
          ) : custodyList?.length === 0 ? (
            <div className="text-center p-12 text-slate-400">لا توجد عُهد مسجلة</div>
          ) : [...(custodyList || [])].sort((a, b) => (b.receivedAt?.seconds || 0) - (a.receivedAt?.seconds || 0)).map(custody => (
            <Card key={custody.id} className="rounded-2xl border-none shadow-sm">
              <CardContent className="p-5">
                <div className="flex justify-between items-start mb-4">
                  <div className="flex flex-col">
                    <span className="font-bold text-slate-900">{custody.toolName}</span>
                    <span className="text-xs text-slate-500">المهندس: {custody.engineerName}</span>
                  </div>
                  <Badge className={cn(
                    "text-[10px]",
                    custody.status === 'Received' ? "bg-amber-50 text-amber-700 border-amber-100" : "bg-emerald-50 text-emerald-700 border-emerald-100"
                  )}>
                    {custody.status === 'Received' ? "بالعهدة" : "تم الرد"}
                  </Badge>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-[10px] text-slate-400">
                    <Clock className="w-3 h-3" />
                    <span>{custody.receivedAt?.toDate()?.toLocaleDateString('ar-SA')}</span>
                  </div>
                  {custody.status === 'Received' && isAdmin && (
                    <Button 
                      size="sm" 
                      className="bg-emerald-600 h-9 rounded-xl text-xs"
                      onClick={() => handleReturnTool(custody.id)}
                    >
                      تأكيد الرد
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Add Custody Dialog */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="w-[95vw] max-w-[420px] rounded-3xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-xl md:text-2xl font-black">تسجيل عهدة جديدة</DialogTitle>
            <DialogDescription>أدخل بيانات الأداة والمهندس المستلم</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-1.5 text-right">
              <Label htmlFor="tool" className="font-bold">اسم الأداة / المعدة</Label>
              <Input 
                id="tool" 
                placeholder="مثال: شنيور هلتي، ميزان ليزر..." 
                className="h-12 rounded-xl"
                value={toolName}
                onChange={(e) => setToolName(e.target.value)}
              />
            </div>
            <div className="space-y-1.5 text-right">
              <Label htmlFor="engineer" className="font-bold">اسم المهندس المستلم</Label>
              <Input 
                id="engineer" 
                placeholder="أدخل اسم المهندس بالكامل" 
                className="h-12 rounded-xl"
                value={engineerName}
                onChange={(e) => setEngineerName(e.target.value)}
              />
            </div>
            <div className="bg-slate-50 p-4 rounded-2xl flex items-center gap-3 text-slate-500 text-xs">
              <AlertCircle className="w-5 h-5 text-blue-500" />
              <p>سيتم تسجيل تاريخ الاستلام تلقائياً فور الحفظ.</p>
            </div>
          </div>
          <DialogFooter>
            <Button onClick={handleAddCustody} className="bg-slate-900 w-full h-12 md:h-14 rounded-2xl text-lg font-black shadow-lg">حفظ سجل العهدة</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </AppLayout>
  );
}
