import { test, expect } from "@playwright/test";
import { logOut, saveGeneratedPlan, signUpViaUi, uniqueEmail } from "./helpers.js";

test("the owner can share a saved trip view-only and then remove the share", async ({ page }) => {
  const owner = uniqueEmail("owner");
  const friend = uniqueEmail("friend");
  await signUpViaUi(page, owner);
  await saveGeneratedPlan(page);

  await page.goto("/trips");
  const card = page.locator(".summary-card").first();
  await card.locator("button:has-text('Share')").click();
  const panel = page.locator(".share-panel");
  await expect(panel.locator(".add-place-panel__empty")).toHaveText("Not shared with anyone yet.");

  await panel.locator("input[type=email]").fill(friend);
  await panel.locator("button[type=submit]").click();
  const row = panel.locator(".share-row", { hasText: friend });
  await expect(row).toBeVisible();
  await expect(row).toContainText("View only");

  await row.locator("button:has-text('Remove')").click();
  await expect(panel.locator(".share-row")).toHaveCount(0);
  await expect(panel.locator(".add-place-panel__empty")).toBeVisible();
});

test("sharing with an invalid address shows a readable error", async ({ page }) => {
  await signUpViaUi(page, uniqueEmail("owner-bad"));
  await saveGeneratedPlan(page);
  await page.goto("/trips");
  await page.locator(".summary-card").first().locator("button:has-text('Share')").click();

  const panel = page.locator(".share-panel");
  // Bypass the browser's own email check to reach the API's validation.
  await panel.locator("input[type=email]").evaluate((el) => el.setAttribute("type", "text"));
  await panel.locator("input").first().fill("not-an-email");
  await panel.locator("button[type=submit]").click();
  await expect(panel.locator(".error")).toBeVisible();
  await expect(panel.locator(".error")).not.toHaveText(/object Object/);
});

// Security regression guard for the share-takeover fix in happend-backend:
// a share is matched by email, so someone who signs up with the invited
// address must not see the trip until they have verified that address.
// Needs a backend that includes that fix.
test("an unverified account with the invited email can't see the shared trip", async ({ page }) => {
  const owner = uniqueEmail("owner-sec");
  const invited = uniqueEmail("invited");
  await signUpViaUi(page, owner);
  await saveGeneratedPlan(page);
  await page.goto("/trips");
  await page.locator(".summary-card").first().locator("button:has-text('Share')").click();
  await page.locator(".share-panel input[type=email]").fill(invited);
  await page.locator(".share-panel button[type=submit]").click();
  await expect(page.locator(".share-row", { hasText: invited })).toBeVisible();
  await logOut(page);

  await signUpViaUi(page, invited);
  await expect(page.locator("h1")).toHaveText("My trips");
  await expect(page.locator("text=Shared with me")).toHaveCount(0);
  await expect(page.locator(`text=From ${owner}`)).toHaveCount(0);
});
