import { AgentStudioView } from "@nexpress/admin/client";

import { requireAgentStudioPageAccess } from "../../../lib/agents/studio-page";
import { isShopOperationsRecipeAvailable } from "./shop-operations/available";

export default async function AgentStudioPage() {
  await requireAgentStudioPageAccess();
  return (
    <AgentStudioView
      section="overview"
      shopOperationsAvailable={await isShopOperationsRecipeAvailable().catch(() => false)}
    />
  );
}
