import type { Metadata } from 'next';
import { ThemeProvider } from '@/components/ThemeProvider';
import { CommandPalette } from '@/components/CommandPalette';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen text-white selection:bg-amber-500/30">
      <ThemeProvider>
        <CommandPalette />
        {children}
      </ThemeProvider>
    </div>
  );
}
