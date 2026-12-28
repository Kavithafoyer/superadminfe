'use client';

import { createContext, Fragment, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { toast } from 'sonner';
import { usePlatformTenants } from '@/hooks/usePlatformTenants';
import { platformConfigApi } from '@/service/api/platformConfigApi';

export const TENANTS: string[] = [];

interface SettingsTenantContextValue {
  tenant: string;
  setTenant: (name: string) => void;
  tenants: string[];
  tenantId: number | null;
  tenantDb?: string;
  tenantUrl?: string;
}

const SettingsTenant = createContext<SettingsTenantContextValue>({
  tenant: TENANTS[0],
  setTenant: (_name: string) => { },
  tenants: TENANTS,
  tenantId: null,
  tenantDb: undefined,
  tenantUrl: undefined,
});

export function SettingsTenantProvider({ children }: { children: ReactNode }) {
  const { tenants, tenantRecords, selectedTenant, setSelectedTenant, selectedTenantId, selectedTenantDb } = usePlatformTenants();

  const effectiveTenants = tenants.length > 0 ? tenants : TENANTS;
  const effectiveTenant = effectiveTenants.includes(selectedTenant) ? selectedTenant : effectiveTenants[0];
  const activeRecord = tenantRecords.find((t: any) =>
    selectedTenantId ? Number(t?.id) === Number(selectedTenantId) : String(t?.Tenant_Name || '').trim() === effectiveTenant
  );
  const rawDomain = String(activeRecord?.Domain_URL || activeRecord?.Subdomain || activeRecord?.Domain || '').trim();
  const tenantUrl = rawDomain
    ? /^https?:\/\//i.test(rawDomain)
      ? rawDomain
      : rawDomain.includes('.')
        ? `https://${rawDomain}`
        : `https://${rawDomain}.pegatto.com`
    : undefined;

  function selectTenant(name: string) {
    sessionStorage.setItem('settings-master:tenant', name);
    setSelectedTenant(name);
  }

  return (
    <SettingsTenant.Provider
      value={{
        tenant: effectiveTenant,
        setTenant: selectTenant,
        tenants: effectiveTenants,
        tenantId: selectedTenantId,
        tenantDb: selectedTenantDb,
        tenantUrl,
      }}
    >
      <Fragment key={`${effectiveTenant}:${selectedTenantId ?? 'global'}`}>{children}</Fragment>
    </SettingsTenant.Provider>
  );
}

export const useSettingsTenant = () => useContext(SettingsTenant);

export function useSettingsDocument<T>(screen: string, initial: T) {
  const { tenant, tenantId } = useSettingsTenant();
  const key = `settings-master:v1:${tenant}:${screen}`;
  const [saved, setSaved] = useState<T>(initial);
  const [value, setValue] = useState<T>(initial);
  const paramRecordRef = useRef<{ id?: number; configJson: Record<string, any> }>({ configJson: {} });

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const res = await platformConfigApi.getSystemParameterSetting(tenantId ?? undefined);
        if (!active) return;
        const cfg = (res?.Config_JSON && typeof res.Config_JSON === 'object' ? res.Config_JSON : {}) as Record<string, any>;
        paramRecordRef.current = { id: res?.id, configJson: cfg };
        const doc = cfg.settingsMaster?.[screen];
        const latest = doc?.draft ?? doc?.published;
        if (latest) {
          const merged = { ...initial, ...latest };
          setValue(merged);
          setSaved(merged);
          return;
        }
      } catch {
        // Fallback to browser cache if API is temporarily unreachable
      }

      try {
        const raw = localStorage.getItem(key);
        if (raw && active) {
          const document = JSON.parse(raw);
          const latest = document.draft ?? document.published;
          if (latest) {
            const merged = { ...initial, ...latest };
            setValue(merged);
            setSaved(merged);
          }
        }
      } catch {
        // ignore invalid local cache
      }
    })();
    return () => {
      active = false;
    };
  }, [key, screen, tenantId]);

  async function save(mode: 'draft' | 'published') {
    let previousLocal: Record<string, any> = {};
    try {
      previousLocal = JSON.parse(localStorage.getItem(key) ?? '{}');
    } catch {
      previousLocal = {};
    }
    const document = mode === 'draft' ? { ...previousLocal, draft: value } : { published: value };

    try {
      const latestRes = await platformConfigApi.getSystemParameterSetting(tenantId ?? undefined);
      const latestCfg = (latestRes?.Config_JSON && typeof latestRes.Config_JSON === 'object'
        ? latestRes.Config_JSON
        : paramRecordRef.current.configJson) as Record<string, any>;
      const recordId = latestRes?.id ?? paramRecordRef.current.id;
      const nextConfigJson = {
        ...latestCfg,
        settingsMaster: {
          ...(latestCfg.settingsMaster && typeof latestCfg.settingsMaster === 'object' ? latestCfg.settingsMaster : {}),
          [screen]: document,
        },
      };

      const savedRes = await platformConfigApi.saveSystemParameterSetting({
        ...(recordId ? { id: recordId } : {}),
        Tenant_Id: tenantId,
        Config_JSON: nextConfigJson,
      });

      paramRecordRef.current = {
        id: savedRes?.id ?? recordId,
        configJson: savedRes?.Config_JSON ?? nextConfigJson,
      };
      try {
        localStorage.setItem(key, JSON.stringify(document));
      } catch {
        // ignore storage quota errors
      }
      setSaved(value);
      toast.success(mode === 'draft' ? 'Draft saved to database.' : 'Settings published to database.');
    } catch (err: any) {
      toast.error(err?.message || 'Failed to save settings to database.');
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
