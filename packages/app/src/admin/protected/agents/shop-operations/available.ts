import {
  getPluginAdminExtension,
  getRegisteredPluginActions,
  isPluginEnabled,
} from "@nexpress/core";
import {
  npShopDeliveryReviewActions,
  npShopDispatchReviewActions,
  npShopDispatchShipmentActions,
  npShopDisputeReviewActions,
  npShopRefundReviewActions,
  npShopOperationsRecipe,
  npShopReplenishmentPlanAction,
  npShopNotificationRetryActions,
  npShopReturnReviewActions,
  npShopReturnReceiptActions,
  npShopReturnInventoryActions,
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
  const hasFollowUps = (ids: string[]) =>
    ids.every((id) => actions.has(id) && declared.followUpActionIds?.includes(id));
  return {
    deliveryReviewAvailable: hasFollowUps([npShopDeliveryReviewActions.review]),
    refundReviewAvailable: hasFollowUps([npShopRefundReviewActions.review]),
    disputeReviewAvailable: hasFollowUps([npShopDisputeReviewActions.review]),
    dispatchReviewAvailable: hasFollowUps(Object.values(npShopDispatchReviewActions)),
    dispatchShipment: hasFollowUps([npShopDispatchShipmentActions.review])
      ? { manual: hasFollowUps([npShopDispatchShipmentActions.ship]) }
      : undefined,
    replenishmentPlanAvailable: hasFollowUps([npShopReplenishmentPlanAction]),
    notificationRetryAvailable: hasFollowUps(Object.values(npShopNotificationRetryActions)),
    returnInventoryAvailable: hasFollowUps(Object.values(npShopReturnInventoryActions)),
    returnReceiptAvailable: hasFollowUps(Object.values(npShopReturnReceiptActions)),
    returnReviewAvailable: hasFollowUps(Object.values(npShopReturnReviewActions)),
  };
}
