
"use client";

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { 
  Package, 
  Search, 
  Plus, 
  Trash2, 
  Loader2, 
  AlertTriangle,
  SendHorizontal,
  Clock,
  CheckCircle2,
  ShoppingBag,
  MapPin,
  Filter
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
  
  const [activeCategoryId, setActiveCategoryId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [locationFilter, setLocationFilter] = useState('all');
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isRequestDialogOpen, setIsRequestDialogOpen] = useState(false);
  const [activeTab, setActiveTab] = useState('inventory');

  // Form states
  const [newProdName, setNewProdName] = useState('');
  const [newProdDesc, setNewProdDesc] = useState('');
  const [newProdQty, setNewProdQty] = useState(100);
  const [newProdPrice, setNewProdPrice] = useState(0);
  const [newProdUnit, setNewProdUnit] = useState('طن');
  const [newProdLocation, setNewProdLocation] = useState('');
  const [formCategoryId, setFormCategoryId] = useState<string>('');

  // Request states
  const [selectedProduct, setSelectedProduct] = useState<any>(null);
  const [requestQty, setRequestQty] = useState(1);
  const [projectCode, setProjectCode] = useState('');
  const [requestLocation, setRequestLocation] = useState('');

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

  // Get unique locations for the filter
  const uniqueLocations = useMemo(() => {
    if (!products) return [];
    const locs = new Set(products.map(p => p.location).filter(Boolean));
    return Array.from(locs);
  }, [products]);

  const filteredProducts = products?.filter(p => {
    const matchesSearch = p.name?.toLowerCase().includes(searchTerm.toLowerCase()) || 
                         p.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesLocation = locationFilter === 'all' || p.location === locationFilter;
    return matchesSearch && matchesLocation;
  }) || [];

  const handleAddProduct = () => {
    if (!isAdmin) return;
    if (!newProdName || !formCategoryId || !newProdLocation) {
      toast({ title: "خطأ", description: "يرجى ملء البيانات المطلوبة بما في ذلك الموقع", variant: "destructive" });
      return;
    }
    const prodId = Math.random().toString(36).substring(7);
    const productRef = doc(firestore, 'categories', formCategoryId, 'products', prodId);
    setDocumentNonBlocking(productRef, {
      id: prodId,
      name: newProdName,
      description: newProdDesc,
      quantity: Number(newProdQty),
      price: Number(newProdPrice),
      unitOfMeasure: newProdUnit,
      location: newProdLocation,
      categoryId: formCategoryId,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp()
    }, { merge: true });
    
    toast({ title: "تم الإضافة", description: "تم إضافة الصنف بنجاح" });
    setIsAddDialogOpen(false);
    // Reset form
    setNewProdName('');
    setNewProdDesc('');
    setNewProdQty(100);
    setNewProdPrice(0);
    setNewProdLocation('');
  };

  const handleApproveRequest = (request: any) => {
    if (!isAdmin) return;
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

  if (isUserLoading) return <div className="flex h-screen items-center justify-center bg-white"><Loader2 className="w-10 h-10 animate-spin text-primary" /></div>;

  return (
    <div className="space-y-6 w-full max-w-7xl mx-auto" dir="rtl">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-900">{activeTab === 'inventory' ? 'مخزون المواد' : 'طلبات الصرف'}</h2>
          <p className="text-slate-500 text-sm">{activeCategoryId ? categories?.find(c => c.id === activeCategoryId)?.name : 'عرض كافة البيانات والمواقع'}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="bg-white border rounded-2xl p-1 h-12 shadow-sm">
            <TabsList className="bg-transparent">
              <TabsTrigger value="inventory" className="rounded-xl px-6 md:px-8">المخزن</TabsTrigger>
              <TabsTrigger value="requests" className="rounded-xl px-6 md:px-8">الطلبات</TabsTrigger>
            </TabsList>
          </Tabs>
          {isAdmin && activeTab === 'inventory' && (
            <Button onClick={() => setIsAddDialogOpen(true)} className="h-12 rounded-2xl bg-primary hover:bg-primary/90 shadow-lg px-6 gap-2">
              <Plus className="w-5 h-5" /> <span className="hidden sm:inline">إضافة صنف</span>
            </Button>
          )}
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 mb-6">
        <div className="relative flex-[2]">
          <Search className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <Input 
            placeholder="البحث عن المواد..." 
            className="pr-10 bg-white border-slate-200 rounded-2xl h-12 focus:ring-primary/10" 
            value={searchTerm} 
            onChange={(e) => setSearchTerm(e.target.value)} 
          />
        </div>
        
        <div className="flex-[1]">
          <Select value={locationFilter} onValueChange={setLocationFilter}>
            <SelectTrigger className="h-12 rounded-2xl bg-white border-slate-200">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-slate-400" />
                <SelectValue placeholder="تصفية حسب الموقع" />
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

        <div className="flex gap-2 overflow-x-auto pb-2 md:pb-0 hide-scrollbar flex-[2]">
          <Button 
            variant={activeCategoryId === null ? "default" : "outline"} 
            className="rounded-2xl h-12 px-6 whitespace-nowrap"
            onClick={() => setActiveCategoryId(null)}
          >
            الكل
          </Button>
          {categories?.map(cat => (
            <Button 
              key={cat.id}
              variant={activeCategoryId === cat.id ? "default" : "outline"} 
              className="rounded-2xl h-12 px-6 whitespace-nowrap"
              onClick={() => setActiveCategoryId(cat.id)}
            >
              {cat.name}
            </Button>
          ))}
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsContent value="inventory" className="m-0 space-y-4">
          <div className="hidden md:block">
            <Card className="rounded-3xl border-none shadow-xl overflow-hidden bg-white">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead className="text-right font-bold py-6">اسم المادة</TableHead>
                    <TableHead className="text-right font-bold">التصنيف</TableHead>
                    <TableHead className="text-right font-bold">الموقع</TableHead>
                    <TableHead className="text-right font-bold">الكمية</TableHead>
                    <TableHead className="text-right font-bold">سعر الوحدة</TableHead>
                    <TableHead className="text-center font-bold">الإجراءات</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isProdsLoading ? <TableRow><TableCell colSpan={6} className="h-64 text-center"><Loader2 className="w-10 h-10 animate-spin mx-auto opacity-20" /></TableCell></TableRow>
                  : filteredProducts.length === 0 ? <TableRow><TableCell colSpan={6} className="h-64 text-center text-slate-400">لا توجد أصناف تطابق البحث</TableCell></TableRow>
                  : filteredProducts.map(product => (
                    <TableRow key={product.id} className="hover:bg-slate-50/50 group">
                      <TableCell className="py-6">
                        <div className="flex flex-col">
                          <span className="font-bold text-slate-900">{product.name}</span>
                          <span className="text-[11px] text-slate-400 truncate max-w-xs">{product.description}</span>
                        </div>
                      </TableCell>
                      <TableCell><Badge variant="secondary" className="bg-slate-100 text-slate-600 border-none">{categories?.find(c => c.id === product.categoryId)?.name || "عام"}</Badge></TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-slate-600">
                          <MapPin className="w-3 h-3 text-primary" />
                          <span className="text-xs font-medium">{product.location}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <span className={`text-xl font-black ${Number(product.quantity) <= LOW_STOCK_THRESHOLD ? 'text-red-600' : 'text-slate-900'}`}>{product.quantity}</span>
                          <span className="text-xs text-slate-400 font-bold">{product.unitOfMeasure}</span>
                          {Number(product.quantity) <= LOW_STOCK_THRESHOLD && <AlertTriangle className="w-4 h-4 text-red-500" />}
                        </div>
                      </TableCell>
                      <TableCell className="font-bold text-slate-700">{product.price?.toLocaleString()} ر.س</TableCell>
                      <TableCell>
                        <div className="flex items-center justify-center gap-2">
                          <Button onClick={() => {setSelectedProduct(product); setIsRequestDialogOpen(true); setRequestLocation(product.location);}} variant="outline" size="sm" className="bg-blue-50 text-blue-600 hover:bg-blue-600 hover:text-white rounded-xl gap-2 font-bold h-9">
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
          </div>

          <div className="md:hidden space-y-4">
            {isProdsLoading ? <div className="flex justify-center p-12"><Loader2 className="w-8 h-8 animate-spin text-slate-200" /></div>
            : filteredProducts.length === 0 ? <div className="text-center p-12 text-slate-400">لا توجد أصناف</div>
            : filteredProducts.map(product => (
              <Card key={product.id} className="rounded-2xl border-none shadow-sm p-4">
                <div className="flex justify-between items-start mb-3">
                  <div className="flex flex-col">
                    <span className="font-bold text-slate-900">{product.name}</span>
                    <div className="flex items-center gap-1 text-xs text-slate-400">
                       <MapPin className="w-3 h-3" />
                       <span>{product.location}</span>
                    </div>
                  </div>
                  <Badge className={Number(product.quantity) <= LOW_STOCK_THRESHOLD ? "bg-red-50 text-red-600 border-red-100" : "bg-emerald-50 text-emerald-600 border-emerald-100"}>
                    {product.quantity} {product.unitOfMeasure}
                  </Badge>
                </div>
                <div className="flex gap-2">
                  <Button onClick={() => {setSelectedProduct(product); setIsRequestDialogOpen(true); setRequestLocation(product.location);}} className="flex-1 bg-blue-600 rounded-xl h-10 text-xs font-bold gap-2">
                    <SendHorizontal className="w-4 h-4" /> طلب صرف
                  </Button>
                  {isAdmin && (
                    <Button variant="outline" size="icon" className="text-red-500 border-red-100 rounded-xl h-10 w-10" onClick={() => deleteDocumentNonBlocking(doc(firestore, 'categories', product.categoryId, 'products', product.id))}>
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="requests" className="m-0 space-y-4">
           <div className="hidden md:block">
            <Card className="rounded-3xl border-none shadow-xl overflow-hidden bg-white">
              <Table>
                <TableHeader className="bg-slate-50">
                  <TableRow>
                    <TableHead className="text-right font-bold py-6">المادة</TableHead>
                    <TableHead className="text-right font-bold">الكمية</TableHead>
                    <TableHead className="text-right font-bold">كود المشروع</TableHead>
                    <TableHead className="text-right font-bold">الموقع الموجه إليه</TableHead>
                    <TableHead className="text-right font-bold">الحالة</TableHead>
                    {isAdmin && <TableHead className="text-center font-bold">الإجراء</TableHead>}
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {isRequestsLoading ? <TableRow><TableCell colSpan={6} className="h-64 text-center"><Loader2 className="w-10 h-10 animate-spin mx-auto opacity-20" /></TableCell></TableRow>
                  : requests?.length === 0 ? <TableRow><TableCell colSpan={6} className="h-64 text-center text-slate-400">لا توجد طلبات</TableCell></TableRow>
                  : [...(requests || [])].sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0)).map(request => (
                    <TableRow key={request.id}>
                      <TableCell className="py-6 font-bold">{request.productName}</TableCell>
                      <TableCell className="font-bold text-blue-600">{request.quantity}</TableCell>
                      <TableCell className="text-xs text-slate-500 font-bold">{request.projectCode}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-xs text-slate-500">
                          <MapPin className="w-3 h-3" />
                          <span>{request.location}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={cn(
                          "gap-1",
                          request.status === 'Pending' && "bg-amber-50 text-amber-700 border-amber-100",
                          request.status === 'Approved' && "bg-emerald-50 text-emerald-700 border-emerald-100",
                          request.status === 'ForwardedToProcurement' && "bg-orange-50 text-orange-700 border-orange-100"
                        )}>
                          {request.status === 'Pending' && <Clock className="w-3 h-3" />}
                          {request.status === 'Approved' && <CheckCircle2 className="w-3 h-3" />}
                          {request.status === 'ForwardedToProcurement' && <ShoppingBag className="w-3 h-3" />}
                          {request.status === 'Pending' ? "قيد المراجعة" : request.status === 'Approved' ? "تم الاعتماد" : "للمشتريات"}
                        </Badge>
                      </TableCell>
                      {isAdmin && (
                        <TableCell className="text-center">
                          {request.status === 'Pending' ? (
                            <div className="flex items-center justify-center gap-2">
                              <Button size="sm" className="bg-emerald-600 hover:bg-emerald-700 rounded-xl" onClick={() => handleApproveRequest(request)}>موافقة</Button>
                              <Button size="sm" variant="outline" className="text-orange-600 border-orange-100 rounded-xl" onClick={() => {
                                updateDocumentNonBlocking(doc(firestore, 'requests', request.id), { status: 'ForwardedToProcurement', updatedAt: serverTimestamp() });
                                addDocumentNonBlocking(collection(firestore, 'purchase_requests'), { productName: request.productName, quantity: Number(request.quantity), status: 'Pending', requestId: request.id, createdAt: serverTimestamp(), updatedAt: serverTimestamp() });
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
          </div>
        </TabsContent>
      </Tabs>

      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="w-[95vw] max-w-[500px] rounded-3xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-xl md:text-2xl font-black text-slate-900">إضافة صنف جديد</DialogTitle>
            <DialogDescription>أدخل تفاصيل الخامة لإضافتها للمخزن</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="space-y-1.5"><Label className="font-bold">التصنيف</Label>
              <Select onValueChange={setFormCategoryId} value={formCategoryId}>
                <SelectTrigger className="h-11 rounded-xl"><SelectValue placeholder="اختر التصنيف" /></SelectTrigger>
                <SelectContent className="rounded-xl">{categories?.map(cat => <SelectItem key={cat.id} value={cat.id}>{cat.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5"><Label className="font-bold">اسم المادة</Label><Input className="h-11 rounded-xl" value={newProdName} onChange={(e) => setNewProdName(e.target.value)} /></div>
            
            <div className="space-y-1.5">
              <Label className="font-bold">الموقع (موقع التجمع، موقع العاصمة...)</Label>
              <Input 
                className="h-11 rounded-xl" 
                placeholder="أدخل اسم الموقع"
                value={newProdLocation} 
                onChange={(e) => setNewProdLocation(e.target.value)} 
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5"><Label className="font-bold">الكمية</Label><Input className="h-11 rounded-xl" type="number" value={newProdQty} onChange={(e) => setNewProdQty(Number(e.target.value))} /></div>
              <div className="space-y-1.5"><Label className="font-bold">سعر الوحدة (ر.س)</Label><Input className="h-11 rounded-xl" type="number" value={newProdPrice} onChange={(e) => setNewProdPrice(Number(e.target.value))} /></div>
            </div>
            <div className="space-y-1.5"><Label className="font-bold">الوحدة</Label>
              <Select onValueChange={setNewProdUnit} value={newProdUnit}>
                <SelectTrigger className="h-11 rounded-xl"><SelectValue /></SelectTrigger>
                <SelectContent className="rounded-xl">{UNITS.map(u => <SelectItem key={u.id} value={u.id}>{u.name}</SelectItem>)}</SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter><Button onClick={handleAddProduct} className="bg-slate-900 w-full h-12 md:h-14 rounded-2xl text-base md:text-lg font-black shadow-lg">حفظ في المخزن</Button></DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={isRequestDialogOpen} onOpenChange={setIsRequestDialogOpen}>
        <DialogContent className="w-[95vw] max-w-[420px] rounded-3xl" dir="rtl">
          <DialogHeader>
            <DialogTitle className="text-xl md:text-2xl font-black flex items-center gap-3"><SendHorizontal className="w-5 h-5 md:w-6 md:h-6 text-blue-600" /> طلب صرف مواد</DialogTitle>
            <DialogDescription>أدخل الكمية وتفاصيل الموقع لطلب الصرف</DialogDescription>
          </DialogHeader>
          <div className="grid gap-4 py-4">
            <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100">
              <p className="text-xs text-blue-600 font-bold mb-1">المادة المختارة:</p>
              <p className="text-lg font-black text-slate-900">{selectedProduct?.name}</p>
              <div className="flex justify-between items-center mt-1">
                <p className="text-[10px] text-blue-400">الرصيد: {selectedProduct?.quantity} {selectedProduct?.unitOfMeasure}</p>
                <p className="text-[10px] text-blue-400 font-bold">الموقع الحالي: {selectedProduct?.location}</p>
              </div>
            </div>
            <div className="space-y-1.5"><Label className="font-bold">الكمية المطلوبة</Label><Input className="h-11 rounded-xl" type="number" min="1" value={requestQty} onChange={(e) => setRequestQty(Number(e.target.value))} /></div>
            <div className="space-y-1.5"><Label className="font-bold">كود المشروع / اسم الموقع الموجه إليه</Label><Input className="h-11 rounded-xl" placeholder="مثال: PRJ-2024-X" value={projectCode} onChange={(e) => setProjectCode(e.target.value)} /></div>
            <div className="space-y-1.5"><Label className="font-bold">موقع العمل (للتأكيد)</Label><Input className="h-11 rounded-xl" placeholder="مثلاً: موقع العاصمة" value={requestLocation} onChange={(e) => setRequestLocation(e.target.value)} /></div>
          </div>
          <DialogFooter><Button onClick={() => {
            if (!requestQty || !projectCode || !requestLocation) return;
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
            toast({ title: "تم إرسال الطلب بنجاح" });
            setIsRequestDialogOpen(false);
          }} className="bg-blue-600 hover:bg-blue-700 w-full h-12 md:h-14 rounded-2xl text-base md:text-lg font-black shadow-lg">إرسال طلب الصرف</Button></DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
