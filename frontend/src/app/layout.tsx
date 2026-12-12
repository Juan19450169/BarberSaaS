import type { ReactNode } from 'react';
import type { Metadata } from 'next';
import { Providers } from './providers'; 

export const metadata: Metadata = {
  title: 'Barber SaaS',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="es">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}