import { MilestoneToaster } from '@/components/feedback/MilestoneToaster';
import type { Metadata, Viewport } from 'next';
import { Hind, Literata, JetBrains_Mono } from 'next/font/google';
import { SITE } from '@/config/site.config';
import './globals.css';

// Hind (Indian Type Foundry) for the interface and body text; Literata, a typeface drawn for
// long reading on screens, for headings and book titles; JetBrains Mono only for code.
const hind = Hind({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-hind',
  display: 'swap',
});

const literata = Literata({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  style: ['normal', 'italic'],
  variable: '--font-literata',
  display: 'swap',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-jetbrains',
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
  themeColor: '#1c2747',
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
      className={`${hind.variable} ${literata.variable} ${jetbrains.variable}`}
    >
      <body className="relative min-h-screen antialiased">
        {children}
        <MilestoneToaster />
      </body>
    </html>
  );
}
