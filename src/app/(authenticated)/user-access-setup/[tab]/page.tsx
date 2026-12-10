import { notFound } from "next/navigation";
import { UserAccessSetupScreen } from "@/components/user-access-setup/UserAccessSetupScreen";
import { UserAccessSetupTabSlug } from "@/components/user-access-setup/types";

const VALID_TABS: UserAccessSetupTabSlug[] = [
  "users",
  "roles-access",
  "access-profiles",
  "user-setup",
];

export default async function UserAccessSetupTabPage({
  params,
}: {
  params: Promise<{ tab: string }>;
}) {
  const { tab } = await params;

  if (!VALID_TABS.includes(tab as UserAccessSetupTabSlug)) {
    notFound();
  }

  return <UserAccessSetupScreen initialTab={tab as UserAccessSetupTabSlug} />;
}
