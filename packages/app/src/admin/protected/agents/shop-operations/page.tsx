import { AgentShopOperationsView } from "@nexpress/admin/client";
import { requireSiteId } from "@nexpress/core/sites";
import { notFound } from "next/navigation";

import { requireAgentStudioPageAccess } from "../../../../lib/agents/studio-page";
import { isShopOperationsRecipeAvailable } from "./available";

export default async function ShopOperationsPage() {
  await requireAgentStudioPageAccess();
  if (!(await isShopOperationsRecipeAvailable())) notFound();
  return <AgentShopOperationsView siteId={await requireSiteId()} />;
}
