'use client';

import { createContext, useState, type ReactNode } from 'react';
import {
  createAdminSessionStore,
  type AdminSessionStoreApi,
} from './store';

export const AdminSessionStoreContext = createContext<AdminSessionStoreApi | null>(null);

interface AdminSessionProviderProps {
  slug: string;
  children: ReactNode;
}

export function AdminSessionProvider({ slug, children }: AdminSessionProviderProps) {
  const [store] = useState(() => createAdminSessionStore(slug));

  return (
    <AdminSessionStoreContext.Provider value={store}>
      {children}
    </AdminSessionStoreContext.Provider>
  );
}
