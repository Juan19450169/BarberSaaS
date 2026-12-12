'use client';

import type { ReactNode } from 'react';
import { SessionGuard } from '@/features/auth/SessionGuard';
import { AppShell } from '@/features/shell/AppShell';

export default function AppLayout({ children }: { children: ReactNode }) {
  return (
    <SessionGuard>
      <AppShell>{children}</AppShell>
    </SessionGuard>
  );
}