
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
  ChevronLeft
} from 'lucide-react';
import { 
  useFirestore, 
  useCollection, 
  useMemoFirebase,
  useAuth,
  useUser,
  updateDocumentNonBlocking,
  deleteDocumentNonBlocking,
  setDocumentNonBlocking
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
import { generateProductExamples } from '@/ai/flows/generate-product-examples';
import { useToast } from '@/hooks/use-toast';
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";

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
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [isDialogOpen, setIsDialogOpen] = useState(false);

  // Form States
  const [newProdName, setNewProdName] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdQty, setNewProdQty] = useState(100);
  const [newProdUnit, setNewProdUnit] = useState('طن');
  const [newProdLocation, setNewProdLocation] = useState('loc-main');
  const [formCategoryId, setFormCategoryId] = useState<string>('');

  const isAdmin = !!user && !user.isAnonymous;

  useEffect(() => {
    if (isDialogOpen && activeCategoryId) {
      setFormCategoryId(activeCategoryId);
    }
  }, [isDialogOpen, activeCategoryId]);

  const categoriesQuery = useMemoFirebase(() => {
    return collection(firestore, 'categories');
  }, [firestore]);
  const { data: categories, isLoading: isCatsLoading } = useCollection(categoriesQuery);

  const productsQuery = useMemoFirebase(() => {
    if (!activeCategoryId) return collectionGroup(firestore, 'products');
    return collection(firestore, 'categories', activeCategoryId, 'products');
  }, [firestore, activeCategoryId]);
  const { data: products, isLoading: isProdsLoading } = useCollection(productsQuery);

  const filteredProducts = products?.filter(p => {
    const nameMatch = p.name?.toLowerCase().includes(searchTerm.toLowerCase());
    const descMatch = p.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const locName = LOCATIONS.find(l => l.id === p.projectLocation)?.name || "";
    const locMatch = locName.toLowerCase().includes(searchTerm.toLowerCase());
    return nameMatch || descMatch || locMatch;
  }) || [];

  const stats = {
    totalItems: products?.reduce((acc, p) => acc + (Number(p.quantity) || 0), 0) || 0,
    totalProducts: products?.length || 0,
    lowStock: products?.filter(p => (Number(p.quantity) || 0) <= LOW_STOCK_THRESHOLD).length || 0
  };

  const handleGenerateAiSuggestions = async () => {
    const selectedCategory = categories?.find(c => c.id === formCategoryId);
    if (!selectedCategory) {
      toast({ title: "تنبيه", description: "يرجى اختيار تصنيف أولاً لتوليد الاقتراحات" });
      return;
    }
    setIsAiLoading(true);
    try {
      const result = await generateProductExamples({ categoryName: selectedCategory.name });
      if (result.productExamples.length > 0) {
        setNewProdName(result.productExamples[0].name);
        setNewProdDesc(result.productExamples[0].description);
      }
    } catch (error) {
      toast({ title: "خطأ", description: "فشل في توليد الاقتراحات", variant: "destructive" });
    } finally {
      setIsAiLoading(false);
    }
  };

  const handleSeedData = () => {
    if (!isAdmin) return;
    DEFAULT_CATEGORIES.forEach(cat => {
      const catRef = doc(firestore, 'categories', cat.id);
      setDocumentNonBlocking(catRef, {
        ...cat,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      }, { merge: true });
    });
    toast({ title: "جاري التهيئة", description: "يتم الآن إعداد التصنيفات الأساسية في قاعدة البيانات." });
  };

  const handleAddProduct = () => {
    if (!isAdmin) return;
    if (!newProdName || !formCategoryId) {
      toast({ 
        title: "خطأ في البيانات", 
        description: "يرجى التأكد من إدخال اسم الصنف واختيار التصنيف الصحيح.", 
        variant: "destructive" 
      });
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

    toast({ title: "تمت العملية بنجاح", description: `تم إضافة ${newProdName} إلى المخزون.` });
    
    setNewProdName('');
    setNewProdDesc('');
    setIsDialogOpen(false);
  };

  const handleUpdateQty = (p: any, delta: number) => {
    if (!isAdmin) return;
    const productRef = doc(firestore, 'categories', p.categoryId, 'products', p.id);
    updateDocumentNonBlocking(productRef, {
      quantity: Math.max(0, (Number(p.quantity) || 0) + delta),
      updatedAt: serverTimestamp()
    });
  };

  const handleDeleteProduct = (p: any) => {
    if (!isAdmin) return;
    const productRef = doc(firestore, 'categories', p.categoryId, 'products', p.id);
    deleteDocumentNonBlocking(productRef);
    toast({ title: "تم الحذف", description: "تم حذف الصنف نهائياً من المخزن." });
  };

  const handleLogout = async () => {
    await signOut(auth);
    router.push('/');
    toast({ title: "تم تسجيل الخروج", description: "عدت الآن إلى وضع المشاهدة فقط." });
  };

  const getLocationName = (id: string) => LOCATIONS.find(l => l.id === id)?.name || "غير محدد";
  const getCategoryName = (id: string) => categories?.find(c => c.id === id)?.name || "عام";

  if (isUserLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-background gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse font-medium">جاري مزامنة المخزن...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] text-foreground flex flex-col md:flex-row gap-6 p-4 md:p-8">
      {/* Sidebar Navigation */}
      <aside className="w-full md:w-72 flex flex-col gap-6">
        <div className="flex items-center gap-3 px-2">
          <div className="bg-primary text-white p-2 rounded-xl shadow-lg">
            <Layers className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-primary">PartVault</h1>
        </div>

        {user && !user.isAnonymous && (
          <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 flex items-center gap-3">
            <div className="bg-blue-500 text-white p-2 rounded-full">
              <User className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <p className="text-xs text-blue-600 font-bold">مدير المخزن</p>
              <p className="text-[10px] text-blue-400 truncate">{user.email}</p>
            </div>
          </div>
        )}

        <nav className="flex flex-col gap-1">
          <Button 
            variant={activeCategoryId === null ? "secondary" : "ghost"} 
            className={`justify-start gap-3 h-12 rounded-xl ${activeCategoryId === null ? 'bg-white shadow-sm border-r-4 border-emerald-500 text-emerald-700' : ''}`}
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
              className={`justify-start gap-3 h-12 rounded-xl ${activeCategoryId === cat.id ? 'bg-white shadow-sm border-r-4 border-emerald-500 text-emerald-700' : ''}`}
              onClick={() => setActiveCategoryId(cat.id)}
            >
              {categoryIcons[cat.icon] || <Package className="w-5 h-5" />}
              <span className="truncate">{cat.name}</span>
            </Button>
          ))}

          {isAdmin && (!categories || categories.length === 0) && !isCatsLoading && (
            <Button variant="outline" className="mt-4 gap-2 border-dashed border-primary/30 text-primary" onClick={handleSeedData}>
              <Database className="w-4 h-4" />
              تهيئة التصنيفات الأساسية
            </Button>
          )}
        </nav>

        <div className="mt-auto space-y-4">
          {!isAdmin ? (
            <Button 
              variant="outline" 
              className="w-full h-12 rounded-xl gap-2 border-primary/20 hover:bg-primary/5 text-primary font-bold"
              onClick={() => router.push('/login')}
            >
              <LogIn className="w-5 h-5" />
              تسجيل دخول المدير
            </Button>
          ) : (
            <Button 
              variant="ghost" 
              className="w-full h-12 rounded-xl gap-2 text-destructive hover:bg-red-50"
              onClick={handleLogout}
            >
              <LogOut className="w-5 h-5" />
              خروج
            </Button>
          )}

          <Alert className="bg-emerald-50 border-emerald-200">
            <Info className="h-4 w-4 text-emerald-600" />
            <AlertTitle className="text-emerald-800 text-sm font-bold">حالة المخزن</AlertTitle>
            <AlertDescription className="text-emerald-700 text-xs">
              إجمالي الأصناف: {stats.totalProducts}
              <br />
              تحت حد الطلب: {stats.lowStock}
            </AlertDescription>
          </Alert>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col gap-8 min-w-0">
        <header className="flex flex-col lg:flex-row items-center justify-between gap-6">
          <div className="space-y-1 text-right w-full lg:w-auto">
            <h2 className="text-3xl font-extrabold text-primary">إدارة المخزون والمواد</h2>
            <p className="text-muted-foreground">
              {isAdmin ? 'تحكم كامل في المخزون والمواقع' : 'عرض لحظي لكافة المواقع الإنشائية (للمشاهدة فقط)'}
            </p>
          </div>
          
          <div className="flex flex-col sm:flex-row gap-3 w-full lg:w-auto">
            <div className="relative flex-1 sm:w-80">
              <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input 
                placeholder="ابحث بالاسم أو الموقع..." 
                className="pr-10 bg-white border-primary/10 rounded-xl"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>

            {isAdmin && (
              <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl gap-2 h-11 px-6 shadow-lg shadow-emerald-100">
                    <Plus className="w-5 h-5" />
                    <span className="font-bold">إضافة صنف جديد</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[600px]" dir="rtl">
                  <DialogHeader>
                    <DialogTitle className="text-xl text-primary flex items-center gap-2">
                      <Plus className="w-5 h-5 text-emerald-600" />
                      إضافة صنف جديد للمخزون
                    </DialogTitle>
                  </DialogHeader>
                  <div className="grid gap-5 py-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="md:col-span-2 space-y-2 text-right">
                        <Label className="font-bold">التصنيف</Label>
                        <Select onValueChange={setFormCategoryId} value={formCategoryId}>
                          <SelectTrigger className="rounded-xl">
                            <SelectValue placeholder="اختر التصنيف" />
                          </SelectTrigger>
                          <SelectContent>
                            {categories?.map(cat => (
                              <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="md:col-span-2 space-y-2 text-right">
                        <Label className="font-bold">اسم المادة</Label>
                        <Input className="rounded-xl" value={newProdName} onChange={(e) => setNewProdName(e.target.value)} placeholder="حديد سابك، أسمنت..." />
                      </div>
                      <div className="space-y-2 text-right">
                        <Label className="font-bold">الكمية</Label>
                        <Input type="number" className="rounded-xl" value={newProdQty} onChange={(e) => setNewProdQty(Number(e.target.value))} />
                      </div>
                      <div className="space-y-2 text-right">
                        <Label className="font-bold">الوحدة</Label>
                        <Select onValueChange={setNewProdUnit} value={newProdUnit}>
                          <SelectTrigger className="rounded-xl">
                            <SelectValue placeholder="اختر" />
                          </SelectTrigger>
                          <SelectContent>
                            {UNITS.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="md:col-span-2 space-y-2 text-right">
                        <Label className="font-bold">الموقع</Label>
                        <Select onValueChange={setNewProdLocation} value={newProdLocation}>
                          <SelectTrigger className="rounded-xl">
                            <SelectValue placeholder="اختر الموقع" />
                          </SelectTrigger>
                          <SelectContent>
                            {LOCATIONS.map(l => <SelectItem key={l.id} value={l.id}>{l.name}</SelectItem>)}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="md:col-span-2 space-y-2 text-right">
                        <div className="flex justify-between items-center">
                          <Button variant="link" size="sm" onClick={handleGenerateAiSuggestions} className="text-emerald-600 p-0 h-auto gap-1">
                            <Sparkles className="w-3 h-3" /> توليد وصف بالذكاء الاصطناعي
                          </Button>
                          <Label className="font-bold">الوصف التقني</Label>
                        </div>
                        <Textarea className="rounded-xl h-24" value={newProdDesc} onChange={(e) => setNewProdDesc(e.target.value)} />
                      </div>
                    </div>
                  </div>
                  <DialogFooter className="gap-3">
                    <Button onClick={handleAddProduct} className="bg-emerald-600 hover:bg-emerald-700 flex-1 h-12 rounded-xl text-lg font-bold">حفظ الصنف</Button>
                    <DialogClose asChild><Button variant="outline" className="flex-1 h-12 rounded-xl">إلغاء</Button></DialogClose>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            )}
          </div>
        </header>

        {/* Data Table View */}
        <div className="bg-white rounded-2xl shadow-sm border border-primary/5 overflow-hidden">
          <Table>
            <TableHeader className="bg-slate-50">
              <TableRow>
                <TableHead className="text-right font-bold text-primary w-[30%]">اسم الصنف</TableHead>
                <TableHead className="text-right font-bold text-primary">التصنيف</TableHead>
                <TableHead className="text-right font-bold text-primary">الموقع</TableHead>
                <TableHead className="text-right font-bold text-primary">الكمية الحالية</TableHead>
                {isAdmin && <TableHead className="text-center font-bold text-primary">إجراءات</TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {isCatsLoading || isProdsLoading ? (
                <TableRow>
                  <TableCell colSpan={isAdmin ? 5 : 4} className="h-48 text-center">
                    <Loader2 className="w-8 h-8 animate-spin mx-auto text-primary/30" />
                  </TableCell>
                </TableRow>
              ) : filteredProducts.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={isAdmin ? 5 : 4} className="h-48 text-center text-muted-foreground">
                    <Package className="w-12 h-12 mx-auto mb-3 opacity-20" />
                    لا توجد أصناف تطابق بحثك حالياً
                  </TableCell>
                </TableRow>
              ) : (
                filteredProducts.map(product => (
                  <TableRow key={product.id} className="hover:bg-slate-50 transition-colors group">
                    <TableCell className="text-right">
                      <div className="flex flex-col">
                        <span className="font-bold text-slate-800">{product.name}</span>
                        <span className="text-[10px] text-muted-foreground line-clamp-1">{product.description || "بدون وصف تقني"}</span>
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <Badge variant="secondary" className="bg-blue-50 text-blue-700 border-blue-100 font-medium">
                        {getCategoryName(product.categoryId)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center gap-1.5 text-slate-600 text-sm">
                        <MapPin className="w-3.5 h-3.5 text-emerald-500" />
                        {getLocationName(product.projectLocation)}
                      </div>
                    </TableCell>
                    <TableCell className="text-right">
                      <div className="flex items-center gap-2">
                        <span className={`text-lg font-black ${Number(product.quantity) <= LOW_STOCK_THRESHOLD ? 'text-destructive' : 'text-emerald-600'}`}>
                          {product.quantity}
                        </span>
                        <span className="text-xs text-muted-foreground">{product.unitOfMeasure}</span>
                        {Number(product.quantity) <= LOW_STOCK_THRESHOLD && (
                          <AlertTriangle className="w-4 h-4 text-destructive animate-pulse" />
                        )}
                      </div>
                    </TableCell>
                    {isAdmin && (
                      <TableCell className="text-center">
                        <div className="flex items-center justify-center gap-1">
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 w-8 p-0 text-emerald-600 hover:bg-emerald-50"
                            onClick={() => handleUpdateQty(product, 1)}
                            title="توريد +"
                          >
                            <Plus className="w-4 h-4" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 w-8 p-0 text-amber-600 hover:bg-amber-50"
                            onClick={() => handleUpdateQty(product, -1)}
                            title="صرف -"
                          >
                            <ArrowUpDown className="w-4 h-4 rotate-180" />
                          </Button>
                          <Button 
                            variant="ghost" 
                            size="sm" 
                            className="h-8 w-8 p-0 text-destructive hover:bg-red-50 opacity-0 group-hover:opacity-100 transition-opacity"
                            onClick={() => handleDeleteProduct(product)}
                            title="حذف"
                          >
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </div>

        {/* Quick Stats Banner */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card className="bg-white border-primary/5">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="bg-blue-100 p-3 rounded-2xl text-blue-600">
                <Activity className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">إجمالي الوحدات بالمخازن</p>
                <p className="text-2xl font-black text-primary">{stats.totalItems}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white border-primary/5">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="bg-emerald-100 p-3 rounded-2xl text-emerald-600">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">عدد الأصناف المسجلة</p>
                <p className="text-2xl font-black text-primary">{stats.totalProducts}</p>
              </div>
            </CardContent>
          </Card>
          <Card className="bg-white border-primary/5">
            <CardContent className="p-6 flex items-center gap-4">
              <div className="bg-red-100 p-3 rounded-2xl text-red-600">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs text-muted-foreground">أصناف تحت حد الطلب</p>
                <p className="text-2xl font-black text-destructive">{stats.lowStock}</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}

const CheckCircle2 = ({ className }: { className?: string }) => (
  <svg 
    xmlns="http://www.w3.org/2000/svg" 
    width="24" height="24" 
    viewBox="0 0 24 24" 
    fill="none" 
    stroke="currentColor" 
    strokeWidth="2" 
    strokeLinecap="round" 
    strokeLinejoin="round" 
    className={className}
  >
    <path d="M12 22c5.523 0 10-4.477 10-10S17.523 2 12 2 2 6.477 2 12s4.477 10 10 10z"/>
    <path d="m9 12 2 2 4-4"/>
  </svg>
);
