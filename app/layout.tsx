import type { Metadata } from 'next';
import { Fraunces, Inter } from 'next/font/google';
import './globals.css';
import WhatsAppButton from '@/components/WhatsAppButton';

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: {
    default: 'Kaagaz — handwritten assignments & project reports in Hyderabad',
    template: '%s · Kaagaz',
  },
  description:
    'A small handwriting studio in Hyderabad. Assignments and project reports written by hand, with fixed pricing and pickup across the city.',
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'
  ),
  openGraph: {
    title: 'Kaagaz — handwritten assignments & project reports in Hyderabad',
    description:
      'Handwritten assignments and project reports. 50 active orders at a time, fixed pricing, pickup across Hyderabad.',
    type: 'website',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${fraunces.variable} ${inter.variable}`}>
      <body className="paper-texture">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
        <WhatsAppButton />
      </body>
    </html>
  );
}
