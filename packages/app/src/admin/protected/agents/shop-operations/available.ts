import {
  getPluginAdminExtension,
  getRegisteredPluginActions,
  isPluginEnabled,
} from "@nexpress/core";
import { npShopOperationsRecipe } from "@nexpress/core/agent-contract";

import { ensureFor } from "../../../../lib/init-core";

export async function isShopOperationsRecipeAvailable() {
  await ensureFor("plugins");
  const { id, read, configure, run } = npShopOperationsRecipe;
  const declared = getPluginAdminExtension("shop")?.studioRecipes?.some(
    (item) =>
      item.id === id &&
      item.readActionId === read &&
      item.configureActionId === configure &&
      item.runActionId === run,
  );
  if (!declared) return false;
  const actions = getRegisteredPluginActions("shop");
  return (
    [read, configure, run].every((id) =>
      actions.some((action) => action.id === id && action.kind === "action"),
    ) && (await isPluginEnabled("shop"))
  );
}
