'use client';

import { createContext, Fragment, useContext, useEffect, useState, type ReactNode } from 'react';
import { toast } from 'sonner';

export const TENANTS = ['Foyer Technology Pvt. Ltd.', 'Aana Solutions', 'NOVAC Technologies', 'Vyabi Solutions'];

const SettingsTenant = createContext({ tenant: TENANTS[0], setTenant: (_name: string) => {} });

export function SettingsTenantProvider({ children }: { children: ReactNode }) {
  const [tenant, setTenant] = useState(TENANTS[0]);
  useEffect(() => {
    const lastTenant = sessionStorage.getItem('settings-master:tenant');
    if (lastTenant && TENANTS.includes(lastTenant)) setTenant(lastTenant);
  }, []);
  function selectTenant(name: string) {
    sessionStorage.setItem('settings-master:tenant', name);
    setTenant(name);
  }
  return (
    <SettingsTenant.Provider value={{ tenant, setTenant: selectTenant }}>
      <Fragment key={tenant}>{children}</Fragment>
    </SettingsTenant.Provider>
  );
}

export const useSettingsTenant = () => useContext(SettingsTenant);

export function useSettingsDocument<T>(screen: string, initial: T) {
  const { tenant } = useSettingsTenant();
  const key = `settings-master:v1:${tenant}:${screen}`;
  const [saved, setSaved] = useState(initial);
  const [value, setValue] = useState(initial);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) {
        const document = JSON.parse(raw);
        const latest = document.draft ?? document.published;
        if (latest) {
          setValue(latest);
          setSaved(latest);
        }
      }
    } catch {
      toast.error('Could not load saved settings.');
    }
  }, [key]);

  function save(mode: 'draft' | 'published') {
    try {
      const previous = JSON.parse(localStorage.getItem(key) ?? '{}');
      const document = mode === 'draft' ? { ...previous, draft: value } : { published: value };
      localStorage.setItem(key, JSON.stringify(document));
      setSaved(value);
      toast.success(mode === 'draft' ? 'Draft saved in this browser.' : 'Settings published in this browser.');
    } catch {
      toast.error('Could not save settings in this browser.');
    }
  }
  function reset() {
    setValue(saved);
    toast.info('Unsaved changes discarded.');
  }
  function update<K extends keyof T>(field: K, next: T[K]) {
    setValue(current => ({ ...current, [field]: next }));
  }
  return { value, setValue, update, reset, save };
}
