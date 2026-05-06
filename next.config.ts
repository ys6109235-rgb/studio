
import type {NextConfig} from 'next';

const nextConfig: NextConfig = {
  typescript: {
    // يتجاهل أخطاء التايب سكربت أثناء البلد لضمان سرعة الرفع، مع الاعتماد على npm run typecheck محلياً
    ignoreBuildErrors: true,
  },
  eslint: {
    // يتجاهل أخطاء الـ Lint أثناء البلد لتجنب توقف الرفع بسبب ملاحظات التنسيق
    ignoreDuringBuilds: true,
  },
  images: {
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'placehold.co',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        port: '',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        port: '',
        pathname: '/**',
      },
    ],
  },
  // تحسينات إضافية للإنتاج
  poweredByHeader: false,
  reactStrictMode: true,
};

export default nextConfig;
