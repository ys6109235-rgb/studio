
'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth, initiateEmailSignIn } from '@/firebase';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Layers, Loader2, ArrowRight } from 'lucide-react';
import Link from 'next/link';
import { useToast } from '@/hooks/use-toast';

export default function LoginPage() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const auth = useAuth();
  const router = useRouter();
  const { toast } = useToast();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    try {
      // استخدام الوظيفة غير المنعزلة التي تم توفيرها مسبقاً
      initiateEmailSignIn(auth, email, password);
      // ملاحظة: بما أنها غير منعزلة، سننتظر قليلاً أو نعتمد على مراقب الحالة في التوجيه
      // لكن لغرض تجربة المستخدم سنقوم بالتوجيه بعد تأخير بسيط أو نجاح العملية
      toast({
        title: "جاري التحقق",
        description: "يتم الآن تسجيل دخولك إلى النظام...",
      });
      setTimeout(() => {
        router.push('/');
      }, 1500);
    } catch (error: any) {
      toast({
        variant: "destructive",
        title: "خطأ في الدخول",
        description: "يرجى التأكد من البريد الإلكتروني وكلمة المرور.",
      });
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
          <p className="text-muted-foreground">نظام إدارة مخزون المقاولات المتقدم</p>
        </div>

        <Card className="border-none shadow-2xl rounded-3xl overflow-hidden">
          <CardHeader className="bg-white pb-2">
            <CardTitle className="text-2xl font-bold text-center">تسجيل الدخول</CardTitle>
            <CardDescription className="text-center">ادخل بياناتك للوصول لصلاحيات الإدارة</CardDescription>
          </CardHeader>
          <CardContent className="bg-white p-8">
            <form onSubmit={handleLogin} className="space-y-6">
              <div className="space-y-2 text-right">
                <Label htmlFor="email">البريد الإلكتروني</Label>
                <Input 
                  id="email" 
                  type="email" 
                  placeholder="name@company.com" 
                  required 
                  className="rounded-xl h-12"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="space-y-2 text-right">
                <div className="flex justify-between">
                  <Link href="#" className="text-xs text-primary hover:underline">نسيت كلمة المرور؟</Link>
                  <Label htmlFor="password">كلمة المرور</Label>
                </div>
                <Input 
                  id="password" 
                  type="password" 
                  required 
                  className="rounded-xl h-12"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>
              <Button 
                type="submit" 
                className="w-full h-12 rounded-xl text-lg font-bold bg-primary hover:bg-primary/90 transition-all"
                disabled={isLoading}
              >
                {isLoading ? <Loader2 className="animate-spin" /> : 'دخول'}
              </Button>
            </form>
          </CardContent>
          <CardFooter className="bg-slate-50 border-t p-6 flex justify-center">
            <Link href="/" className="flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors">
              <ArrowRight className="w-4 h-4" />
              <span>العودة للوحة العرض (للقراءة فقط)</span>
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
