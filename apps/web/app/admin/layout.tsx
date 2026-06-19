'use client';

import { AdminAuthGate } from '@/widgets/admin-auth-gate';

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return <AdminAuthGate>{children}</AdminAuthGate>;
}
