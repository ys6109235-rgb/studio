
'use client';

import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, useFirestore, initiateEmailSignUp, useUser } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Layers, Loader2, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';

export default function SignupPage() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState('Engineer');
  const [isLoading, setIsLoading] = useState(false);
  const auth = useAuth();
  const db = useFirestore();
  const router = useRouter();
  const { user } = useUser();
  const { toast } = useToast();

  // تتبع حالة التسجيل لحفظ البيانات في Firestore بعد نجاح إنشاء الحساب
  useEffect(() => {
    if (user && isLoading) {
      const saveUserProfile = async () => {
        try {
          await setDoc(doc(db, 'users', user.uid), {
            uid: user.uid,
            displayName: name,
            email: user.email,
            role: role,
            createdAt: serverTimestamp()
          });
          
          toast({ title: "تم إنشاء الحساب", description: "مرحباً بك في نظام PartVault" });
          
          // التوجيه بناءً على الدور
          if (role === 'Engineer') router.push('/inventory');
          else if (role === 'Storekeeper') router.push('/');
          else if (role === 'Procurement') router.push('/purchases');
          else router.push('/');
          
        } catch (error) {
          console.error("Error saving profile:", error);
        } finally {
          setIsLoading(false);
        }
      };
      saveUserProfile();
    }
  }, [user, isLoading, db, name, role, router, toast]);

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !email || !password || !role) {
      toast({ variant: "destructive", title: "خطأ", description: "يرجى ملء جميع البيانات" });
      return;
    }
    setIsLoading(true);
    try {
      initiateEmailSignUp(auth, email, password);
    } catch (error: any) {
      toast({ variant: "destructive", title: "خطأ في التسجيل", description: error.message });
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#f8fafc] p-4 font-body" dir="rtl">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center space-y-2">
          <div className="flex justify-center">
            <div className="bg-primary text-white p-3 rounded-2xl shadow-xl">
              <Layers className="w-8 h-8" />
            </div>
          </div>
          <h1 className="text-3xl font-black text-primary">PartVault</h1>
          <p className="text-muted-foreground">إنشاء حساب جديد في نظام المخزون</p>
        </div>

        <Card className="border-none shadow-2xl rounded-3xl overflow-hidden">
          <CardHeader className="bg-white pb-2">
            <CardTitle className="text-2xl font-bold text-center">التسجيل</CardTitle>
            <CardDescription className="text-center">أدخل بياناتك للانضمام لفريق العمل</CardDescription>
          </CardHeader>
          <CardContent className="bg-white p-8">
            <form onSubmit={handleSignup} className="space-y-4">
              <div className="space-y-2 text-right">
                <Label htmlFor="name">الاسم الكامل</Label>
                <Input 
                  id="name" 
                  placeholder="الاسم الثلاثي" 
                  required 
                  className="rounded-xl h-11"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div className="space-y-2 text-right">
                <Label htmlFor="email">البريد الإلكتروني</Label>
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="name@company.com" 
                  required 
                  className="rounded-xl h-11"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-2 text-right">
                <Label htmlFor="password">كلمة المرور</Label>
                <Input 
                  id="password" 
                  type="password" 
                  required 
                  className="rounded-xl h-11"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <div className="space-y-2 text-right">
                <Label htmlFor="role">المسمى الوظيفي / الدور</Label>
                <Select value={role} onValueChange={setRole}>
                  <SelectTrigger className="h-11 rounded-xl">
                    <SelectValue placeholder="اختر تخصصك" />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl">
                    <SelectItem value="Engineer">مهندس موقع</SelectItem>
                    <SelectItem value="Storekeeper">أمين مخزن</SelectItem>
                    <SelectItem value="Procurement">مسؤول مشتريات</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <Button 
                type="submit" 
                className="w-full h-12 mt-4 rounded-xl text-lg font-bold bg-primary hover:bg-primary/90 transition-all"
                disabled={isLoading}
              >
                {isLoading ? <Loader2 className="animate-spin" /> : 'إنشاء الحساب'}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="bg-slate-50 border-t p-6 flex flex-col gap-4">
            <p className="text-sm text-muted-foreground text-center">
              لديك حساب بالفعل؟ <Link href="/login" className="text-primary font-bold hover:underline">سجل دخولك من هنا</Link>
            </p>
            <Link href="/" className="flex items-center gap-2 text-xs text-muted-foreground hover:text-primary transition-colors">
              <ArrowRight className="w-4 h-4" />
              <span>العودة للوحة الرئيسية</span>
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
