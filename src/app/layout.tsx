import type { Metadata } from 'next';
import { Cairo, Poppins } from 'next/font/google';
import './globals.css';

const cairo = Cairo({
  subsets: ['arabic', 'latin'],
  variable: '--font-cairo',
});

const poppins = Poppins({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-poppins',
});

export const metadata: Metadata = {
  title: 'بياعين | Bayya3een — لوحة التاجر',
  description: 'إدارة منتجات التاجر والطلبات والاشتراك على منصة بياعين',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} ${poppins.variable}`}>
      <body className="antialiased">{children}</body>
    </html>
  );
}
