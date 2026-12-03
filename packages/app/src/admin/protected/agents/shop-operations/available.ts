import {
  getPluginAdminExtension,
  getRegisteredPluginActions,
  isPluginEnabled,
} from "@nexpress/core";
import {
  npShopOperationsRecipe,
  npShopNotificationRetryActions,
} from "@nexpress/core/agent-contract";

import { ensureFor } from "../../../../lib/init-core";

export async function getShopOperationsRecipeAvailability() {
  await ensureFor("plugins");
  const { id, read, configure, run } = npShopOperationsRecipe;
  const declared = getPluginAdminExtension("shop")?.studioRecipes?.find(
    (item) =>
      item.id === id &&
      item.readActionId === read &&
      item.configureActionId === configure &&
      item.runActionId === run,
  );
  if (!declared) return null;
  const actions = new Set(
    getRegisteredPluginActions("shop")
      .filter((action) => action.kind === "action")
      .map((action) => action.id),
  );
  if (![read, configure, run].every((id) => actions.has(id)) || !(await isPluginEnabled("shop")))
    return null;
  return {
    notificationRetryAvailable: Object.values(npShopNotificationRetryActions).every(
      (id) => actions.has(id) && declared.followUpActionIds?.includes(id),
    ),
  };
}
