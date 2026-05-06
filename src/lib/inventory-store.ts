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
  { id: 'loc-site-c', name: 'موقع مشروع البنية التحتية (ج)', type: 'site', description: 'موقع تمديدات المرافق والخدمات' },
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
