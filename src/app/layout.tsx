import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'HR Development Hub',
  description: 'Piattaforma di Human Capital Development riservata all’area Risorse Umane',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="it">
      <body className="antialiased font-sans">{children}</body>
    </html>
  );
}
