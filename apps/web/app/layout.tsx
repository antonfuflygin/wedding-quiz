import type { Metadata, Viewport } from 'next';
import '@/shared/styles/globals.css';

export const metadata: Metadata = {
  title: 'Свадебный квиз',
  description: 'Интерактивный свадебный квиз в реальном времени',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ru">
      <body>{children}</body>
    </html>
  );
}
