import type { Metadata, Viewport } from 'next';
import { Bricolage_Grotesque, DM_Sans } from 'next/font/google';
import './globals.css';

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--font-display',
  weight: ['500', '600', '700', '800'],
});

const dmSans = DM_Sans({
  subsets: ['latin'],
  variable: '--font-sans',
  weight: ['400', '500', '600', '700'],
});

export const metadata: Metadata = {
  title: 'TEAM FRI(END)S • Check-in & Organização',
  description: 'Central de check-in, playlists e dinâmicas do TEAM FRI(END)S',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#FCE4EC',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${bricolage.variable} ${dmSans.variable}`}>
      <body className="font-sans antialiased text-[#4A0E2A] min-h-dvh w-full overflow-x-clip selection:bg-pink-200 selection:text-[#5B1032]">
        {/* Camada fixa dedicada para funcionar liso no Safari iOS e Chrome Android */}
        <div aria-hidden="true" className="fixed inset-0 -z-10 friends-bg pointer-events-none" />
        {children}
      </body>
    </html>
  );
}