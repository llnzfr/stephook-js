import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { StepHook } from './stephook';

export const metadata: Metadata = { title: 'Book a visit' };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>
        {/* One init for every route: the layout stays mounted as the visitor moves between them. */}
        <StepHook />
        {children}
      </body>
    </html>
  );
}
