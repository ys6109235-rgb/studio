"use client";

import React, { useState, useEffect } from 'react';
import { 
  Package, 
  LayoutGrid, 
  Search, 
  Plus, 
  TrendingDown, 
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
  Database
} from 'lucide-react';
import { 
  useFirestore, 
  useCollection, 
  useMemoFirebase,
  useAuth,
  useUser,
  updateDocumentNonBlocking,
  deleteDocumentNonBlocking,
  initiateAnonymousSignIn,
  setDocumentNonBlocking
} from '@/firebase';
import { collection, doc, collectionGroup, serverTimestamp } from 'firebase/firestore';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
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
];

const DEFAULT_CATEGORIES = [
  { id: 'cat-base', name: 'مواد البناء الأساسية', icon: 'Construction', description: 'الأسمنت، الحديد، الطوب والخرسانة' },
  { id: 'cat-equip', name: 'المعدات الثقيلة', icon: 'Truck', description: 'الرافعات، الجرافات والمولدات' },
  { id: 'cat-elec', name: 'الأدوات الكهربائية', icon: 'Zap', description: 'الكابلات، المحولات والتمديدات' },
];

const LOW_STOCK_THRESHOLD = 10;

export function InventoryDashboard() {
  const firestore = useFirestore();
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<{name: string, description: string}[]>([]);

  // Form States
  const [newProdName, setNewProdName] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdQty, setNewProdQty] = useState(100);
  const [newProdLocation, setNewProdLocation] = useState('loc-main');

  // Automatic Anonymous Sign-in if not logged in
  useEffect(() => {
    if (!isUserLoading && !user) {
      initiateAnonymousSignIn(auth);
    }
  }, [user, isUserLoading, auth]);

  // Firebase Data - Categories (Only fetch when user is authenticated)
  const categoriesQuery = useMemoFirebase(() => {
    if (!user) return null;
    return collection(firestore, 'categories');
  }, [firestore, user]);
  const { data: categories, isLoading: isCatsLoading } = useCollection(categoriesQuery);

  // Firebase Data - Products (Only fetch when user is authenticated)
  const productsQuery = useMemoFirebase(() => {
    if (!user) return null;
    if (!activeCategoryId) return collectionGroup(firestore, 'products');
    return collection(firestore, 'categories', activeCategoryId, 'products');
  }, [firestore, activeCategoryId, user]);
  const { data: products, isLoading: isProdsLoading } = useCollection(productsQuery);

  const activeCategory = categories?.find(c => c.id === activeCategoryId);
  
  const filteredProducts = products?.filter(p => {
    const nameMatch = p.name?.toLowerCase().includes(searchTerm.toLowerCase());
    const descMatch = p.description?.toLowerCase().includes(searchTerm.toLowerCase());
    return nameMatch || descMatch;
  }) || [];

  const stats = {
    totalItems: products?.reduce((acc, p) => acc + (Number(p.quantity) || 0), 0) || 0,
    totalProducts: products?.length || 0,
    lowStock: products?.filter(p => (Number(p.quantity) || 0) <= LOW_STOCK_THRESHOLD).length || 0
  };

  const handleGenerateAiSuggestions = async () => {
    if (!activeCategory) {
      toast({ title: "تنبيه", description: "يرجى اختيار تصنيف أولاً لتوليد الاقتراحات" });
      return;
    }
    setIsAiLoading(true);
    try {
      const result = await generateProductExamples({ categoryName: activeCategory.name });
      setAiSuggestions(result.productExamples);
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
    if (!newProdName || !activeCategoryId) {
      toast({ title: "خطأ", description: "يرجى ملء الاسم واختيار تصنيف", variant: "destructive" });
      return;
    }
    
    const prodId = Math.random().toString(36).substring(7);
    const productRef = doc(firestore, 'categories', activeCategoryId, 'products', prodId);
    
    setDocumentNonBlocking(productRef, {
      id: prodId,
      name: newProdName,
      description: newProdDesc,
      quantity: Number(newProdQty),
      categoryId: activeCategoryId,
      projectLocation: newProdLocation,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }, { merge: true });

    toast({ title: "تم الحفظ", description: "جاري إضافة الصنف إلى قاعدة البيانات..." });
    setNewProdName('');
    setNewProdDesc('');
    setNewProdQty(100);
  };

  const handleUpdateQty = (p: any, delta: number) => {
    const productRef = doc(firestore, 'categories', p.categoryId, 'products', p.id);
    updateDocumentNonBlocking(productRef, {
      quantity: Math.max(0, (Number(p.quantity) || 0) + delta),
      updatedAt: serverTimestamp()
    });
  };

  const handleDeleteProduct = (p: any) => {
    const productRef = doc(firestore, 'categories', p.categoryId, 'products', p.id);
    deleteDocumentNonBlocking(productRef);
    toast({ title: "تم الحذف", description: "تم حذف الصنف بنجاح" });
  };

  const getLocationName = (id: string) => LOCATIONS.find(l => l.id === id)?.name || "غير محدد";

  if (isUserLoading) {
    return (
      <div className="flex flex-col items-center justify-center h-screen bg-background gap-4">
        <Loader2 className="w-10 h-10 animate-spin text-primary" />
        <p className="text-muted-foreground animate-pulse font-medium">جاري التحقق من الهوية...</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row gap-6 p-4 md:p-8 animate-fade-in">
      <aside className="w-full md:w-72 flex flex-col gap-6">
        <div className="flex items-center gap-3 px-2">
          <div className="bg-primary text-white p-2 rounded-xl shadow-lg">
            <Layers className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-primary font-headline">PartVault</h1>
        </div>

        <nav className="flex flex-col gap-1">
          <Button 
            variant={activeCategoryId === null ? "secondary" : "ghost"} 
            className={`justify-start gap-3 h-12 rounded-xl transition-all ${activeCategoryId === null ? 'bg-secondary text-primary border-r-4 border-accent shadow-sm' : ''}`}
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
              className={`justify-start gap-3 h-12 rounded-xl transition-all ${activeCategoryId === cat.id ? 'bg-secondary text-primary border-r-4 border-accent shadow-sm' : ''}`}
              onClick={() => setActiveCategoryId(cat.id)}
            >
              {categoryIcons[cat.icon] || <Package className="w-5 h-5" />}
              <span className="truncate">{cat.name}</span>
            </Button>
          ))}

          {(!categories || categories.length === 0) && !isCatsLoading && (
            <Button variant="outline" className="mt-4 gap-2 border-dashed" onClick={handleSeedData}>
              <Database className="w-4 h-4" />
              تهيئة النظام الأساسي
            </Button>
          )}
        </nav>

        <Alert className="bg-blue-50 border-blue-200 mt-auto">
          <Info className="h-4 w-4 text-blue-600" />
          <AlertTitle className="text-blue-800 text-xs font-bold">إحصائيات فورية</AlertTitle>
          <AlertDescription className="text-blue-700 text-[10px] leading-tight mt-1">
            إجمالي المخزون: {stats.totalItems} وحدة عبر {stats.totalProducts} صنفاً.
            <br />
            الأصناف المنخفضة: {stats.lowStock}
          </AlertDescription>
        </Alert>
      </aside>

      <main className="flex-1 flex flex-col gap-8 min-w-0">
        <header className="flex flex-col items-center justify-center text-center gap-6 py-4">
          <div className="space-y-2">
            <h2 className="text-3xl font-extrabold text-primary">لوحة التحكم في المخازن</h2>
            <p className="text-muted-foreground">نظام إدارة مواد التشييد والمعدات المتقدم</p>
          </div>
          
          <div className="relative w-full max-w-xl">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-5 h-5 text-muted-foreground" />
            <Input 
              placeholder="ابحث عن خامة، معدة، أو موقع..." 
              className="pr-12 h-14 bg-white border-primary/20 focus:ring-accent rounded-2xl shadow-lg text-lg"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <Dialog>
            <DialogTrigger asChild>
              <Button className="bg-emerald-600 hover:bg-emerald-700 text-white text-xl py-8 px-12 rounded-2xl shadow-2xl transition-all hover:scale-105 active:scale-95 gap-4">
                <Plus className="w-8 h-8" />
                <span className="font-bold">إضافة صنف جديد</span>
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-[600px]">
              <DialogHeader>
                <DialogTitle className="text-2xl text-primary text-right">إضافة صنف إلى المخزون</DialogTitle>
              </DialogHeader>
              <div className="space-y-6 py-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="md:col-span-2 space-y-2 text-right">
                    <Label>التصنيف (مطلوب)</Label>
                    <Select onValueChange={setActiveCategoryId} value={activeCategoryId || ''}>
                      <SelectTrigger dir="rtl">
                        <SelectValue placeholder="اختر التصنيف" />
                      </SelectTrigger>
                      <SelectContent dir="rtl">
                        {categories?.map(cat => (
                          <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="md:col-span-2 space-y-2 text-right">
                    <Label>اسم الخامة / المنتج</Label>
                    <Input className="text-right" value={newProdName} onChange={(e) => setNewProdName(e.target.value)} placeholder="مثلاً: حديد سابك، أسمنت بورتلاندي..." />
                  </div>

                  <div className="space-y-2 text-right">
                    <Label>الكمية الحالية</Label>
                    <Input type="number" className="text-right" value={newProdQty} onChange={(e) => setNewProdQty(Number(e.target.value))} />
                  </div>

                  <div className="space-y-2 text-right">
                    <Label>الموقع الحالي</Label>
                    <Select onValueChange={setNewProdLocation} value={newProdLocation}>
                      <SelectTrigger dir="rtl">
                        <SelectValue placeholder="اختر الموقع" />
                      </SelectTrigger>
                      <SelectContent dir="rtl">
                        {LOCATIONS.map(loc => (
                          <SelectItem key={loc.id} value={loc.id}>{loc.name}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="md:col-span-2 space-y-2 text-right">
                    <div className="flex justify-between items-center mb-1">
                      <Button variant="ghost" size="sm" onClick={handleGenerateAiSuggestions} disabled={isAiLoading || !activeCategoryId} className="h-8 gap-2 text-xs text-accent hover:text-accent/80">
                        {isAiLoading ? <Loader2 className="w-3 h-3 animate-spin" /> : <Sparkles className="w-3 h-3" />}
                        اقتراح وصف تقني (AI)
                      </Button>
                      <Label>الوصف الفني</Label>
                    </div>
                    <Textarea className="text-right h-32" value={newProdDesc} onChange={(e) => setNewProdDesc(e.target.value)} placeholder="أدخل المواصفات الفنية القياسية..." />
                  </div>
                </div>
              </div>
              <DialogFooter className="flex-row-reverse gap-2">
                <Button onClick={handleAddProduct} className="bg-emerald-600 hover:bg-emerald-700 text-white flex-1">حفظ البيانات</Button>
                <DialogClose asChild>
                  <Button variant="outline" className="flex-1">إلغاء</Button>
                </DialogClose>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </header>

        {isCatsLoading || isProdsLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="w-8 h-8 animate-spin text-primary/30" />
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-slide-up">
            {filteredProducts.map(product => (
              <Card key={product.id} className="group border-primary/10 hover:border-emerald-500/50 transition-all hover:shadow-2xl rounded-2xl bg-white overflow-hidden flex flex-col">
                <CardHeader className="pb-2 text-right">
                  <div className="flex justify-between items-start">
                    <Button variant="ghost" size="icon" className="h-7 w-7 text-muted-foreground opacity-0 group-hover:opacity-100" onClick={() => handleDeleteProduct(product)}>
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                    <Badge variant="outline" className="text-[10px] bg-emerald-50 text-emerald-700 border-emerald-100">
                      {categories?.find(c => c.id === product.categoryId)?.name}
                    </Badge>
                  </div>
                  <CardTitle className="text-xl font-bold mt-2">{product.name}</CardTitle>
                  <CardDescription className="line-clamp-2 text-xs mt-1 leading-relaxed text-right">
                    {product.description || "لا يوجد وصف تقني مضاف لهذا الصنف."}
                  </CardDescription>
                </CardHeader>
                
                <CardContent className="space-y-4 pt-4 border-t border-dashed mt-auto">
                  <div className="flex items-center justify-end gap-2 text-[10px] text-muted-foreground">
                    <span>{getLocationName(product.projectLocation)}</span>
                    <MapPin className="w-3 h-3 text-emerald-500" />
                  </div>

                  <div className="flex items-center justify-between p-4 bg-secondary/10 rounded-2xl border border-primary/5">
                    <Activity className={`w-6 h-6 ${Number(product.quantity) <= LOW_STOCK_THRESHOLD ? 'text-destructive' : 'text-emerald-500'}`} />
                    <div className="flex flex-col text-right">
                      <span className="text-[10px] uppercase tracking-wider text-muted-foreground">الرصيد المتاح</span>
                      <span className={`text-2xl font-black ${Number(product.quantity) <= LOW_STOCK_THRESHOLD ? 'text-destructive animate-pulse' : 'text-primary'}`}>
                        {product.quantity}
                      </span>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      className="flex-1 rounded-xl h-10 text-xs hover:bg-emerald-600 hover:text-white transition-colors"
                      onClick={() => handleUpdateQty(product, 1)}
                    >
                      توريد
                      <Plus className="w-3.5 h-3.5 mr-1.5" />
                    </Button>
                    <Button 
                      variant="outline" 
                      className="flex-1 rounded-xl h-10 text-xs hover:bg-destructive hover:text-white transition-colors"
                      onClick={() => handleUpdateQty(product, -1)}
                    >
                      صرف
                      <TrendingDown className="w-3.5 h-3.5 mr-1.5" />
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
            
            {filteredProducts.length === 0 && (
              <div className="col-span-full py-24 flex flex-col items-center justify-center text-center opacity-40">
                <Package className="w-20 h-20 mb-4 text-primary" />
                <p className="text-xl font-medium">لا توجد أصناف حالياً</p>
                <p className="text-sm">ابدأ بإضافة أول صنف لمخزنك</p>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}