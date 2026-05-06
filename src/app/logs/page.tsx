
'use client';

import React from 'react';
import { AppLayout } from '@/components/layout/AppLayout';
import { 
  History, 
  User, 
  Clock, 
  Activity,
  Loader2,
  Search
} from 'lucide-react';
import { 
  useFirestore, 
  useCollection, 
  useMemoFirebase 
} from '@/firebase';
import { collection, query, orderBy, limit } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

export default function LogsPage() {
  const firestore = useFirestore();

  const logsQuery = useMemoFirebase(() => {
    return query(collection(firestore, 'logs'), orderBy('createdAt', 'desc'), limit(100));
  }, [firestore]);
  const { data: logs, isLoading } = useCollection(logsQuery);

  return (
    <AppLayout>
      <div className="space-y-6 md:space-y-8 animate-in fade-in duration-500">
        <header className="flex items-center gap-4 text-right">
          <div className="bg-slate-900 text-white p-3 rounded-2xl shadow-xl">
            <History className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-slate-900">سجل العمليات</h1>
            <p className="text-slate-500 font-medium">مراقبة كافة النشاطات والتغييرات في النظام</p>
          </div>
        </header>

        <Card className="rounded-3xl border-none shadow-xl overflow-hidden bg-white">
          <CardHeader className="bg-slate-50 border-b p-8">
            <CardTitle className="text-xl font-bold flex items-center gap-2">
              <Activity className="w-6 h-6 text-primary" /> قائمة آخر 100 عملية
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader className="bg-slate-50/50">
                <TableRow>
                  <TableHead className="text-right font-bold py-6">المستخدم</TableHead>
                  <TableHead className="text-right font-bold">العملية</TableHead>
                  <TableHead className="text-right font-bold">التفاصيل</TableHead>
                  <TableHead className="text-right font-bold">الوقت</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoading ? (
                  <TableRow><TableCell colSpan={4} className="h-64 text-center"><Loader2 className="w-10 h-10 animate-spin mx-auto opacity-20" /></TableCell></TableRow>
                ) : logs?.length === 0 ? (
                  <TableRow><TableCell colSpan={4} className="h-64 text-center text-slate-400">لا توجد سجلات حالياً</TableCell></TableRow>
                ) : logs?.map(log => (
                  <TableRow key={log.id} className="hover:bg-slate-50/50 transition-colors">
                    <TableCell className="py-4">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-slate-400" />
                        <span className="font-bold text-slate-700">{log.userEmail}</span>
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-100">
                        {log.action}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-sm text-slate-600 font-medium">
                      {log.details}
                    </TableCell>
                    <TableCell className="text-slate-400 text-xs font-bold">
                      <div className="flex items-center gap-1">
                        <Clock className="w-3 h-3" />
                        {log.createdAt?.toDate()?.toLocaleString('ar-SA')}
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
