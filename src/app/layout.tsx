import type { Metadata } from 'next';
import { Inter, Plus_Jakarta_Sans, JetBrains_Mono, Cormorant_Garamond } from 'next/font/google';
import { ThemeProvider } from '@/components/ThemeProvider';
import { CommandPalette } from '@/components/CommandPalette';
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
  title: 'StudySquad — Global Interactive Engineering Campus',
  description:
    '100% Free worldwide interactive 3D engineering campus & 4-floor architectural study library: 4-seat voice-isolated tables, open-access textbooks, drivable campus fleet, synced Pomodoro, and real-time study spaces.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${jakarta.variable} ${jetbrains.variable} ${cormorant.variable} dark`}
    >
      <body className="relative min-h-screen text-[#F4F5F7] antialiased selection:bg-amber-500/30 selection:text-amber-100">
        <ThemeProvider>
          <CommandPalette />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
