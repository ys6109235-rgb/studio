
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { 
  Search, 
  Plus, 
  Trash2, 
  Loader2, 
  AlertTriangle,
  SendHorizontal,
  MapPin,
  Filter,
  PackageOpen,
  Sparkles
} from 'lucide-react';
import { 
  useFirestore, 
  useCollection, 
  useDoc,
  useMemoFirebase,
  useAuth,
  useUser,
  deleteDocumentNonBlocking,
  setDocumentNonBlocking,
  addDocumentNonBlocking,
  initiateAnonymousSignIn
} from '@/firebase';
import { collection, doc, collectionGroup, serverTimestamp } from 'firebase/firestore';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { 
  Dialog, 
  DialogContent, 
  DialogHeader, 
  DialogTitle, 
  DialogDescription,
  DialogFooter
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
import { cn } from '@/lib/utils';
import { motion, AnimatePresence } from 'framer-motion';
import { generateProductExamples } from '@/ai/flows/generate-product-examples';
import { Textarea } from '@/components/ui/textarea';

export function InventoryDashboard() {
  const firestore = useFirestore();
  const auth = useAuth();
  const { user, isUserLoading } = useUser();
  const { toast } = useToast();
  
  const userDocRef = useMemoFirebase(() => user ? doc(firestore, 'users', user.uid) : null, [firestore, user]);
  const { data: userProfile } = useDoc(userDocRef);
  
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [locationFilter, setLocationFilter] = useState('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isRequestDialogOpen, setIsRequestDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('inventory');

  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<{name: string, description: string}[]>([]);

  const [newProdName, setNewProdName] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdQty, setNewProdQty] = useState(100);
  const [newProdMinThreshold, setNewProdMinThreshold] = useState(10);
  const [newProdUnit, setNewProdUnit] = useState('طن');
  const [newProdLocation, setNewProdLocation] = useState('');
  const [formCategoryId, setFormCategoryId] = useState<string>('');

  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [requestQty, setRequestQty] = useState(1);
  const [projectCode, setProjectCode] = useState('');

  useEffect(() => {
    if (!isUserLoading && !user) {
      initiateAnonymousSignIn(auth);
    }
  }, [user, isUserLoading, auth]);

  const categoriesQuery = useMemoFirebase(() => collection(firestore, 'categories'), [firestore]);
  const { data: categories } = useCollection(categoriesQuery);

  const productsQuery = useMemoFirebase(() => collectionGroup(firestore, 'products'), [firestore]);
  const { data: products, isLoading: isProdsLoading } = useCollection(productsQuery);

  const requestsQuery = useMemoFirebase(() => collection(firestore, 'requests'), [firestore]);
  const { data: requests, isLoading: isRequestsLoading } = useCollection(requestsQuery);

  const userRole = userProfile?.role || 'Guest';
  const canManageInventory = userRole === 'Admin' || userRole === 'Storekeeper';

  const uniqueLocations = useMemo(() => {
    if (!products) return [];
    return Array.from(new Set(products.map(p => p.location).filter(Boolean)));
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products?.filter(p => {
      const matchesSearch = p.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                           p.id?.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = !activeCategoryId || p.categoryId === activeCategoryId;
      const matchesLocation = locationFilter === 'all' || p.location === locationFilter;
      return matchesSearch && matchesCategory && matchesLocation;
    }) || [];
  }, [products, searchTerm, activeCategoryId, locationFilter]);

  const handleAIRequest = async () => {
    if (!formCategoryId) {
      toast({ title: "تنبيه", description: "يرجى اختيار التصنيف أولاً.", variant: "destructive" });
      return;
    }
    const category = categories?.find(c => c.id === formCategoryId);
    if (!category) return;

    setIsGeneratingAI(true);
    try {
      const result = await generateProductExamples({ categoryName: category.name });
      setAiSuggestions(result.productExamples);
      toast({ title: "تم توليد الاقتراحات" });
    } catch (error) {
      toast({ title: "خطأ في الاتصال", variant: "destructive" });
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handleAddProduct = () => {
    if (!canManageInventory || !newProdName || !formCategoryId || !newProdLocation) {
      toast({ title: "بيانات ناقصة", variant: "destructive" });
      return;
    }
    const prodId = Math.random().toString(36).substring(7).toUpperCase();
    const productRef = doc(firestore, 'categories', formCategoryId, 'products', prodId);
    
    setDocumentNonBlocking(productRef, {
      id: prodId,
      name: newProdName,
      description: newProdDesc,
      quantity: Number(newProdQty),
      minThreshold: Number(newProdMinThreshold),
      unitOfMeasure: newProdUnit,
      location: newProdLocation,
      categoryId: formCategoryId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }, { merge: true });
    
    toast({ title: "تمت الإضافة بنجاح" });
    setIsAddDialogOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setNewProdName('');
    setNewProdDesc('');
    setNewProdQty(100);
    setNewProdMinThreshold(10);
    setNewProdLocation('');
    setAiSuggestions([]);
  };

  const EmptyState = ({ message }: { message: string }) => (
    <div className="flex flex-col items-center justify-center p-12 text-center">
      <div className="w-20 h-20 bg-slate-50 rounded-full flex items-center justify-center mb-4">
        <PackageOpen className="w-10 h-10 text-slate-200" />
      </div>
      <h3 className="text-lg font-bold text-slate-800">{message}</h3>
    </div>
  );

  return (
    <div className="space-y-6 w-full max-w-7xl mx-auto" dir="rtl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl font-black text-slate-900">{activeTab === 'inventory' ? 'مخزون المواد' : 'طلبات الصرف'}</h2>
          <p className="text-slate-500 text-sm font-medium">مراقبة المخزون اللحظي للمشاريع</p>
        </div>
        <div className="flex items-center gap-3">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="bg-white border rounded-2xl p-1 shadow-sm h-12">
            <TabsList className="bg-transparent">
              <TabsTrigger value="inventory" className="rounded-xl px-6 font-bold">المخزن</TabsTrigger>
              <TabsTrigger value="requests" className="rounded-xl px-6 font-bold">الطلبات</TabsTrigger>
            </TabsList>
          </Tabs>
          {canManageInventory && activeTab === 'inventory' && (
            <Button onClick={() => setIsAddDialogOpen(true)} className="h-12 rounded-2xl bg-primary shadow-lg gap-2 font-bold px-6">
              <Plus className="w-5 h-5" /> إضافة
            </Button>
          )}
        </div>
      </div>

      <Card className="p-4 md:p-6 rounded-3xl border-none shadow-sm bg-white space-y-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-[2]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input placeholder="البحث..." className="pr-10 bg-slate-50 border-none rounded-2xl h-12" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
          </div>
          <div className="flex-[1]">
            <Select value={locationFilter} onValueChange={setLocationFilter}>
              <SelectTrigger className="h-12 rounded-2xl bg-slate-50 border-none">
                <MapPin className="w-4 h-4 text-slate-400 ml-2" />
                <SelectValue placeholder="تصفية بالموقع" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">كل المواقع</SelectItem>
                {uniqueLocations.map(loc => <SelectItem key={loc} value={loc}>{loc}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          <Filter className="w-4 h-4 text-slate-400 ml-2 shrink-0" />
          <Button variant={activeCategoryId === null ? "default" : "outline"} size="sm" className="rounded-full px-4 h-9 font-bold" onClick={() => setActiveCategoryId(null)}>الكل</Button>
          {categories?.map(cat => (
            <Button key={cat.id} variant={activeCategoryId === cat.id ? "default" : "outline"} size="sm" className="rounded-full px-4 h-9 font-bold whitespace-nowrap" onClick={() => setActiveCategoryId(cat.id)}>{cat.name}</Button>
          ))}
        </div>
      </Card>

      <Tabs value={activeTab} className="w-full">
        <TabsContent value="inventory" className="m-0 space-y-4">
          <Card className="rounded-3xl border-none shadow-xl overflow-hidden bg-white">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead className="text-right font-bold py-6">المادة</TableHead>
                  <TableHead className="text-right font-bold">الموقع</TableHead>
                  <TableHead className="text-right font-bold">الكمية</TableHead>
                  <TableHead className="text-center font-bold">الإجراء</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isProdsLoading ? (
                  <TableRow><TableCell colSpan={4} className="h-64 text-center"><Loader2 className="w-10 h-10 animate-spin mx-auto opacity-20" /></TableCell></TableRow>
                ) : filteredProducts.length === 0 ? (
                  <TableRow><TableCell colSpan={4}><EmptyState message="لا توجد نتائج مطابقة" /></TableCell></TableRow>
                ) : (
                  filteredProducts.map((product, idx) => {
                    const isLowStock = Number(product.quantity) <= (Number(product.minThreshold) || 0);
                    return (
                      <TableRow key={product.id} className={cn("hover:bg-slate-50 transition-colors", isLowStock && "bg-red-50/20")}>
                        <TableCell className="py-6">
                          <div className="flex flex-col text-right">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900">{product.name}</span>
                              {isLowStock && <AlertTriangle className="w-4 h-4 text-red-500" />}
                            </div>
                            <span className="text-[10px] text-slate-400">ID: {product.id}</span>
                          </div>
                        </TableCell>
                        <TableCell className="text-right text-xs text-slate-600">{product.location}</TableCell>
                        <TableCell className="text-right">
                          <div className="flex items-center gap-2 justify-end">
                            <span className={cn("text-lg font-black", isLowStock ? "text-red-600" : "text-slate-900")}>{product.quantity}</span>
                            <span className="text-[10px] text-slate-400">{product.unitOfMeasure}</span>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center justify-center gap-2">
                            <Button onClick={() => {setSelectedProduct(product); setIsRequestDialogOpen(true);}} variant="outline" size="sm" className="bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-xl h-9 gap-2">
                              <SendHorizontal className="w-4 h-4" /> طلب صرف
                            </Button>
                            {canManageInventory && (
                              <Button variant="ghost" size="sm" className="text-red-400 hover:bg-red-50 rounded-xl" onClick={() => deleteDocumentNonBlocking(doc(firestore, 'categories', product.categoryId, 'products', product.id))}>
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>

        <TabsContent value="requests" className="m-0">
          <Card className="rounded-3xl border-none shadow-xl overflow-hidden bg-white">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead className="text-right font-bold py-6">المادة</TableHead>
                  <TableHead className="text-right font-bold">الحالة</TableHead>
                  <TableHead className="text-right font-bold">الكمية</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isRequestsLoading ? (
                  <TableRow><TableCell colSpan={3} className="h-64 text-center"><Loader2 className="w-8 h-8 animate-spin mx-auto opacity-10" /></TableCell></TableRow>
                ) : requests?.length === 0 ? (
                  <TableRow><TableCell colSpan={3}><EmptyState message="لا توجد طلبات صرف معلقة" /></TableCell></TableRow>
                ) : requests?.map(req => (
                  <TableRow key={req.id}>
                    <TableCell className="py-6 font-bold text-right">{req.productName}</TableCell>
                    <TableCell className="text-right">
                      <Badge className={req.status === 'Pending' ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}>
                        {req.status === 'Pending' ? 'قيد الانتظار' : 'تم الصرف'}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-black text-blue-600">{req.quantity}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialogs */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="rounded-3xl max-w-xl" dir="rtl">
          <DialogHeader><DialogTitle className="text-right font-black">إضافة صنف جديد</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4 text-right">
            <div className="flex gap-2">
              <Select onValueChange={setFormCategoryId} value={formCategoryId}>
                <SelectTrigger className="rounded-xl h-12 flex-1"><SelectValue placeholder="اختر التصنيف" /></SelectTrigger>
                <SelectContent>{categories?.map(cat => <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>)}</SelectContent>
              </Select>
              <Button onClick={handleAIRequest} disabled={isGeneratingAI} className="h-12 rounded-xl bg-indigo-50 text-indigo-700 hover:bg-indigo-100 gap-2 font-bold">
                <Sparkles className="w-4 h-4" /> اقتراح ذكي
              </Button>
            </div>
            {aiSuggestions.length > 0 && (
              <div className="bg-indigo-50/30 p-4 rounded-2xl space-y-2 border border-indigo-100">
                {aiSuggestions.map((s, i) => (
                  <Button key={i} variant="ghost" className="w-full text-right justify-start h-auto p-3 bg-white rounded-xl shadow-sm" onClick={() => {setNewProdName(s.name); setNewProdDesc(s.description); setAiSuggestions([]);}}>
                    <div className="flex flex-col"><span className="font-bold">{s.name}</span><span className="text-[10px] text-slate-400">{s.description}</span></div>
                  </Button>
                ))}
              </div>
            )}
            <Input placeholder="اسم المادة" className="rounded-xl h-12" value={newProdName} onChange={(e) => setNewProdName(e.target.value)} />
            <Textarea placeholder="الوصف التقني" className="rounded-xl" value={newProdDesc} onChange={(e) => setNewProdDesc(e.target.value)} />
            <div className="grid grid-cols-2 gap-4">
              <Input type="number" placeholder="الكمية" className="rounded-xl h-12" value={newProdQty} onChange={(e) => setNewProdQty(Number(e.target.value))} />
              <Input type="number" placeholder="حد الأمان" className="rounded-xl h-12" value={newProdMinThreshold} onChange={(e) => setNewProdMinThreshold(Number(e.target.value))} />
            </div>
            <Input placeholder="الموقع" className="rounded-xl h-12" value={newProdLocation} onChange={(e) => setNewProdLocation(e.target.value)} />
          </div>
          <DialogFooter><Button onClick={handleAddProduct} className="w-full h-12 rounded-2xl font-black">حفظ المادة</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isRequestDialogOpen} onOpenChange={setIsRequestDialogOpen}>
        <DialogContent className="rounded-3xl max-w-sm" dir="rtl">
          <DialogHeader><DialogTitle className="text-right font-black">طلب صرف</DialogTitle></DialogHeader>
          <div className="space-y-4 py-4 text-right">
            <div className="p-4 bg-blue-50 rounded-2xl text-sm font-bold text-blue-800">{selectedProduct?.name}</div>
            <Input type="number" placeholder="الكمية المطلوبة" className="rounded-xl h-12" value={requestQty} onChange={(e) => setRequestQty(Number(e.target.value))} />
            <Input placeholder="كود المشروع" className="rounded-xl h-12" value={projectCode} onChange={(e) => setProjectCode(e.target.value)} />
          </div>
          <DialogFooter>
            <Button className="w-full h-12 rounded-2xl font-black" onClick={() => {
              if (!requestQty || !projectCode) return;
              addDocumentNonBlocking(collection(firestore, 'requests'), {
                productId: selectedProduct.id,
                productName: selectedProduct.name,
                categoryId: selectedProduct.categoryId,
                quantity: Number(requestQty),
                projectCode,
                status: 'Pending',
                createdAt: serverTimestamp()
              });
              toast({ title: "تم إرسال الطلب" });
              setIsRequestDialogOpen(false);
            }}>إرسال الطلب</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
