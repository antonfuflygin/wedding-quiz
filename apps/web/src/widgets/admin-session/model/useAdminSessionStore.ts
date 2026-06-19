'use client';

import { useContext } from 'react';
import { useStore } from 'zustand';
import { AdminSessionStoreContext } from './AdminSessionProvider';
import type { AdminSessionStore, AdminSessionStoreApi } from './store';

export function useAdminSessionStoreApi(): AdminSessionStoreApi {
  const store = useContext(AdminSessionStoreContext);
  if (!store) {
    throw new Error('useAdminSessionStoreApi must be used within AdminSessionProvider');
  }
  return store;
}

export function useAdminSessionStore<T>(selector: (state: AdminSessionStore) => T): T {
  const store = useAdminSessionStoreApi();
  return useStore(store, selector);
}
