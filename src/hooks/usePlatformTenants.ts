"use client";

import { useEffect, useState } from "react";
import { platformConfigApi } from "@/service/api/platformConfigApi";

export const GLOBAL_TENANT_LABEL = "All Tenants (Global Default)";

export function usePlatformTenants() {
  const [tenants, setTenants] = useState<string[]>([GLOBAL_TENANT_LABEL]);
  const [tenantMap, setTenantMap] = useState<Record<string, number | null>>({
    [GLOBAL_TENANT_LABEL]: null,
  });
  const [selectedTenant, setSelectedTenant] = useState<string>(GLOBAL_TENANT_LABEL);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const res = await platformConfigApi.getPlatformTenants();
        if (active && Array.isArray(res)) {
          const map: Record<string, number | null> = { [GLOBAL_TENANT_LABEL]: null };
          const names: string[] = [GLOBAL_TENANT_LABEL];
          for (const t of res) {
            const name = t?.Tenant_Name ? String(t.Tenant_Name).trim() : "";
            if (name && !(name in map)) {
              map[name] = typeof t.id === "number" ? t.id : Number(t.id) || null;
              names.push(name);
            }
          }
          setTenantMap(map);
          setTenants(names);
          setSelectedTenant((prev) => (names.includes(prev) ? prev : GLOBAL_TENANT_LABEL));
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

  const selectedTenantId: number | null =
    selectedTenant in tenantMap ? tenantMap[selectedTenant] : null;

  return { tenants, selectedTenant, setSelectedTenant, selectedTenantId, tenantMap };
}
