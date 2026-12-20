import type { Metadata } from 'next';
import { ThemeProvider } from '@/components/ThemeProvider';
import { CommandPalette } from '@/components/CommandPalette';

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="dark min-h-screen text-[#F4F5F7] selection:bg-amber-500/30 selection:text-amber-100">
      <ThemeProvider>
        <CommandPalette />
        {children}
      </ThemeProvider>
    </div>
  );
}
