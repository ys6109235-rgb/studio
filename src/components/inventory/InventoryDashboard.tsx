"use client";

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Package, 
  LayoutGrid, 
  Search, 
  Plus, 
  Layers,
  ShieldCheck,
  Zap,
  Truck,
  Settings,
  Construction,
  Trash2,
  Loader2,
  Database,
  LogIn,
  LogOut,
  CheckCircle2,
  XCircle,
  Clock,
  ClipboardList,
  SendHorizontal,
  ShoppingBag,
  ExternalLink,
  Menu,
  Home,
  Activity
} from 'lucide-react';
import { 
  useFirestore, 
  useCollection, 
  useMemoFirebase,
  useAuth,
  useUser,
  updateDocumentNonBlocking,
  deleteDocumentNonBlocking,
  setDocumentNonBlocking,
  addDocumentNonBlocking,
  initiateAnonymousSignIn
} from '@/firebase';
import { collection, doc, collectionGroup, serverTimestamp } from 'firebase/firestore';
import { signOut } from 'firebase/auth';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogTrigger,
  DialogFooter,
  DialogClose,
  DialogDescription
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { 
  Select, 
  SelectContent, 
  SelectItem, 
  SelectTrigger, 
  SelectValue 
} from '@/components/ui/select';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Sheet, SheetContent, SheetTrigger, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import Link from 'next/link';

const categoryIcons: Record<string, React.ReactNode> = {
  Construction: <Construction className="w-5 h-5" />,
  Truck: <Truck className="w-5 h-5" />,
  Zap: <Zap className="w-5 h-5" />,
  ShieldCheck: <ShieldCheck className="w-5 h-5" />,
  Settings: <Settings className="w-5 h-5" />,
  Folder: <Package className="w-5 h-5" />,
};

const UNITS = [
  { id: 'طن', name: 'طن' },
  { id: 'متر', name: 'متر' },
  { id: 'سيخ', name: 'سيخ' },
  { id: 'حبة', name: 'حبة' },
  { id: 'كيس', name: 'كيس' },
];

const LOW_STOCK_THRESHOLD = 10;

export function InventoryDashboard() {
  const firestore = useFirestore();
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  const router = useRouter();
  
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isRequestDialogOpen, setIsRequestDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('inventory');

  // Form States
  const [newProdName, setNewProdName] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdQty, setNewProdQty] = useState(100);
  const [newProdUnit, setNewProdUnit] = useState('طن');
  const [formCategoryId, setFormCategoryId] = useState<string>('');

  // Request States
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [requestQty, setRequestQty] = useState(1);
  const [projectCode, setProjectCode] = useState('');

  useEffect(() => {
    if (!isUserLoading && !user) {
      initiateAnonymousSignIn(auth);
    }
  }, [user, isUserLoading, auth]);

  const isAdmin = !!user && !user.isAnonymous;

  const categoriesQuery = useMemoFirebase(() => collection(firestore, 'categories'), [firestore]);
  const { data: categories } = useCollection(categoriesQuery);

  const productsQuery = useMemoFirebase(() => {
    if (!activeCategoryId) return collectionGroup(firestore, 'products');
    return collection(firestore, 'categories', activeCategoryId, 'products');
  }, [firestore, activeCategoryId]);
  const { data: products, isLoading: isProdsLoading } = useCollection(productsQuery);

  const requestsQuery = useMemoFirebase(() => collection(firestore, 'requests'), [firestore]);
  const { data: requests, isLoading: isRequestsLoading } = useCollection(requestsQuery);

  const filteredProducts = products?.filter(p => 
    p.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
    p.description?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || [];

  const stats = {
    totalProducts: products?.length || 0,
    pendingRequests: requests?.filter(r => r.status === 'Pending').length || 0
  };

  const handleAddProduct = () => {
    if (!isAdmin) return;
    if (!newProdName || !formCategoryId) {
      toast({ title: "خطأ", description: "يرجى ملء البيانات المطلوبة", variant: "destructive" });
      return;
    }
    const prodId = Math.random().toString(36).substring(7);
    const productRef = doc(firestore, 'categories', formCategoryId, 'products', prodId);
    setDocumentNonBlocking(productRef, {
      id: prodId,
      name: newProdName,
      description: newProdDesc,
      quantity: Number(newProdQty),
      unitOfMeasure: newProdUnit,
      categoryId: formCategoryId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }, { merge: true });
    toast({ title: "تم الإضافة", description: "تم إضافة الصنف بنجاح" });
    setIsAddDialogOpen(false);
  };

  const handleApproveRequest = (request: any) => {
    if (!isAdmin) return;
    const product = products?.find(p => p.id === request.productId);
    if (product && Number(product.quantity) < Number(request.quantity)) {
      toast({ title: "نقص مخزون", description: "الكمية المتاحة غير كافية", variant: "destructive" });
      return;
    }
    updateDocumentNonBlocking(doc(firestore, 'requests', request.id), { status: 'Approved', updatedAt: serverTimestamp() });
    if (product) {
      updateDocumentNonBlocking(doc(firestore, 'categories', request.categoryId, 'products', request.productId), {
        quantity: Math.max(0, (Number(product.quantity) || 0) - Number(request.quantity)),
        updatedAt: serverTimestamp()
      });
    }
    toast({ title: "تمت الموافقة", description: "تم اعتماد الطلب وخصم الكمية" });
  };

  const SidebarContent = () => (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100 p-6">
      <div className="flex items-center gap-3 mb-10">
        <div className="bg-primary text-white p-2 rounded-xl shadow-lg">
          <Layers className="w-6 h-6" />
        </div>
        <h1 className="text-2xl font-black tracking-tight">PartVault</h1>
      </div>

      <nav className="flex flex-col gap-2 flex-1">
        <Button variant="ghost" className="justify-start gap-3 h-12 rounded-xl hover:bg-slate-800" onClick={() => {setActiveCategoryId(null); setActiveTab('inventory');}}>
          <Home className="w-5 h-5 text-emerald-400" />
          <span className="font-bold">لوحة التحكم</span>
        </Button>

        {isAdmin && (
          <>
            <Button variant="ghost" className="justify-start gap-3 h-12 rounded-xl hover:bg-slate-800" onClick={() => setIsAddDialogOpen(true)}>
              <Plus className="w-5 h-5 text-emerald-400" />
              <span className="font-bold">إضافة صنف جديد</span>
            </Button>
            
            <Button variant="ghost" className="justify-start gap-3 h-12 rounded-xl hover:bg-slate-800" onClick={() => setActiveTab('requests')}>
              <ClipboardList className="w-5 h-5 text-blue-400" />
              <span className="font-bold">طلبات المهندسين</span>
              {stats.pendingRequests > 0 && <Badge className="mr-auto bg-red-500">{stats.pendingRequests}</Badge>}
            </Button>

            <Link href="/purchases" className="w-full">
              <Button variant="ghost" className="w-full justify-start gap-3 h-12 rounded-xl hover:bg-slate-800">
                <ShoppingBag className="w-5 h-5 text-orange-400" />
                <span className="font-bold">قائمة المشتريات</span>
              </Button>
            </Link>
          </>
        )}

        <div className="mt-6 pt-6 border-t border-slate-800">
          <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold mb-3 px-2">التصنيفات</p>
          {categories?.map(cat => (
            <Button 
              key={cat.id}
              variant="ghost" 
              className={`justify-start gap-3 h-10 rounded-xl text-xs ${activeCategoryId === cat.id ? 'bg-slate-800 text-emerald-400' : 'text-slate-400'}`}
              onClick={() => {setActiveCategoryId(cat.id); setActiveTab('inventory');}}
            >
              {categoryIcons[cat.icon] || <Package className="w-4 h-4" />}
              <span>{cat.name}</span>
            </Button>
          ))}
        </div>
      </nav>

      <div className="mt-auto pt-6 border-t border-slate-800">
        {!isAdmin ? (
          <Button variant="outline" className="w-full h-12 rounded-xl gap-2 text-white border-slate-700 bg-slate-800 hover:bg-slate-700" onClick={() => router.push('/login')}>
            <LogIn className="w-5 h-5" /> دخول المدير
          </Button>
        ) : (
          <Button variant="ghost" className="w-full h-12 rounded-xl gap-2 text-red-400 hover:bg-red-950/30" onClick={() => signOut(auth)}>
            <LogOut className="w-5 h-5" /> خروج
          </Button>
        )}
      </div>
    </div>
  );

  if (isUserLoading) return <div className="flex h-screen items-center justify-center bg-slate-950"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;

  return (
    <div className="min-h-screen bg-slate-50 flex" dir="rtl">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-72 h-screen sticky top-0 border-l border-slate-200 shadow-2xl z-40">
        <SidebarContent />
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col">
        <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-md border-b px-6 h-20 flex items-center justify-between">
          <div className="lg:hidden">
            <Sheet>
              <SheetTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-xl"><Menu className="w-6 h-6" /></Button>
              </SheetTrigger>
              <SheetContent side="right" className="p-0 w-72 border-none">
                <SheetHeader>
                  <SheetTitle className="sr-only">القائمة الجانبية</SheetTitle>
                  <SheetDescription className="sr-only">روابط التنقل في النظام</SheetDescription>
                </SheetHeader>
                <SidebarContent />
              </SheetContent>
            </Sheet>
          </div>
          
          <div className="flex-1 max-w-xl mx-4">
            <div className="relative">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <Input placeholder="البحث عن المواد أو المواقع..." className="pr-10 bg-slate-100/50 border-none rounded-2xl h-11" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>
          </div>

          <div className="flex items-center gap-3">
             <Badge variant="outline" className="hidden md:flex bg-emerald-50 text-emerald-700 border-emerald-100 h-10 px-4 rounded-xl gap-2">
               <Activity className="w-4 h-4" /> رصيد المخزن: {stats.totalProducts}
             </Badge>
             {isAdmin && <span className="text-xs font-bold text-slate-500 bg-slate-100 px-3 py-2 rounded-lg">{user?.email?.split('@')[0]}</span>}
          </div>
        </header>

        <main className="p-6 md:p-10 max-w-7xl mx-auto w-full">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full" dir="rtl">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-8">
              <div>
                <h2 className="text-3xl font-black text-slate-900">{activeTab === 'inventory' ? 'مخزون المواد' : 'طلبات الصرف'}</h2>
                <p className="text-slate-500">{activeCategoryId ? categories?.find(c => c.id === activeCategoryId)?.name : 'عرض كافة البيانات والمواقع'}</p>
              </div>
              <TabsList className="bg-white border rounded-2xl p-1 h-12 shadow-sm">
                <TabsTrigger value="inventory" className="rounded-xl px-8 data-[state=active]:bg-slate-900 data-[state=active]:text-white">المخزن</TabsTrigger>
                <TabsTrigger value="requests" className="rounded-xl px-8 data-[state=active]:bg-slate-900 data-[state=active]:text-white">الطلبات</TabsTrigger>
              </TabsList>
            </div>

            <TabsContent value="inventory" className="m-0 animate-in fade-in slide-in-from-bottom-2">
              <Card className="rounded-3xl border-none shadow-xl overflow-hidden bg-white">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow>
                      <TableHead className="text-right font-bold text-slate-700 py-6">اسم المادة</TableHead>
                      <TableHead className="text-right font-bold text-slate-700">التصنيف</TableHead>
                      <TableHead className="text-right font-bold text-slate-700">الكمية</TableHead>
                      <TableHead className="text-center font-bold text-slate-700">الإجراءات</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isProdsLoading ? <TableRow><TableCell colSpan={4} className="h-64 text-center"><Loader2 className="w-10 h-10 animate-spin mx-auto opacity-20" /></TableCell></TableRow>
                    : filteredProducts.length === 0 ? <TableRow><TableCell colSpan={4} className="h-64 text-center text-slate-400">لا توجد أصناف تطابق بحثك</TableCell></TableRow>
                    : filteredProducts.map(product => (
                      <TableRow key={product.id} className="hover:bg-slate-50/50 transition-colors group">
                        <TableCell className="py-6">
                          <div className="flex flex-col"><span className="font-bold text-slate-900">{product.name}</span><span className="text-[11px] text-slate-400">{product.description || "لا يوجد وصف"}</span></div>
                        </TableCell>
                        <TableCell><Badge variant="secondary" className="bg-slate-100 text-slate-600 border-none">{categories?.find(c => c.id === product.categoryId)?.name || "عام"}</Badge></TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className={`text-xl font-black ${Number(product.quantity) <= LOW_STOCK_THRESHOLD ? 'text-red-600' : 'text-slate-900'}`}>{product.quantity}</span>
                            <span className="text-xs text-slate-400 font-bold">{product.unitOfMeasure}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-center gap-2">
                            <Button onClick={() => {setSelectedProduct(product); setIsRequestDialogOpen(true);}} variant="outline" size="sm" className="bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-600 hover:text-white rounded-xl gap-2 font-bold px-4 h-9">
                              <SendHorizontal className="w-4 h-4" /> طلب صرف
                            </Button>
                            {isAdmin && (
                              <Button variant="ghost" size="sm" className="text-red-400 opacity-0 group-hover:opacity-100 hover:bg-red-50 rounded-xl" onClick={() => deleteDocumentNonBlocking(doc(firestore, 'categories', product.categoryId, 'products', product.id))}><Trash2 className="w-4 h-4" /></Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>

            <TabsContent value="requests" className="m-0 animate-in fade-in slide-in-from-bottom-2">
              <Card className="rounded-3xl border-none shadow-xl overflow-hidden bg-white">
                <Table>
                  <TableHeader className="bg-slate-50">
                    <TableRow>
                      <TableHead className="text-right font-bold text-slate-700 py-6">المادة</TableHead>
                      <TableHead className="text-right font-bold text-slate-700">الكمية</TableHead>
                      <TableHead className="text-right font-bold text-slate-700">الحالة</TableHead>
                      {isAdmin && <TableHead className="text-center font-bold text-slate-700">الإجراء</TableHead>}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {isRequestsLoading ? <TableRow><TableCell colSpan={5} className="h-64 text-center"><Loader2 className="w-10 h-10 animate-spin mx-auto opacity-20" /></TableCell></TableRow>
                    : requests?.length === 0 ? <TableRow><TableCell colSpan={5} className="h-64 text-center text-slate-400">لا توجد طلبات صرف حالياً</TableCell></TableRow>
                    : [...(requests || [])].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).map(request => (
                      <TableRow key={request.id}>
                        <TableCell className="py-6 font-bold">{request.productName}</TableCell>
                        <TableCell className="font-bold text-blue-600">{request.quantity}</TableCell>
                        <TableCell>
                          {request.status === 'Pending' && <Badge className="bg-amber-50 text-amber-700 border-amber-200 gap-1"><Clock className="w-3 h-3" /> قيد المراجعة</Badge>}
                          {request.status === 'Approved' && <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 gap-1"><CheckCircle2 className="w-3 h-3" /> تم الاعتماد</Badge>}
                          {request.status === 'Rejected' && <Badge className="bg-red-50 text-red-700 border-red-200 gap-1"><XCircle className="w-3 h-3" /> مرفوض</Badge>}
                          {request.status === 'ForwardedToProcurement' && <Badge className="bg-orange-50 text-orange-700 border-orange-200 gap-1"><ShoppingBag className="w-3 h-3" /> حول للمشتريات</Badge>}
                        </TableCell>
                        {isAdmin && (
                          <TableCell className="text-center">
                            {request.status === 'Pending' ? (
                              <div className="flex items-center justify-center gap-2">
                                <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 rounded-xl px-4" onClick={() => handleApproveRequest(request)}>موافقة</Button>
                                <Button size="sm" variant="outline" className="text-orange-600 border-orange-200 rounded-xl px-4" onClick={() => {
                                  updateDocumentNonBlocking(doc(firestore, 'requests', request.id), { status: 'ForwardedToProcurement', updatedAt: serverTimestamp() });
                                  addDocumentNonBlocking(collection(firestore, 'purchase_requests'), { productName: request.productName, quantity: Number(request.quantity), status: 'Pending', requestId: request.id, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
                                  toast({ title: "تم التحويل للمشتريات" });
                                }}>شراء</Button>
                              </div>
                            ) : <span className="text-xs text-slate-400 italic">تم المعالجة</span>}
                          </TableCell>
                        )}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </Card>
            </TabsContent>
          </Tabs>
        </main>
      </div>

      {/* Dialogs */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="sm:max-w-[500px] rounded-3xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black text-slate-900">إضافة صنف جديد</DialogTitle>
            <DialogDescription>أدخل تفاصيل الخامة لإضافتها للمخزن</DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-6">
            <div className="space-y-2"><Label className="font-bold">التصنيف</Label>
              <Select onValueChange={setFormCategoryId} value={formCategoryId}>
                <SelectTrigger className="h-12 rounded-xl"><SelectValue placeholder="اختر التصنيف الرئيسي" /></SelectTrigger>
                <SelectContent className="rounded-xl">{categories?.map(cat => <SelectItem key={cat.id} value={cat.id} className="rounded-lg">{cat.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-2"><Label className="font-bold">اسم المادة</Label><Input className="h-12 rounded-xl" value={newProdName} onChange={(e) => setNewProdName(e.target.value)} /></div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2"><Label className="font-bold">الكمية</Label><Input className="h-12 rounded-xl" type="number" value={newProdQty} onChange={(e) => setNewProdQty(Number(e.target.value))} /></div>
              <div className="space-y-2"><Label className="font-bold">الوحدة</Label>
                <Select onValueChange={setNewProdUnit} value={newProdUnit}>
                  <SelectTrigger className="h-12 rounded-xl"><SelectValue /></SelectTrigger>
                  <SelectContent className="rounded-xl">{UNITS.map(u => <SelectItem key={u.id} value={u.id} className="rounded-lg">{u.name}</SelectItem>)}</SelectContent>
                </Select>
              </div>
            </div>
          </div>
          <DialogFooter><Button onClick={handleAddProduct} className="bg-slate-900 w-full h-14 rounded-2xl text-lg font-black hover:bg-slate-800 shadow-lg">حفظ الصنف في المخزن</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isRequestDialogOpen} onOpenChange={setIsRequestDialogOpen}>
        <DialogContent className="sm:max-w-[420px] rounded-3xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black flex items-center gap-3"><SendHorizontal className="w-6 h-6 text-blue-600" /> طلب صرف مواد</DialogTitle>
            <DialogDescription>أدخل الكمية وكود المشروع لطلب الصرف</DialogDescription>
          </DialogHeader>
          <div className="grid gap-6 py-6">
            <div className="bg-blue-50 p-5 rounded-2xl border border-blue-100">
              <p className="text-xs text-blue-600 font-bold mb-1">المادة المختارة:</p>
              <p className="text-xl font-black text-slate-900">{selectedProduct?.name}</p>
              <p className="text-[11px] text-blue-400 mt-1">الرصيد المتاح: {selectedProduct?.quantity} {selectedProduct?.unitOfMeasure}</p>
            </div>
            <div className="space-y-2"><Label className="font-bold">الكمية المطلوبة</Label><Input className="h-12 rounded-xl" type="number" min="1" value={requestQty} onChange={(e) => setRequestQty(Number(e.target.value))} /></div>
            <div className="space-y-2"><Label className="font-bold">كود المشروع / اسم الموقع</Label><Input className="h-12 rounded-xl" placeholder="مثال: PRJ-2024-X" value={projectCode} onChange={(e) => setProjectCode(e.target.value)} /></div>
          </div>
          <DialogFooter><Button onClick={() => {
            if (!requestQty || !projectCode) return;
            addDocumentNonBlocking(collection(firestore, 'requests'), { productId: selectedProduct.id, productName: selectedProduct.name, categoryId: selectedProduct.categoryId, quantity: Number(requestQty), projectCode, status: 'Pending', createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
            toast({ title: "تم إرسال الطلب بنجاح" });
            setIsRequestDialogOpen(false);
          }} className="bg-blue-600 hover:bg-blue-700 w-full h-14 rounded-2xl text-lg font-black shadow-lg">إرسال طلب الصرف</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
