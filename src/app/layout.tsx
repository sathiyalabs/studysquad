import { MilestoneToaster } from '@/components/feedback/MilestoneToaster';
import type { Metadata, Viewport } from 'next';
import { Inter, Plus_Jakarta_Sans, JetBrains_Mono, Cormorant_Garamond } from 'next/font/google';
import { SITE } from '@/config/site.config';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-jakarta',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
  display: 'swap',
});

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-serif',
  display: 'swap',
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE.url),
  title: {
    default: `${SITE.name}: study together, from any campus`,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: {
    type: 'website',
    siteName: SITE.name,
    title: `${SITE.name}: study together, from any campus`,
    description: SITE.description,
    images: [{ url: '/media/film-poster.webp', width: 1920, height: 1080, alt: 'StudySquad. Quietly brilliant.' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: `${SITE.name}: study together, from any campus`,
    description: SITE.description,
    images: ['/media/film-poster.webp'],
  },
};

export const viewport: Viewport = {
  themeColor: '#f4f2f0',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jakarta.variable} ${jetbrains.variable} ${cormorant.variable}`}
    >
      <body className="relative min-h-screen antialiased">
        {children}
        <MilestoneToaster />
      </body>
    </html>
  );
}
