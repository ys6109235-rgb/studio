"use client";

import { useState, useEffect } from 'react';

export interface Product {
  id: string;
  name: string;
  description: string;
  quantity: number;
  categoryId: string;
  createdAt: number;
  unitOfMeasure?: string;
  projectLocation?: string; // سيشير الآن إلى معرف الموقع
  supplierName?: string;
  equipmentStatus?: string;
  lastInspectionDate?: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
}

export interface Location {
  id: string;
  name: string;
  type: 'warehouse' | 'site';
  description: string;
}

const DEFAULT_CATEGORIES: Category[] = [
  { id: '1', name: 'مواد البناء الأساسية', icon: 'Construction' },
  { id: '2', name: 'المعدات الثقيلة', icon: 'Truck' },
  { id: '3', name: 'الأدوات الكهربائية', icon: 'Zap' },
  { id: '4', name: 'مهمات السلامة والصحة المهنية', icon: 'ShieldCheck' },
  { id: '5', name: 'قطع الغيار', icon: 'Settings' },
];

const DEFAULT_LOCATIONS: Location[] = [
  { id: 'loc-main', name: 'المخزن المركزي - المنطقة الصناعية', type: 'warehouse', description: 'المستودع الرئيسي وتشوينات المواد الخام' },
  { id: 'loc-site-a', name: 'موقع مشروع البرج السكني (أ)', type: 'site', description: 'الموقع الإنشائي في شمال المدينة' },
  { id: 'loc-site-b', name: 'موقع مشروع مجمع المكاتب (ب)', type: 'site', description: 'الموقع الإنشائي في وسط المدينة' },
  { id: 'loc-site-c', name: 'موقع مشروع البنية التحتية (ج)', type: 'موقع', description: 'موقع تمديدات المرافق والخدمات' },
];

const INITIAL_PRODUCTS: Product[] = [
  {
    id: 'p1',
    name: 'حديد تسليح 12مم',
    description: 'أسياخ حديد تسليح عالية المقاومة، درجة B500B-R طبقاً للمواصفات القياسية. طول السيخ 12 متر. يستخدم في تسليح البلاطات والكمرات لضمان متانة الهيكل الإنشائي.',
    quantity: 25,
    categoryId: '1',
    unitOfMeasure: 'طن',
    projectLocation: 'loc-main',
    supplierName: 'عز الدخيلة للصلب',
    createdAt: Date.now()
  },
  {
    id: 'p2',
    name: 'أسمنت بورتلاندي عادي',
    description: 'أسمنت بورتلاندي رتبة 42.5N معبأ في أكياس 50 كجم. متوافق مع المواصفات القياسية المصرية والأوروبية. يمتاز بزمن شك ابتدائي مثالي وقوة ضغط عالية.',
    quantity: 500,
    categoryId: '1',
    unitOfMeasure: 'حبة',
    projectLocation: 'loc-main',
    supplierName: 'أسمنت لافارج',
    createdAt: Date.now()
  },
  {
    id: 'p3',
    name: 'كابلات كهرباء نحاس 4 مم',
    description: 'كابلات نحاسية معزولة PVC، مقطع عرضي 4 مم². موصلات نحاسية نقية 99.9%. مناسبة لتمديدات القوى والبرايز وتتحمل درجات حرارة تشغيل تصل إلى 70 درجة مئوية.',
    quantity: 15,
    categoryId: '3',
    unitOfMeasure: 'لفة',
    projectLocation: 'loc-site-a',
    supplierName: 'السويدي للكابلات',
    createdAt: Date.now()
  },
  {
    id: 'p4',
    name: 'طوب أسمنتي مصمت 25سم',
    description: 'طوب أسمنتي مصمت مقاس 25×12×6 سم. يتميز بمقاومة عالية للكسر وامتصاص منخفض للماء. مثالي لأعمال بناء الحوائط الحاملة والأسوار.',
    quantity: 2000,
    categoryId: '1',
    unitOfMeasure: 'حبة',
    projectLocation: 'loc-site-b',
    supplierName: 'مصنع الطوب الحديث',
    createdAt: Date.now()
  },
  {
    id: 'p5',
    name: 'مواسير PVC قطر 4 بوصة',
    description: 'مواسير صرف صحي بلاستيك (PVC) قطر 4 بوصة، سمك 3.2 مم (Class 4). مقاومة للكيماويات والصدأ، وتتحمل ضغوط العمل الشاقة في تمديدات الصرف.',
    quantity: 80,
    categoryId: '1',
    unitOfMeasure: 'متر',
    projectLocation: 'loc-site-c',
    supplierName: 'شركة الشريف للبلاستيك',
    createdAt: Date.now()
  }
];

export function useInventory() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const savedCategories = localStorage.getItem('partvault_categories');
    const savedProducts = localStorage.getItem('partvault_products');
    const savedLocations = localStorage.getItem('partvault_locations');

    if (savedCategories) {
      setCategories(JSON.parse(savedCategories));
    } else {
      setCategories(DEFAULT_CATEGORIES);
    }

    if (savedProducts) {
      setProducts(JSON.parse(savedProducts));
    } else {
      setProducts(INITIAL_PRODUCTS);
    }

    if (savedLocations) {
      setLocations(JSON.parse(savedLocations));
    } else {
      setLocations(DEFAULT_LOCATIONS);
    }

    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('partvault_categories', JSON.stringify(categories));
      localStorage.setItem('partvault_products', JSON.stringify(products));
      localStorage.setItem('partvault_locations', JSON.stringify(locations));
    }
  }, [categories, products, locations, isLoaded]);

  const addCategory = (name: string) => {
    const newCategory: Category = {
      id: Date.now().toString(),
      name,
      icon: 'Folder',
    };
    setCategories([...categories, newCategory]);
  };

  const deleteCategory = (id: string) => {
    setCategories(categories.filter(c => c.id !== id));
    setProducts(products.filter(p => p.categoryId !== id));
  };

  const addProduct = (product: Omit<Product, 'id' | 'createdAt'>) => {
    const newProduct: Product = {
      ...product,
      id: Date.now().toString(),
      createdAt: Date.now(),
    };
    setProducts([...products, newProduct]);
  };

  const updateProduct = (id: string, updates: Partial<Product>) => {
    setProducts(products.map(p => p.id === id ? { ...p, ...updates } : p));
  };

  const deleteProduct = (id: string) => {
    setProducts(products.filter(p => p.id !== id));
  };

  return {
    categories,
    products,
    locations,
    addCategory,
    deleteCategory,
    addProduct,
    updateProduct,
    deleteProduct,
    isLoaded
  };
}
