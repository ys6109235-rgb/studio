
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
  PackageSearch,
  PackageOpen,
  Sparkles,
  Check
} from 'lucide-react';
import { 
  useFirestore, 
  useCollection, 
  useDoc,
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

  // AI Suggestion State
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [aiSuggestions, setAiSuggestions] = useState<{name: string, description: string}[]>([]);

  const [newProdName, setNewProdName] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdQty, setNewProdQty] = useState(100);
  const [newProdMinThreshold, setNewProdMinThreshold] = useState(10);
  const [newProdPrice, setNewProdPrice] = useState(0);
  const [newProdUnit, setNewProdUnit] = useState('طن');
  const [newProdLocation, setNewProdLocation] = useState('');
  const [formCategoryId, setFormCategoryId] = useState<string>('');

  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [requestQty, setRequestQty] = useState(1);
  const [projectCode, setProjectCode] = useState('');
  const [requestLocation, setRequestLocation] = useState('');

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
    const locs = new Set(products.map(p => p.location).filter(Boolean));
    return Array.from(locs);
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
      toast({ title: "تنبيه", description: "يرجى اختيار التصنيف أولاً ليتمكن الذكاء الاصطناعي من تقديم اقتراحات دقيقة.", variant: "destructive" });
      return;
    }

    const category = categories?.find(c => c.id === formCategoryId);
    if (!category) return;

    setIsGeneratingAI(true);
    setAiSuggestions([]);
    
    try {
      const result = await generateProductExamples({ categoryName: category.name });
      setAiSuggestions(result.productExamples);
      toast({ title: "تم توليد الاقتراحات", description: "اطلع على الخيارات المقترحة بالأسفل" });
    } catch (error) {
      toast({ title: "خطأ", description: "فشل الاتصال بخدمة الذكاء الاصطناعي، يرجى المحاولة لاحقاً", variant: "destructive" });
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const selectAISuggestion = (suggestion: {name: string, description: string}) => {
    setNewProdName(suggestion.name);
    setNewProdDesc(suggestion.description);
    setAiSuggestions([]);
  };

  const handleAddProduct = () => {
    if (!canManageInventory) return;
    if (!newProdName || !formCategoryId || !newProdLocation) {
      toast({ title: "خطأ", description: "يرجى ملء البيانات المطلوبة", variant: "destructive" });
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
      price: Number(newProdPrice),
      unitOfMeasure: newProdUnit,
      location: newProdLocation,
      categoryId: formCategoryId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }, { merge: true });
    
    toast({ title: "تم الإضافة", description: "تم إضافة الصنف بنجاح" });
    setIsAddDialogOpen(false);
    resetForm();
  };

  const resetForm = () => {
    setNewProdName('');
    setNewProdDesc('');
    setNewProdQty(100);
    setNewProdMinThreshold(10);
    setNewProdPrice(0);
    setNewProdLocation('');
    setAiSuggestions([]);
  };

  const handleDeleteProduct = (product: any) => {
    if (!canManageInventory) return;
    deleteDocumentNonBlocking(doc(firestore, 'categories', product.categoryId, 'products', product.id));
    toast({ title: "تم الحذف", description: "تم حذف الصنف بنجاح" });
  };

  const handleApproveRequest = (request: any) => {
    if (!canManageInventory) return;
    const product = products?.find(p => p.id === request.productId);
    updateDocumentNonBlocking(doc(firestore, 'requests', request.id), { status: 'Approved', updatedAt: serverTimestamp() });
    if (product) {
      updateDocumentNonBlocking(doc(firestore, 'categories', request.categoryId, 'products', request.productId), {
        quantity: Math.max(0, (Number(product.quantity) || 0) - Number(request.quantity)),
        updatedAt: serverTimestamp()
      });
    }
    toast({ title: "تمت الموافقة", description: "تم اعتماد الطلب وخصم الكمية" });
  };

  const EmptyState = ({ message }: { message: string }) => (
    <motion.div 
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center justify-center p-12 text-center"
    >
      <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-4">
        <PackageOpen className="w-12 h-12 text-slate-300" />
      </div>
      <h3 className="text-xl font-bold text-slate-800 mb-2">لا توجد بيانات متاحة حالياً</h3>
      <p className="text-slate-400 max-w-xs">{message}</p>
    </motion.div>
  );

  return (
    <div className="space-y-6 w-full max-w-7xl mx-auto" dir="rtl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900">{activeTab === 'inventory' ? 'مخزون المواد' : 'طلبات الصرف'}</h2>
          <p className="text-slate-500 text-sm font-medium">نظام مراقبة المخازن والتشوينات اللحظي</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="bg-white border rounded-2xl p-1 h-12 shadow-sm">
            <TabsList className="bg-transparent">
              <TabsTrigger value="inventory" className="rounded-xl px-6 md:px-8 font-bold">المخزن</TabsTrigger>
              <TabsTrigger value="requests" className="rounded-xl px-6 md:px-8 font-bold">الطلبات</TabsTrigger>
            </TabsList>
          </Tabs>
          {canManageInventory && activeTab === 'inventory' && (
            <Button onClick={() => setIsAddDialogOpen(true)} className="h-12 rounded-2xl bg-primary hover:bg-primary/90 shadow-lg px-6 gap-2 font-bold transition-all hover:scale-105 active:scale-95">
              <Plus className="w-5 h-5" /> <span className="hidden sm:inline">إضافة صنف</span>
            </Button>
          )}
        </div>
      </div>

      <Card className="p-4 md:p-6 rounded-3xl border-none shadow-sm bg-white space-y-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-[2]">
            <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
            <Input 
              placeholder="البحث بالاسم أو الكود..." 
              className="pr-10 bg-slate-50 border-none rounded-2xl h-12 focus:ring-primary/10 transition-all" 
              value={searchTerm} 
              onChange={(e) => setSearchTerm(e.target.value)} 
            />
          </div>
          
          <div className="flex-[1]">
            <Select value={locationFilter} onValueChange={setLocationFilter}>
              <SelectTrigger className="h-12 rounded-2xl bg-slate-50 border-none">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  <SelectValue placeholder="تصفية بالموقع" />
                </div>
              </SelectTrigger>
              <SelectContent className="rounded-xl">
                <SelectItem value="all">كل المواقع</SelectItem>
                {uniqueLocations.map(loc => (
                  <SelectItem key={loc} value={loc}>{loc}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto pb-2 hide-scrollbar">
          <Filter className="w-4 h-4 text-slate-400 shrink-0 ml-2" />
          <Button 
            variant={activeCategoryId === null ? "default" : "outline"} 
            size="sm"
            className="rounded-full px-4 h-9 whitespace-nowrap font-bold"
            onClick={() => setActiveCategoryId(null)}
          >
            الكل
          </Button>
          {categories?.map(cat => (
            <Button 
              key={cat.id}
              variant={activeCategoryId === cat.id ? "default" : "outline"} 
              size="sm"
              className="rounded-full px-4 h-9 whitespace-nowrap font-bold"
              onClick={() => setActiveCategoryId(cat.id)}
            >
              {cat.name}
            </Button>
          ))}
        </div>
      </Card>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsContent value="inventory" className="m-0 space-y-4">
          <div className="hidden md:block">
            <Card className="rounded-3xl border-none shadow-xl overflow-hidden bg-white">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead className="text-right font-bold py-6">المادة / الكود</TableHead>
                    <TableHead className="text-right font-bold">الموقع</TableHead>
                    <TableHead className="text-right font-bold">الكمية الحالية</TableHead>
                    <TableHead className="text-right font-bold">حد الأمان</TableHead>
                    <TableHead className="text-center font-bold">الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isProdsLoading ? (
                    <TableRow><TableCell colSpan={5} className="h-64 text-center"><Loader2 className="w-10 h-10 animate-spin mx-auto opacity-20" /></TableCell></TableRow>
                  ) : filteredProducts.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={5} className="p-0">
                        <EmptyState message="لم نجد أي مواد في المخزن تطابق معايير البحث الحالية." />
                      </TableCell>
                    </TableRow>
                  ) : (
                    <AnimatePresence>
                      {filteredProducts.map((product, idx) => {
                        const isLowStock = Number(product.quantity) <= (Number(product.minThreshold) || 0);
                        return (
                          <motion.tr 
                            initial={{ opacity: 0, y: 10 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: idx * 0.05 }}
                            key={product.id} 
                            className={cn("hover:bg-slate-50/50 group transition-colors border-b", isLowStock && "bg-red-50/30")}
                          >
                            <TableCell className="py-6">
                              <div className="flex flex-col">
                                <div className="flex items-center gap-2">
                                  <span className="font-bold text-slate-900">{product.name}</span>
                                  {isLowStock && <AlertTriangle className="w-4 h-4 text-red-500 animate-pulse" />}
                                </div>
                                <span className="text-[10px] font-mono text-slate-400">ID: {product.id}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-1 text-slate-600">
                                <MapPin className="w-3 h-3 text-primary" />
                                <span className="text-xs font-medium">{product.location}</span>
                              </div>
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center gap-2">
                                <span className={cn("text-xl font-black", isLowStock ? 'text-red-600' : 'text-slate-900')}>
                                  {product.quantity}
                                </span>
                                <span className="text-xs text-slate-400 font-bold">{product.unitOfMeasure}</span>
                              </div>
                            </TableCell>
                            <TableCell className="text-slate-500 font-bold text-sm">
                              {product.minThreshold || 0}
                            </TableCell>
                            <TableCell>
                              <div className="flex items-center justify-center gap-2">
                                <Button onClick={() => {setSelectedProduct(product); setIsRequestDialogOpen(true); setRequestLocation(product.location);}} variant="outline" size="sm" className="bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-xl gap-2 font-bold h-9 transition-all">
                                  <SendHorizontal className="w-4 h-4" /> طلب صرف
                                </Button>
                                {canManageInventory && (
                                  <Button variant="ghost" size="sm" className="text-red-400 opacity-0 group-hover:opacity-100 hover:bg-red-50 rounded-xl transition-all" onClick={() => handleDeleteProduct(product)}>
                                    <Trash2 className="w-4 h-4" />
                                  </Button>
                                )}
                              </div>
                            </TableCell>
                          </motion.tr>
                        );
                      })}
                    </AnimatePresence>
                  )}
                </TableBody>
              </Table>
            </Card>
          </div>

          <div className="md:hidden space-y-4">
            {filteredProducts.length === 0 ? (
              <EmptyState message="لا يوجد أصناف معروضة حالياً." />
            ) : filteredProducts.map((product, idx) => {
              const isLowStock = Number(product.quantity) <= (Number(product.minThreshold) || 0);
              return (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: idx * 0.05 }}
                  key={product.id} 
                  className={cn("rounded-2xl border-none shadow-sm p-4 bg-white", isLowStock && "border-r-4 border-red-500 bg-red-50/20")}
                >
                  <div className="flex justify-between items-start mb-3">
                    <div className="flex flex-col">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{product.name}</span>
                        {isLowStock && <AlertTriangle className="w-4 h-4 text-red-500" />}
                      </div>
                      <div className="flex items-center gap-1 text-[10px] text-slate-400">
                         <MapPin className="w-3 h-3" />
                         <span>{product.location}</span>
                      </div>
                    </div>
                    <Badge className={cn(isLowStock ? "bg-red-100 text-red-700" : "bg-emerald-100 text-emerald-700")}>
                      {product.quantity} {product.unitOfMeasure}
                    </Badge>
                  </div>
                  <div className="flex gap-2">
                    <Button onClick={() => {setSelectedProduct(product); setIsRequestDialogOpen(true); setRequestLocation(product.location);}} className="flex-1 bg-blue-600 rounded-xl h-10 text-xs font-bold gap-2">
                      <SendHorizontal className="w-4 h-4" /> طلب صرف
                    </Button>
                    {canManageInventory && (
                      <Button variant="outline" size="icon" className="text-red-500 border-red-100 rounded-xl h-10 w-10" onClick={() => handleDeleteProduct(product)}>
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="requests" className="m-0">
          <Card className="rounded-3xl border-none shadow-xl overflow-hidden bg-white">
            <Table>
              <TableHeader className="bg-slate-50">
                <TableRow>
                  <TableHead className="text-right font-bold py-6">المادة</TableHead>
                  <TableHead className="text-right font-bold">الكمية</TableHead>
                  <TableHead className="text-right font-bold">الحالة</TableHead>
                  {canManageInventory && <TableHead className="text-center font-bold">الإجراء</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {isRequestsLoading ? (
                  <TableRow><TableCell colSpan={4} className="h-64 text-center"><Loader2 className="w-10 h-10 animate-spin mx-auto opacity-20" /></TableCell></TableRow>
                ) : requests?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="p-0">
                      <EmptyState message="لا يوجد طلبات صرف معلقة أو مقدمة في الوقت الحالي." />
                    </TableCell>
                  </TableRow>
                ) : (
                  [...(requests || [])].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).map((request, idx) => (
                    <motion.tr 
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ delay: idx * 0.05 }}
                      key={request.id}
                      className="border-b"
                    >
                      <TableCell className="py-6 font-bold">{request.productName}</TableCell>
                      <TableCell className="font-bold text-blue-600">{request.quantity}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn(
                          "gap-1",
                          request.status === 'Pending' && "bg-amber-50 text-amber-700 border-amber-100",
                          request.status === 'Approved' && "bg-emerald-50 text-emerald-700 border-emerald-100"
                        )}>
                          {request.status === 'Pending' ? "قيد المراجعة" : "تم الاعتماد"}
                        </Badge>
                      </TableCell>
                      {canManageInventory && (
                        <TableCell className="text-center">
                          {request.status === 'Pending' ? (
                            <Button size="sm" className="bg-emerald-600 rounded-xl font-bold" onClick={() => handleApproveRequest(request)}>موافقة</Button>
                          ) : <span className="text-xs text-slate-400 italic">تمت المعالجة</span>}
                        </TableCell>
                      )}
                    </motion.tr>
                  ))
                )}
              </TableBody>
            </Table>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Add Product Dialog with AI */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="w-[95vw] max-w-[550px] rounded-3xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-xl font-black">إضافة صنف جديد للمخزن</DialogTitle>
            <DialogDescription>أدخل تفاصيل المادة أو استخدم الذكاء الاصطناعي للاقتراح</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4 max-h-[70vh] overflow-y-auto pr-2 custom-scrollbar">
            <div className="space-y-1.5">
              <Label className="font-bold">التصنيف الرئيسي</Label>
              <div className="flex gap-2">
                <Select onValueChange={setFormCategoryId} value={formCategoryId}>
                  <SelectTrigger className="h-12 rounded-xl border-slate-200 flex-1">
                    <SelectValue placeholder="اختر التصنيف" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    {categories?.map(cat => <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>)}
                  </SelectContent>
                </Select>
                <Button 
                  onClick={handleAIRequest} 
                  disabled={isGeneratingAI}
                  className="h-12 px-4 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 gap-2 font-bold"
                >
                  {isGeneratingAI ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
                  <span>اقتراح ذكي</span>
                </Button>
              </div>
            </div>

            {aiSuggestions.length > 0 && (
              <motion.div 
                initial={{ opacity: 0, y: -10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-indigo-50/50 p-4 rounded-2xl border border-indigo-100 space-y-3"
              >
                <p className="text-xs font-black text-indigo-800">اقتراحات الذكاء الاصطناعي للفئة المختارة:</p>
                <div className="flex flex-col gap-2">
                  {aiSuggestions.map((s, i) => (
                    <Button 
                      key={i} 
                      variant="ghost" 
                      className="justify-start h-auto py-3 px-4 bg-white hover:bg-indigo-50 rounded-xl border border-indigo-100/50 flex flex-col items-start gap-1"
                      onClick={() => selectAISuggestion(s)}
                    >
                      <span className="font-bold text-slate-900 text-sm">{s.name}</span>
                      <span className="text-[10px] text-slate-500 text-right line-clamp-1">{s.description}</span>
                    </Button>
                  ))}
                </div>
              </motion.div>
            )}

            <div className="space-y-1.5">
              <Label className="font-bold">اسم المادة</Label>
              <Input className="h-12 rounded-xl border-slate-200" value={newProdName} onChange={(e) => setNewProdName(e.target.value)} />
            </div>

            <div className="space-y-1.5">
              <Label className="font-bold">الوصف التقني</Label>
              <Textarea 
                className="rounded-xl border-slate-200 min-h-[100px]" 
                placeholder="أدخل مواصفات المادة..." 
                value={newProdDesc} 
                onChange={(e) => setNewProdDesc(e.target.value)} 
              />
            </div>
            
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5"><Label className="font-bold">الكمية المتاحة</Label><Input className="h-12 rounded-xl border-slate-200" type="number" value={newProdQty} onChange={(e) => setNewProdQty(Number(e.target.value))} /></div>
              <div className="space-y-1.5"><Label className="font-bold text-red-600">حد الأمان للتنبيه</Label><Input className="h-12 rounded-xl border-red-100 bg-red-50/30" type="number" value={newProdMinThreshold} onChange={(e) => setNewProdMinThreshold(Number(e.target.value))} /></div>
            </div>
            
            <div className="space-y-1.5"><Label className="font-bold">موقع التخزين / المشروع</Label><Input className="h-12 rounded-xl border-slate-200" placeholder="مثال: مخزن التجمع" value={newProdLocation} onChange={(e) => setNewProdLocation(e.target.value)} /></div>
          </div>
          <DialogFooter>
            <Button onClick={handleAddProduct} className="bg-slate-900 hover:bg-slate-800 w-full h-14 rounded-2xl text-lg font-black shadow-lg transition-all">
              حفظ بيانات الصنف
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isRequestDialogOpen} onOpenChange={setIsRequestDialogOpen}>
        <DialogContent className="w-[95vw] max-w-[420px] rounded-3xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-xl font-black">طلب صرف مواد للموقع</DialogTitle>
            <DialogDescription>يرجى تحديد الكمية وكود المشروع المراد التوريد له</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="bg-blue-50/50 p-5 rounded-2xl border border-blue-100">
              <p className="text-sm text-blue-700 font-black mb-1">{selectedProduct?.name}</p>
              <div className="flex items-center gap-2 text-xs text-blue-500 font-bold">
                <MapPin className="w-3 h-3" /> {selectedProduct?.location}
                <span className="mx-2 opacity-30">|</span>
                الرصيد: {selectedProduct?.quantity} {selectedProduct?.unitOfMeasure}
              </div>
            </div>
            <div className="space-y-1.5"><Label className="font-bold">الكمية المطلوبة</Label><Input className="h-12 rounded-xl border-slate-200" type="number" min="1" value={requestQty} onChange={(e) => setRequestQty(Number(e.target.value))} /></div>
            <div className="space-y-1.5"><Label className="font-bold">كود المشروع / الرقم المرجعي</Label><Input className="h-12 rounded-xl border-slate-200" placeholder="مثال: PRJ-2024-001" value={projectCode} onChange={(e) => setProjectCode(e.target.value)} /></div>
          </div>
          <DialogFooter><Button onClick={() => {
            if (!requestQty || !projectCode) return;
            addDocumentNonBlocking(collection(firestore, 'requests'), { 
              productId: selectedProduct.id, 
              productName: selectedProduct.name, 
              categoryId: selectedProduct.categoryId, 
              quantity: Number(requestQty), 
              projectCode, 
              location: requestLocation,
              status: 'Pending', 
              createdAt: serverTimestamp(), 
              updatedAt: serverTimestamp() 
            });
            toast({ title: "تم إرسال الطلب", description: "سيتم مراجعة الطلب من قبل أمين المخزن" });
            setIsRequestDialogOpen(false);
          }} className="bg-blue-600 hover:bg-blue-700 w-full h-14 rounded-2xl text-lg font-black shadow-lg transition-all">إرسال الطلب الآن</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
