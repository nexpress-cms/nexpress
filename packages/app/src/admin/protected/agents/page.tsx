import { AgentStudioView } from "@nexpress/admin/client";

import { requireAgentStudioPageAccess } from "../../../lib/agents/studio-page";
import { getShopOperationsRecipeAvailability } from "./shop-operations/available";

export default async function AgentStudioPage() {
  await requireAgentStudioPageAccess();
  return (
    <AgentStudioView
      section="overview"
      shopOperationsAvailable={Boolean(
        await getShopOperationsRecipeAvailability().catch(() => null),
      )}
    />
  );
}
