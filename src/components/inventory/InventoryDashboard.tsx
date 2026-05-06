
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
  Sparkles,
  Loader2,
  MapPin,
  Activity,
  Info,
  Database,
  ArrowUpDown,
  AlertTriangle,
  LogIn,
  LogOut,
  User,
  CheckCircle2,
  XCircle,
  Clock,
  ClipboardList,
  SendHorizontal,
  ShoppingBag,
  ExternalLink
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
  DialogClose
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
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
import Link from 'next/link';

const categoryIcons: Record<string, React.ReactNode> = {
  Construction: <Construction className="w-5 h-5" />,
  Truck: <Truck className="w-5 h-5" />,
  Zap: <Zap className="w-5 h-5" />,
  ShieldCheck: <ShieldCheck className="w-5 h-5" />,
  Settings: <Settings className="w-5 h-5" />,
  Folder: <Package className="w-5 h-5" />,
};

const LOCATIONS = [
  { id: 'loc-main', name: 'المخزن المركزي', type: 'warehouse' },
  { id: 'loc-site-a', name: 'موقع البرج السكني', type: 'site' },
  { id: 'loc-site-b', name: 'موقع مجمع المكاتب', type: 'site' },
  { id: 'loc-site-c', name: 'موقع البنية التحتية', type: 'site' },
];

const UNITS = [
  { id: 'طن', name: 'طن' },
  { id: 'متر', name: 'متر' },
  { id: 'سيخ', name: 'سيخ' },
  { id: 'حبة', name: 'حبة' },
  { id: 'كيس', name: 'كيس' },
];

const DEFAULT_CATEGORIES = [
  { id: 'cat-base', name: 'مواد بناء أساسية', icon: 'Construction', description: 'الأسمنت، الحديد، الطوب والخرسانة' },
  { id: 'cat-equip', name: 'معدات ثقيلة', icon: 'Truck', description: 'الرافعات، الجرافات والمولدات' },
  { id: 'cat-elec', name: 'أدوات كهربائية', icon: 'Zap', description: 'الكابلات، المحولات والتمديدات' },
  { id: 'cat-parts', name: 'قطع غيار', icon: 'Settings', description: 'قطع غيار المعدات والآلات الميكانيكية' },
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

  // Form States
  const [newProdName, setNewProdName] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdQty, setNewProdQty] = useState(100);
  const [newProdUnit, setNewProdUnit] = useState('طن');
  const [newProdLocation, setNewProdLocation] = useState('loc-main');
  const [formCategoryId, setFormCategoryId] = useState<string>('');

  // Request States
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [requestQty, setRequestQty] = useState(1);
  const [projectCode, setProjectCode] = useState('');

  // تفعيل تسجيل الدخول المجهول تلقائياً لضمان وجود جلسة
  useEffect(() => {
    if (!isUserLoading && !user) {
      initiateAnonymousSignIn(auth);
    }
  }, [user, isUserLoading, auth]);

  const isAdmin = !!user && !user.isAnonymous;

  const categoriesQuery = useMemoFirebase(() => {
    return collection(firestore, 'categories');
  }, [firestore]);
  const { data: categories, isLoading: isCatsLoading } = useCollection(categoriesQuery);

  const productsQuery = useMemoFirebase(() => {
    if (!activeCategoryId) return collectionGroup(firestore, 'products');
    return collection(firestore, 'categories', activeCategoryId, 'products');
  }, [firestore, activeCategoryId]);
  const { data: products, isLoading: isProdsLoading } = useCollection(productsQuery);

  const requestsQuery = useMemoFirebase(() => {
    return collection(firestore, 'requests');
  }, [firestore]);
  const { data: requests, isLoading: isRequestsLoading } = useCollection(requestsQuery);

  const filteredProducts = products?.filter(p => {
    const nameMatch = p.name?.toLowerCase().includes(searchTerm.toLowerCase());
    const descMatch = p.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const locMatch = (LOCATIONS.find(l => l.id === p.projectLocation)?.name || "").toLowerCase().includes(searchTerm.toLowerCase());
    return nameMatch || descMatch || locMatch;
  }) || [];

  const stats = {
    totalItems: products?.reduce((acc, p) => acc + (Number(p.quantity) || 0), 0) || 0,
    totalProducts: products?.length || 0,
    lowStock: products?.filter(p => (Number(p.quantity) || 0) <= LOW_STOCK_THRESHOLD).length || 0,
    pendingRequests: requests?.filter(r => r.status === 'Pending').length || 0
  };

  const handleAddProduct = () => {
    if (!isAdmin) {
      toast({ title: "صلاحيات محدودة", description: "يجب تسجيل الدخول كمدير لإضافة أصناف", variant: "destructive" });
      return;
    }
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
      projectLocation: newProdLocation,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }, { merge: true });
    toast({ title: "تم الإضافة", description: "تم إضافة الصنف بنجاح" });
    setIsAddDialogOpen(false);
  };

  const handleOpenRequest = (product: any) => {
    setSelectedProduct(product);
    setIsRequestDialogOpen(true);
  };

  const handleSubmitRequest = () => {
    if (!selectedProduct || !requestQty || !projectCode) {
      toast({ title: "خطأ", description: "يرجى إكمال بيانات الطلب", variant: "destructive" });
      return;
    }
    
    const requestsRef = collection(firestore, 'requests');
    addDocumentNonBlocking(requestsRef, {
      productId: selectedProduct.id,
      productName: selectedProduct.name,
      categoryId: selectedProduct.categoryId,
      quantity: Number(requestQty),
      projectCode: projectCode,
      status: 'Pending',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    toast({ title: "تم إرسال الطلب", description: "طلبك قيد المراجعة الآن من قبل أمين المخزن" });
    setIsRequestDialogOpen(false);
    setRequestQty(1);
    setProjectCode('');
  };

  const handleApproveRequest = (request: any) => {
    if (!isAdmin) return;
    
    const product = products?.find(p => p.id === request.productId);
    if (product && Number(product.quantity) < Number(request.quantity)) {
      toast({ 
        title: "نقص مخزون", 
        description: "الكمية المتاحة غير كافية، يرجى تحويل الطلب للمشتريات", 
        variant: "destructive" 
      });
      return;
    }

    const requestRef = doc(firestore, 'requests', request.id);
    updateDocumentNonBlocking(requestRef, {
      status: 'Approved',
      updatedAt: serverTimestamp()
    });

    const productRef = doc(firestore, 'categories', request.categoryId, 'products', request.productId);
    if (product) {
      updateDocumentNonBlocking(productRef, {
        quantity: Math.max(0, (Number(product.quantity) || 0) - Number(request.quantity)),
        updatedAt: serverTimestamp()
      });
    }

    toast({ title: "تمت الموافقة", description: "تم اعتماد الطلب وخصم الكمية من المخزون" });
  };

  const handleRejectRequest = (request: any) => {
    if (!isAdmin) return;
    const requestRef = doc(firestore, 'requests', request.id);
    updateDocumentNonBlocking(requestRef, {
      status: 'Rejected',
      updatedAt: serverTimestamp()
    });
    toast({ title: "تم الرفض", description: "تم رفض طلب الصرف", variant: "destructive" });
  };

  const handleForwardToProcurement = (request: any) => {
    if (!isAdmin) return;
    
    // 1. تحديث حالة الطلب الأصلي
    const requestRef = doc(firestore, 'requests', request.id);
    updateDocumentNonBlocking(requestRef, {
      status: 'ForwardedToProcurement',
      updatedAt: serverTimestamp()
    });

    // 2. إنشاء طلب شراء جديد لمسؤول المشتريات
    const purchaseRequestsRef = collection(firestore, 'purchase_requests');
    addDocumentNonBlocking(purchaseRequestsRef, {
      productName: request.productName,
      quantity: Number(request.quantity),
      status: 'Pending',
      requestId: request.id,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    });

    toast({ 
      title: "تم التحويل", 
      description: "تم تحويل الطلب لمسؤول المشتريات لتوفير الكمية الناقصة",
      variant: "default"
    });
  };

  const handleSeedData = () => {
    if (!isAdmin) return;
    DEFAULT_CATEGORIES.forEach(cat => {
      const catRef = doc(firestore, 'categories', cat.id);
      setDocumentNonBlocking(catRef, { ...cat, createdAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true });
    });
    toast({ title: "تم التهيئة", description: "تم إعداد التصنيفات الأساسية" });
  };

  if (isUserLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-background gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse font-medium">جاري المزامنة...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-foreground flex flex-col md:flex-row gap-6 p-4 md:p-8">
      {/* Sidebar */}
      <aside className="w-full md:w-72 flex flex-col gap-6">
        <div className="flex items-center gap-3 px-2">
          <div className="bg-primary text-white p-2 rounded-xl shadow-lg">
            <Layers className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-primary">PartVault</h1>
        </div>

        <nav className="flex flex-col gap-1">
          <Button 
            variant={activeCategoryId === null ? "secondary" : "ghost"} 
            className={`justify-start gap-3 h-12 rounded-xl ${activeCategoryId === null ? 'bg-white shadow-sm border-r-4 border-emerald-500' : ''}`}
            onClick={() => setActiveCategoryId(null)}
          >
            <LayoutGrid className="w-5 h-5" />
            <span>كافة الأصناف</span>
            <Badge variant="outline" className="mr-auto">{products?.length || 0}</Badge>
          </Button>
          
          {categories?.map(cat => (
            <Button 
              key={cat.id}
              variant={activeCategoryId === cat.id ? "secondary" : "ghost"} 
              className={`justify-start gap-3 h-12 rounded-xl ${activeCategoryId === cat.id ? 'bg-white shadow-sm border-r-4 border-emerald-500' : ''}`}
              onClick={() => setActiveCategoryId(cat.id)}
            >
              {categoryIcons[cat.icon] || <Package className="w-5 h-5" />}
              <span className="truncate">{cat.name}</span>
            </Button>
          ))}

          <div className="my-2 border-t pt-2">
            <Link href="/procurement">
              <Button variant="ghost" className="w-full justify-start gap-3 h-12 rounded-xl text-orange-600 hover:bg-orange-50">
                <ShoppingBag className="w-5 h-5" />
                <span>إدارة المشتريات</span>
                <ExternalLink className="w-3 h-3 mr-auto" />
              </Button>
            </Link>
          </div>
        </nav>

        <div className="mt-auto space-y-4">
          {categories?.length === 0 && isAdmin && (
            <Button variant="outline" className="w-full border-dashed gap-2" onClick={handleSeedData}>
              <Database className="w-4 h-4" /> تهيئة التصنيفات
            </Button>
          )}

          <Alert className="bg-emerald-50 border-emerald-200">
            <ClipboardList className="h-4 w-4 text-emerald-600" />
            <AlertTitle className="text-emerald-800 text-sm font-bold">ملخص الحالة</AlertTitle>
            <AlertDescription className="text-emerald-700 text-xs">
              أصناف المخزن: {stats.totalProducts}
              <br />
              طلبات معلقة: {stats.pendingRequests}
            </AlertDescription>
          </Alert>

          {!isAdmin ? (
            <Button variant="outline" className="w-full h-12 rounded-xl gap-2 text-primary font-bold" onClick={() => router.push('/login')}>
              <LogIn className="w-5 h-5" /> تسجيل دخول المدير
            </Button>
          ) : (
            <Button variant="ghost" className="w-full h-12 rounded-xl gap-2 text-destructive hover:bg-red-50" onClick={() => signOut(auth)}>
              <LogOut className="w-5 h-5" /> خروج ({user?.email?.split('@')[0]})
            </Button>
          )}
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col gap-8 min-w-0">
        <header className="flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-right w-full lg:w-auto">
            <h2 className="text-3xl font-extrabold text-primary">المخزون وطلبات الصرف</h2>
            <p className="text-muted-foreground">{isAdmin ? 'لوحة الإدارة والتحكم الكامل' : 'نظام العرض وطلب صرف المواد للمهندسين'}</p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-80">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="ابحث..." className="pr-10 bg-white rounded-xl" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
            </div>

            {isAdmin && (
              <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl gap-2 h-11 px-6">
                    <Plus className="w-5 h-5" /> <span className="font-bold">إضافة صنف</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[500px]" dir="rtl">
                  <DialogHeader><DialogTitle className="text-primary font-bold">إضافة صنف جديد</DialogTitle></DialogHeader>
                  <div className="grid gap-4 py-4">
                    <div className="space-y-2"><Label>التصنيف</Label>
                      <Select onValueChange={setFormCategoryId} value={formCategoryId}>
                        <SelectTrigger><SelectValue placeholder="اختر التصنيف" /></SelectTrigger>
                        <SelectContent>{categories?.map(cat => <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>)}</SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2"><Label>اسم المادة</Label>
                      <Input value={newProdName} onChange={(e) => setNewProdName(e.target.value)} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div className="space-y-2"><Label>الكمية</Label>
                        <Input type="number" value={newProdQty} onChange={(e) => setNewProdQty(Number(e.target.value))} />
                      </div>
                      <div className="space-y-2"><Label>الوحدة</Label>
                        <Select onValueChange={setNewProdUnit} value={newProdUnit}>
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>{UNITS.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent>
                        </Select>
                      </div>
                    </div>
                  </div>
                  <DialogFooter><Button onClick={handleAddProduct} className="bg-emerald-600 w-full h-12 rounded-xl font-bold">حفظ الصنف</Button></DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </header>

        <Tabs defaultValue="inventory" className="w-full" dir="rtl">
          <TabsList className="grid w-full grid-cols-2 max-w-md bg-white border h-12 rounded-xl p-1">
            <TabsTrigger value="inventory" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white">جدول المخزون</TabsTrigger>
            <TabsTrigger value="requests" className="rounded-lg data-[state=active]:bg-primary data-[state=active]:text-white flex gap-2">
              طلبات الصرف
              {stats.pendingRequests > 0 && <Badge className="bg-red-500 text-white p-1 min-w-[20px] h-5">{stats.pendingRequests}</Badge>}
            </TabsTrigger>
          </TabsList>

          <TabsContent value="inventory" className="mt-6">
            <div className="bg-white rounded-2xl shadow-sm border border-primary/5 overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead className="text-right font-bold text-primary">اسم الصنف</TableHead>
                    <TableHead className="text-right font-bold text-primary">التصنيف</TableHead>
                    <TableHead className="text-right font-bold text-primary">الكمية الحالية</TableHead>
                    <TableHead className="text-center font-bold text-primary">الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isProdsLoading ? (
                    <TableRow><TableCell colSpan={4} className="h-48 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto opacity-20" /></TableCell></TableRow>
                  ) : filteredProducts.length === 0 ? (
                    <TableRow><TableCell colSpan={4} className="h-48 text-center text-muted-foreground">لا توجد أصناف تطابق بحثك</TableCell></TableRow>
                  ) : filteredProducts.map(product => (
                    <TableRow key={product.id} className="hover:bg-slate-50 transition-colors group">
                      <TableCell className="text-right">
                        <div className="flex flex-col">
                          <span className="font-bold">{product.name}</span>
                          <span className="text-[10px] text-muted-foreground">{product.description || "لا يوجد وصف"}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-right">
                        <Badge variant="secondary" className="bg-blue-50 text-blue-700">{categories?.find(c => c.id === product.categoryId)?.name || "عام"}</Badge>
                      </TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center gap-2">
                          <span className={`text-lg font-black ${Number(product.quantity) <= LOW_STOCK_THRESHOLD ? 'text-destructive' : 'text-emerald-600'}`}>
                            {product.quantity}
                          </span>
                          <span className="text-xs text-muted-foreground">{product.unitOfMeasure}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-2">
                          <Button 
                            onClick={() => handleOpenRequest(product)}
                            variant="outline" 
                            size="sm" 
                            className="bg-blue-50 text-blue-600 border-blue-100 hover:bg-blue-100 gap-1.5 font-bold"
                          >
                            <SendHorizontal className="w-4 h-4" /> طلب صرف
                          </Button>
                          {isAdmin && (
                            <Button variant="ghost" size="sm" className="text-destructive opacity-0 group-hover:opacity-100" onClick={() => deleteDocumentNonBlocking(doc(firestore, 'categories', product.categoryId, 'products', product.id))}>
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>

          <TabsContent value="requests" className="mt-6">
            <div className="bg-white rounded-2xl shadow-sm border border-primary/5 overflow-hidden">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead className="text-right font-bold text-primary">المادة المطلوبة</TableHead>
                    <TableHead className="text-right font-bold text-primary">الكمية</TableHead>
                    <TableHead className="text-right font-bold text-primary">كود المشروع</TableHead>
                    <TableHead className="text-right font-bold text-primary">الحالة</TableHead>
                    {isAdmin && <TableHead className="text-center font-bold text-primary">القرار</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isRequestsLoading ? (
                    <TableRow><TableCell colSpan={5} className="h-48 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto opacity-20" /></TableCell></TableRow>
                  ) : requests?.length === 0 ? (
                    <TableRow><TableCell colSpan={5} className="h-48 text-center text-muted-foreground">لا توجد طلبات صرف حالياً</TableCell></TableRow>
                  ) : [...(requests || [])].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).map(request => (
                    <TableRow key={request.id}>
                      <TableCell className="text-right font-bold">{request.productName}</TableCell>
                      <TableCell className="text-right font-bold text-blue-600">{request.quantity}</TableCell>
                      <TableCell className="text-right"><Badge variant="outline">{request.projectCode}</Badge></TableCell>
                      <TableCell className="text-right">
                        <div className="flex items-center gap-1.5">
                          {request.status === 'Pending' && <Badge className="bg-amber-100 text-amber-700 gap-1"><Clock className="w-3 h-3" /> قيد المراجعة</Badge>}
                          {request.status === 'Approved' && <Badge className="bg-emerald-100 text-emerald-700 gap-1"><CheckCircle2 className="w-3 h-3" /> تم الاعتماد</Badge>}
                          {request.status === 'Rejected' && <Badge className="bg-red-100 text-red-700 gap-1"><XCircle className="w-3 h-3" /> مرفوض</Badge>}
                          {request.status === 'ForwardedToProcurement' && <Badge className="bg-orange-100 text-orange-700 gap-1"><ShoppingBag className="w-3 h-3" /> حول للمشتريات</Badge>}
                        </div>
                      </TableCell>
                      {isAdmin && (
                        <TableCell className="text-center">
                          {request.status === 'Pending' ? (
                            <div className="flex items-center justify-center gap-2">
                              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 gap-1" onClick={() => handleApproveRequest(request)}>
                                <CheckCircle2 className="w-4 h-4" /> موافقة
                              </Button>
                              <Button size="sm" variant="outline" className="text-orange-600 border-orange-200 hover:bg-orange-50 gap-1" onClick={() => handleForwardToProcurement(request)}>
                                <ShoppingBag className="w-4 h-4" /> شراء
                              </Button>
                              <Button size="sm" variant="destructive" className="gap-1" onClick={() => handleRejectRequest(request)}>
                                <XCircle className="w-4 h-4" /> رفض
                              </Button>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">تم اتخاذ قرار</span>
                          )}
                        </TableCell>
                      )}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </TabsContent>
        </Tabs>

        {/* Request Dialog */}
        <Dialog open={isRequestDialogOpen} onOpenChange={setIsRequestDialogOpen}>
          <DialogContent className="sm:max-w-[420px]" dir="rtl">
            <DialogHeader>
              <DialogTitle className="text-primary flex items-center gap-2">
                <SendHorizontal className="w-5 h-5 text-blue-600" /> طلب صرف مواد للموقع
              </DialogTitle>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="bg-blue-50 p-4 rounded-xl border border-blue-100">
                <p className="text-xs text-blue-600 font-bold mb-1">المادة المختارة:</p>
                <p className="text-lg font-black text-blue-900">{selectedProduct?.name}</p>
                <p className="text-xs text-blue-400">الرصيد الحالي بالمخزن: {selectedProduct?.quantity} {selectedProduct?.unitOfMeasure}</p>
              </div>
              <div className="space-y-2 text-right">
                <Label className="font-bold">الكمية المطلوبة</Label>
                <Input type="number" min="1" value={requestQty} onChange={(e) => setRequestQty(Number(e.target.value))} />
              </div>
              <div className="space-y-2 text-right">
                <Label className="font-bold">كود المشروع / اسم الموقع</Label>
                <Input placeholder="أدخل رقم كود المشروع الإنشائي" value={projectCode} onChange={(e) => setProjectCode(e.target.value)} />
              </div>
            </div>
            <DialogFooter className="gap-2">
              <Button onClick={handleSubmitRequest} className="bg-blue-600 hover:bg-blue-700 flex-1 h-12 rounded-xl text-lg font-bold">إرسال الطلب</Button>
              <DialogClose asChild><Button variant="outline" className="flex-1 h-12 rounded-xl">إلغاء</Button></DialogClose>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </main>
    </div>
  );
}
