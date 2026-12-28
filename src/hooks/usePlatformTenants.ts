"use client";

import { useEffect, useState } from "react";
import { platformConfigApi } from "@/service/api/platformConfigApi";

export const GLOBAL_TENANT_LABEL = "All Tenants (Global Default)";
const TENANT_SCOPE_STORAGE_KEY = "pegatto_selected_tenant_scope";

export function usePlatformTenants() {
  const [tenants, setTenants] = useState<string[]>([GLOBAL_TENANT_LABEL]);
  const [tenantMap, setTenantMap] = useState<Record<string, number | null>>({
    [GLOBAL_TENANT_LABEL]: null,
  });
  const [tenantDbMap, setTenantDbMap] = useState<Record<string, string>>({});
  const [tenantRecords, setTenantRecords] = useState<any[]>([]);
  const [selectedTenant, setSelectedTenantState] = useState<string>(() => {
    if (typeof window !== "undefined") {
      return window.sessionStorage.getItem(TENANT_SCOPE_STORAGE_KEY) || GLOBAL_TENANT_LABEL;
    }
    return GLOBAL_TENANT_LABEL;
  });

  const setSelectedTenant = (val: string) => {
    setSelectedTenantState(val);
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(TENANT_SCOPE_STORAGE_KEY, val);
      window.dispatchEvent(new CustomEvent("pegatto-tenant-scope-change", { detail: val }));
    }
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const onScopeChange = (e: Event) => {
      const next = (e as CustomEvent<string>).detail;
      if (typeof next === "string") setSelectedTenantState(next);
    };
    window.addEventListener("pegatto-tenant-scope-change", onScopeChange);
    return () => window.removeEventListener("pegatto-tenant-scope-change", onScopeChange);
  }, []);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await platformConfigApi.getPlatformTenants();
        if (active && Array.isArray(res)) {
          const map: Record<string, number | null> = { [GLOBAL_TENANT_LABEL]: null };
          const dbMap: Record<string, string> = {};
          const names: string[] = [GLOBAL_TENANT_LABEL];
          for (const t of res) {
            const name = t?.Tenant_Name ? String(t.Tenant_Name).trim() : "";
            if (name && !(name in map)) {
              map[name] = typeof t.id === "number" ? t.id : Number(t.id) || null;
              const dbVal = String(t?.DB_Name || t?.db_name || t?.Schema_Name || t?.schema_name || t?.Domain_URL || name || "").trim();
              if (dbVal) dbMap[name] = dbVal;
              names.push(name);
            }
          }
          setTenantRecords(res);
          setTenantDbMap(dbMap);
          setTenantMap(map);
          setTenants(names);
          setSelectedTenantState((prev) => (names.includes(prev) ? prev : GLOBAL_TENANT_LABEL));
        }
      } catch {
        if (active) {
          setTenants([GLOBAL_TENANT_LABEL]);
          setSelectedTenant(GLOBAL_TENANT_LABEL);
        }
      }
    };
    load();
    return () => {
      active = false;
    };
  }, []);

  const realTenants = tenants.filter((t) => t !== GLOBAL_TENANT_LABEL);
  const selectedTenantId: number | null =
    selectedTenant in tenantMap ? tenantMap[selectedTenant] : null;
  const selectedTenantDb: string | undefined =
    selectedTenant in tenantDbMap ? tenantDbMap[selectedTenant] : undefined;

  return {
    tenants,
    realTenants,
    tenantMap,
    tenantDbMap,
    tenantRecords,
    selectedTenant,
    setSelectedTenant,
    selectedTenantId,
    selectedTenantDb,
  };
}
