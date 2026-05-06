"use client";

import { useState, useEffect } from 'react';

export interface Product {
  id: string;
  name: string;
  description: string;
  quantity: number;
  categoryId: string;
  createdAt: number;
  // الحقول الإضافية الجديدة
  unitOfMeasure?: string;
  projectLocation?: string;
  supplierName?: string;
  equipmentStatus?: string;
  lastInspectionDate?: string;
}

export interface Category {
  id: string;
  name: string;
  icon: string;
}

const DEFAULT_CATEGORIES: Category[] = [
  { id: '1', name: 'مواد البناء الأساسية', icon: 'Construction' },
  { id: '2', name: 'المعدات الثقيلة', icon: 'Truck' },
  { id: '3', name: 'الأدوات الكهربائية', icon: 'Zap' },
  { id: '4', name: 'مهمات السلامة والصحة المهنية', icon: 'ShieldCheck' },
  { id: '5', name: 'قطع الغيار', icon: 'Settings' },
];

export function useInventory() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    const savedCategories = localStorage.getItem('partvault_categories');
    const savedProducts = localStorage.getItem('partvault_products');

    if (savedCategories) {
      setCategories(JSON.parse(savedCategories));
    } else {
      setCategories(DEFAULT_CATEGORIES);
    }

    if (savedProducts) {
      setProducts(JSON.parse(savedProducts));
    }

    setIsLoaded(true);
  }, []);

  useEffect(() => {
    if (isLoaded) {
      localStorage.setItem('partvault_categories', JSON.stringify(categories));
      localStorage.setItem('partvault_products', JSON.stringify(products));
    }
  }, [categories, products, isLoaded]);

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
    addCategory,
    deleteCategory,
    addProduct,
    updateProduct,
    deleteProduct,
    isLoaded
  };
}
