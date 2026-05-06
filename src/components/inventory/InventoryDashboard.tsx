
"use client";

import React, { useState } from 'react';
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
  FolderPlus,
  ArrowLeft,
  Trash2,
  Edit,
  Sparkles,
  Loader2,
  X,
  MapPin,
  User,
  Activity,
  CalendarDays,
  Scale,
  Info
} from 'lucide-react';
import { useInventory, Product, Category, Location } from '@/lib/inventory-store';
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

const LOW_STOCK_THRESHOLD = 10;

export function InventoryDashboard() {
  const { 
    categories, 
    products, 
    locations,
    addProduct, 
    deleteProduct, 
    updateProduct, 
    addCategory, 
    deleteCategory,
    isLoaded 
  } = useInventory();
  
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [isAiLoading, setIsAiLoading] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<{name: string, description: string}[]>([]);
  const { toast } = useToast();

  // Form States
  const [newProdName, setNewProdName] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdQty, setNewProdQty] = useState(0);
  const [newProdUnit, setNewProdUnit] = useState('');
  const [newProdLocation, setNewProdLocation] = useState('');
  const [newProdSupplier, setNewProdSupplier] = useState('');
  const [newProdStatus, setNewProdStatus] = useState('');
  const [newProdInspection, setNewProdInspection] = useState('');
  const [newCatName, setNewCatName] = useState('');

  if (!isLoaded) return <div className="flex items-center justify-center h-screen bg-background"><Loader2 className="w-8 h-8 animate-spin text-primary" /></div>;

  const activeCategory = categories.find(c => c.id === activeCategoryId);
  
  const filteredProducts = products.filter(p => {
    const matchesCategory = activeCategoryId ? p.categoryId === activeCategoryId : true;
    const matchesSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) || 
                          p.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const stats = {
    totalItems: products.reduce((acc, p) => acc + p.quantity, 0),
    totalProducts: products.length,
    totalCategories: categories.length,
    lowStock: products.filter(p => p.quantity <= LOW_STOCK_THRESHOLD).length
  };

  const handleGenerateAiSuggestions = async () => {
    if (!activeCategory) return;
    setIsAiLoading(true);
    try {
      const result = await generateProductExamples({ categoryName: activeCategory.name });
      setAiSuggestions(result.productExamples);
    } catch (error) {
      toast({
        title: "خطأ",
        description: "فشل في توليد اقتراحات الذكاء الاصطناعي",
        variant: "destructive"
      });
    } finally {
      setIsAiLoading(false);
    }
  };

  const resetForm = () => {
    setNewProdName('');
    setNewProdDesc('');
    setNewProdQty(0);
    setNewProdUnit('');
    setNewProdLocation('');
    setNewProdSupplier('');
    setNewProdStatus('');
    setNewProdInspection('');
  };

  const handleAddProduct = () => {
    if (!newProdName || !activeCategoryId) return;
    addProduct({
      name: newProdName,
      description: newProdDesc,
      quantity: Number(newProdQty),
      categoryId: activeCategoryId,
      unitOfMeasure: newProdUnit,
      projectLocation: newProdLocation,
      supplierName: newProdSupplier,
      equipmentStatus: newProdStatus,
      lastInspectionDate: newProdInspection
    });
    resetForm();
    toast({ title: "تمت الإضافة", description: `تمت إضافة المنتج ${newProdName} بنجاح` });
  };

  const getLocationName = (id: string) => {
    return locations.find(l => l.id === id)?.name || id || "غير محدد";
  };

  return (
    <div className="min-h-screen bg-background text-foreground flex flex-col md:flex-row gap-6 p-4 md:p-8 animate-fade-in">
      {/* Sidebar - Categories */}
      <aside className="w-full md:w-72 flex flex-col gap-6">
        <div className="flex items-center gap-3 px-2">
          <div className="bg-primary text-white p-2 rounded-xl shadow-lg">
            <Layers className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-primary font-headline">PartVault</h1>
        </div>

        <div className="space-y-4">
          <div className="flex items-center justify-between px-2">
            <h2 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">التصنيفات</h2>
            <Dialog>
              <DialogTrigger asChild>
                <Button variant="ghost" size="icon" className="h-8 w-8 text-primary hover:bg-secondary">
                  <Plus className="w-4 h-4" />
                </Button>
              </DialogTrigger>
              <DialogContent>
                <DialogHeader>
                  <DialogTitle>إضافة تصنيف جديد</DialogTitle>
                </DialogHeader>
                <div className="space-y-4 py-4">
                  <div className="space-y-2">
                    <Label htmlFor="catName">اسم التصنيف</Label>
                    <Input id="catName" value={newCatName} onChange={(e) => setNewCatName(e.target.value)} placeholder="مثلاً: أدوات السباكة" />
                  </div>
                </div>
                <DialogFooter>
                  <Button onClick={() => { if(newCatName) { addCategory(newCatName); setNewCatName(''); } }} className="bg-accent text-accent-foreground">إضافة</Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
          
          <nav className="flex flex-col gap-1">
            <Button 
              variant={activeCategoryId === null ? "secondary" : "ghost"} 
              className={`justify-start gap-3 h-12 rounded-xl transition-all ${activeCategoryId === null ? 'bg-secondary text-primary border-r-4 border-accent shadow-sm' : 'hover:bg-secondary/50'}`}
              onClick={() => setActiveCategoryId(null)}
            >
              <LayoutGrid className="w-5 h-5" />
              <span>الكل</span>
              <Badge variant="outline" className="mr-auto">{products.length}</Badge>
            </Button>
            
            {categories.map(cat => (
              <div key={cat.id} className="group relative">
                <Button 
                  variant={activeCategoryId === cat.id ? "secondary" : "ghost"} 
                  className={`w-full justify-start gap-3 h-12 rounded-xl transition-all ${activeCategoryId === cat.id ? 'bg-secondary text-primary border-r-4 border-accent shadow-sm' : 'hover:bg-secondary/50'}`}
                  onClick={() => setActiveCategoryId(cat.id)}
                >
                  {categoryIcons[cat.icon] || <Package className="w-5 h-5" />}
                  <span className="truncate">{cat.name}</span>
                  <Badge variant="outline" className="mr-auto">
                    {products.filter(p => p.categoryId === cat.id).length}
                  </Badge>
                </Button>
                <Button 
                  variant="ghost" 
                  size="icon" 
                  className="absolute left-2 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 h-8 w-8 text-destructive transition-opacity"
                  onClick={(e) => { e.stopPropagation(); deleteCategory(cat.id); }}
                >
                  <Trash2 className="w-4 h-4" />
                </Button>
              </div>
            ))}
          </nav>
        </div>

        {/* Storage Guide Tip */}
        <Alert className="bg-blue-50 border-blue-200">
          <Info className="h-4 w-4 text-blue-600" />
          <AlertTitle className="text-blue-800 text-xs font-bold">نصيحة التخزين</AlertTitle>
          <AlertDescription className="text-blue-700 text-[10px] leading-tight mt-1">
            قسم المخزن الرئيسي إلى مناطق: 
            (أ) للمواد الثقيلة، 
            (ب) للمعدات، 
            (ج) للسلامة، 
            (د) للكهرباء.
          </AlertDescription>
        </Alert>

        {/* Quick Stats Sidebar Card */}
        <Card className="mt-auto bg-primary text-primary-foreground border-none overflow-hidden relative shadow-xl rounded-2xl">
          <div className="absolute top-0 right-0 p-4 opacity-10">
            <Package className="w-24 h-24" />
          </div>
          <CardHeader className="pb-2">
            <CardTitle className="text-lg">نظرة سريعة</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-primary-foreground/70 text-sm">إجمالي المواد</span>
              <span className="font-bold text-xl">{stats.totalItems}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-primary-foreground/70 text-sm">مخزون منخفض (≤{LOW_STOCK_THRESHOLD})</span>
              <Badge variant="destructive" className={stats.lowStock > 0 ? "animate-pulse" : ""}>{stats.lowStock}</Badge>
            </div>
          </CardContent>
        </Card>
      </aside>

      {/* Main Content */}
      <main className="flex-1 flex flex-col gap-6 min-w-0">
        <header className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="relative w-full md:w-96">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input 
              placeholder="البحث في المخزون..." 
              className="pr-10 h-12 bg-white/50 backdrop-blur-sm border-muted-foreground/20 focus:ring-accent rounded-xl shadow-sm"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          {activeCategoryId && (
            <div className="flex gap-2 w-full md:w-auto">
              <Dialog onOpenChange={(open) => !open && resetForm()}>
                <DialogTrigger asChild>
                  <Button className="bg-accent text-accent-foreground hover:bg-accent/90 h-12 px-6 rounded-xl shadow-md gap-2 flex-1 md:flex-none transition-transform active:scale-95">
                    <Plus className="w-5 h-5" />
                    <span>إضافة مادة / معدة</span>
                  </Button>
                </DialogTrigger>
                <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle className="text-xl">إضافة صنف إلى {activeCategory?.name}</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-6 py-4">
                    <div className="flex justify-center">
                      <Button 
                        variant="outline" 
                        onClick={handleGenerateAiSuggestions} 
                        disabled={isAiLoading}
                        className="gap-2 border-accent text-primary hover:bg-accent/10 h-11"
                      >
                        {isAiLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4 text-accent fill-accent" />}
                        توليد اقتراحات ذكية للمنتجات
                      </Button>
                    </div>

                    {aiSuggestions.length > 0 && (
                      <div className="bg-secondary/30 p-4 rounded-xl space-y-3 border border-dashed border-accent/50 animate-in slide-in-from-top-2">
                        <p className="text-xs font-bold text-accent uppercase">اقتراحات بالذكاء الاصطناعي:</p>
                        <div className="flex flex-wrap gap-2">
                          {aiSuggestions.map((s, idx) => (
                            <Badge 
                              key={idx} 
                              className="cursor-pointer bg-white text-primary border-accent/20 hover:bg-accent hover:text-white transition-colors py-1.5"
                              onClick={() => { setNewProdName(s.name); setNewProdDesc(s.description); }}
                            >
                              {s.name}
                            </Badge>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="md:col-span-2 space-y-2">
                        <Label>اسم الصنف</Label>
                        <Input value={newProdName} onChange={(e) => setNewProdName(e.target.value)} placeholder="مثلاً: أسمنت بورتلاندي، حفار كوماتسو..." />
                      </div>

                      <div className="space-y-2">
                        <Label>الكمية</Label>
                        <Input type="number" value={newProdQty} onChange={(e) => setNewProdQty(Number(e.target.value))} />
                      </div>

                      <div className="space-y-2">
                        <Label>وحدة القياس</Label>
                        <Select onValueChange={setNewProdUnit} value={newProdUnit}>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر الوحدة" />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="طن">طن</SelectItem>
                            <SelectItem value="متر">متر</SelectItem>
                            <SelectItem value="سيخ">سيخ</SelectItem>
                            <SelectItem value="حبة">حبة</SelectItem>
                            <SelectItem value="لفة">لفة</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>الموقع (التخزين أو المشروع)</Label>
                        <Select onValueChange={setNewProdLocation} value={newProdLocation}>
                          <SelectTrigger>
                            <SelectValue placeholder="اختر الموقع" />
                          </SelectTrigger>
                          <SelectContent>
                            {locations.map(loc => (
                              <SelectItem key={loc.id} value={loc.id}>
                                {loc.name} {loc.type === 'warehouse' ? '(مخزن)' : '(موقع)'}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="space-y-2">
                        <Label>اسم المورد</Label>
                        <Input value={newProdSupplier} onChange={(e) => setNewProdSupplier(e.target.value)} placeholder="اسم الشركة الموردة" />
                      </div>

                      {activeCategory?.id === '2' && ( 
                        <>
                          <div className="space-y-2">
                            <Label>حالة المعدة</Label>
                            <Select onValueChange={setNewProdStatus} value={newProdStatus}>
                              <SelectTrigger>
                                <SelectValue placeholder="اختر الحالة" />
                              </SelectTrigger>
                              <SelectContent>
                                <SelectItem value="تعمل">تعمل</SelectItem>
                                <SelectItem value="تحتاج صيانة">تحتاج صيانة</SelectItem>
                                <SelectItem value="خارج الخدمة">خارج الخدمة</SelectItem>
                              </SelectContent>
                            </Select>
                          </div>
                          <div className="space-y-2">
                            <Label>تاريخ آخر فحص</Label>
                            <Input type="date" value={newProdInspection} onChange={(e) => setNewProdInspection(e.target.value)} />
                          </div>
                        </>
                      )}

                      <div className="md:col-span-2 space-y-2">
                        <Label>الوصف</Label>
                        <Textarea value={newProdDesc} onChange={(e) => setNewProdDesc(e.target.value)} placeholder="وصف موجز واستخدامات الصنف..." />
                      </div>
                    </div>
                  </div>
                  <DialogFooter className="gap-2">
                    <DialogClose asChild>
                      <Button variant="outline">إلغاء</Button>
                    </DialogClose>
                    <Button onClick={handleAddProduct} className="bg-primary text-white">حفظ البيانات</Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
            </div>
          )}
        </header>

        {/* Product Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 animate-slide-up">
          {filteredProducts.length > 0 ? (
            filteredProducts.map(product => (
              <Card key={product.id} className="group overflow-hidden border-muted-foreground/10 hover:border-accent/30 transition-all hover:shadow-xl rounded-2xl bg-white flex flex-col">
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <Badge variant="secondary" className="bg-secondary/50 text-primary font-medium">
                      {categories.find(c => c.id === product.categoryId)?.name}
                    </Badge>
                    <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                       <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => deleteProduct(product.id)}>
                        <Trash2 className="w-4 h-4" />
                       </Button>
                    </div>
                  </div>
                  <CardTitle className="text-xl font-bold mt-2 font-headline">{product.name}</CardTitle>
                  <CardDescription className="line-clamp-2 min-h-[40px] leading-relaxed mt-1">
                    {product.description || "لا يوجد وصف متاح."}
                  </CardDescription>
                </CardHeader>
                <CardContent className="mt-auto pt-4 space-y-4">
                  {/* Custom Fields Display */}
                  <div className="grid grid-cols-2 gap-2 text-xs text-muted-foreground">
                    {product.unitOfMeasure && (
                      <div className="flex items-center gap-1">
                        <Scale className="w-3 h-3" />
                        <span>الوحدة: {product.unitOfMeasure}</span>
                      </div>
                    )}
                    {product.projectLocation && (
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3 h-3" />
                        <span className="truncate">الموقع: {getLocationName(product.projectLocation)}</span>
                      </div>
                    )}
                    {product.supplierName && (
                      <div className="flex items-center gap-1">
                        <User className="w-3 h-3" />
                        <span>المورد: {product.supplierName}</span>
                      </div>
                    )}
                    {product.equipmentStatus && (
                      <div className="flex items-center gap-1">
                        <Activity className="w-3 h-3" />
                        <span className={product.equipmentStatus === 'تحتاج صيانة' ? 'text-destructive font-bold' : ''}>
                          الحالة: {product.equipmentStatus}
                        </span>
                      </div>
                    )}
                    {product.lastInspectionDate && (
                      <div className="flex items-center gap-1 col-span-2 mt-1">
                        <CalendarDays className="w-3 h-3" />
                        <span>آخر فحص: {product.lastInspectionDate}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between p-3 bg-secondary/20 rounded-xl">
                    <div className="flex items-center gap-2">
                      <div className={`w-3 h-3 rounded-full ${product.quantity <= LOW_STOCK_THRESHOLD ? 'bg-destructive animate-pulse' : 'bg-emerald-500'}`} />
                      <span className="text-sm font-semibold text-muted-foreground">الرصيد الحالي:</span>
                    </div>
                    <span className={`text-lg font-bold ${product.quantity <= LOW_STOCK_THRESHOLD ? 'text-destructive' : 'text-primary'}`}>
                      {product.quantity} {product.unitOfMeasure || 'وحدة'}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button 
                      variant="outline" 
                      className="flex-1 rounded-xl h-10 hover:bg-primary hover:text-white transition-colors"
                      onClick={() => updateProduct(product.id, { quantity: Math.max(0, product.quantity - 1) })}
                    >
                      <TrendingDown className="w-4 h-4 ml-2" />
                      صرف
                    </Button>
                    <Button 
                      variant="outline" 
                      className="flex-1 rounded-xl h-10 hover:bg-accent hover:text-accent-foreground transition-colors"
                      onClick={() => updateProduct(product.id, { quantity: product.quantity + 1 })}
                    >
                      <Plus className="w-4 h-4 ml-2" />
                      توريد
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))
          ) : (
            <div className="col-span-full py-24 flex flex-col items-center justify-center text-center space-y-6">
              <div className="bg-muted p-8 rounded-full">
                <Package className="w-16 h-16 text-muted-foreground/30" />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-primary">لا يوجد منتجات هنا</h3>
                <p className="text-muted-foreground mt-2 max-w-sm mx-auto">
                  {searchTerm ? `لم نجد أي نتائج لبحث "${searchTerm}"` : 'ابدأ بإضافة منتجات جديدة لتنظيم مخزونك.'}
                </p>
              </div>
              {!searchTerm && activeCategoryId && (
                <Button onClick={handleGenerateAiSuggestions} variant="outline" className="gap-2 border-accent text-accent hover:bg-accent/10">
                  <Sparkles className="w-4 h-4" />
                  اكتشف أمثلة باستخدام الذكاء الاصطناعي
                </Button>
              )}
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
