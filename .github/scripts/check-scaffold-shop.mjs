// Run via tsx stdin in the freshly generated project so every import uses its installation.
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import {
  dispatchPluginAction,
  getPluginAdminExtension,
  getRegisteredPluginActions,
} from "@nexpress/core";
import {
  npIsShopCheckState,
  npShopDeliveryReviewActions,
  npShopRefundReviewActions,
  npShopDispatchShipmentActions,
  npShopDisputeReviewActions,
  npShopOperationsRecipe as recipe,
} from "@nexpress/core/agent-contract";
import { createSite, deleteSite, withCurrentSite } from "@nexpress/core/sites";
import { ensureFor, shutdownBootstrap } from "./src/lib/bootstrap.ts";

try {
  await ensureFor("plugins");
  const site = await createSite({ id: `shop-check-${randomUUID()}`, name: "Scaffold Shop check" });
  try {
    await withCurrentSite(site.id, async () => {
      const registered = getPluginAdminExtension("shop")?.studioRecipes?.find(
        (r) => r.id === recipe.id,
      );
      assert.ok(registered?.followUpActionIds?.includes(npShopDispatchShipmentActions.ship));
      assert.ok(registered?.followUpActionIds?.includes(npShopDisputeReviewActions.review));
      for (const id of [npShopDeliveryReviewActions.review, npShopRefundReviewActions.review]) {
        assert.ok(registered?.followUpActionIds?.includes(id));
        assert.ok(
          getRegisteredPluginActions("shop").some(
            (action) => action.id === id && action.kind === "action",
          ),
        );
      }
      const staff = { kind: "staff", userId: randomUUID() };
      async function call(id, input) {
        const result = await dispatchPluginAction("shop", id, input, staff);
        assert.ok(result.ok && npIsShopCheckState(result.data), id);
        assert.equal(result.data.siteId, site.id);
        return result.data;
      }
      const initial = await call(recipe.read);
      assert.equal(initial.settings.enabled, false);
      const state = await call(recipe.configure, {
        siteId: site.id,
        revision: initial.revision,
        settings: { ...initial.settings, enabled: true },
      });
      const checked = await call(recipe.run, {
        siteId: site.id,
        revision: state.revision,
        sequence: 0,
      });
      assert.equal(checked.report?.sequence, 1);
      for (const source of ["deliveries", "returnDeliveries", "exchangeDeliveries", "refunds"])
        assert.ok(recipe.sources.includes(source));
      for (const source of recipe.sources)
        assert.equal(checked.report.coverage[source], "complete", source);
      console.log(
        "Installed Shop recipe completed a store check including shipment exceptions and unfinished refunds.",
      );
    });
  } finally {
    await deleteSite(site.id, { cascade: true });
  }
} finally {
  await shutdownBootstrap();
}
