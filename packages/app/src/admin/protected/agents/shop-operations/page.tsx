import { AgentShopOperationsView } from "@nexpress/admin/client";
import { requireSiteId } from "@nexpress/core/sites";
import { notFound } from "next/navigation";

import { requireAgentStudioPageAccess } from "../../../../lib/agents/studio-page";
import { getShopOperationsRecipeAvailability } from "./available";

export default async function ShopOperationsPage() {
  await requireAgentStudioPageAccess();
  const availability = await getShopOperationsRecipeAvailability();
  if (!availability) notFound();
  return (
    <AgentShopOperationsView
      siteId={await requireSiteId()}
      notificationRetryAvailable={availability.notificationRetryAvailable}
    />
  );
}
