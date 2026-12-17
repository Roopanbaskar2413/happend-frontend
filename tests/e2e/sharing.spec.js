import { test, expect } from "@playwright/test";
import { OWNER_STATE } from "./accounts.js";
import { logInViaUi, saveGeneratedPlan, testAccounts, uniqueEmail } from "./helpers.js";

// Every test here starts signed in as the owner account from global-setup.js.
test.use({ storageState: OWNER_STATE });

async function openSharePanel(page) {
  await saveGeneratedPlan(page);
  await page.goto("/trips");
  await page.locator(".summary-card").first().locator("button:has-text('Share')").click();
  return page.locator(".share-panel");
}

test("the owner can share a saved trip view-only and then remove the share", async ({ page }) => {
  const friend = uniqueEmail("friend");
  const panel = await openSharePanel(page);
  await expect(panel.locator(".share-row")).toHaveCount(0);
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
  const panel = await openSharePanel(page);
  // Bypass the browser's own email check to reach the API's validation.
  await panel.locator("input[type=email]").evaluate((el) => el.setAttribute("type", "text"));
  await panel.locator("form input").first().fill("not-an-email");
  await panel.locator("button[type=submit]").click();
  await expect(panel.locator(".error")).toContainText("not a valid email address");
  await expect(panel.locator(".error")).not.toHaveText(/object Object/);
});

// Security regression guard for the share-takeover fix in happend-backend:
// a share is matched by email, so someone who signs up with the invited
// address must not see the trip until they have verified that address.
// Needs a backend that includes that fix.
test("an unverified account with the invited email can't see the shared trip", async ({ page, browser, baseURL }) => {
  const { owner, invited } = testAccounts();
  const panel = await openSharePanel(page);
  await panel.locator("input[type=email]").fill(invited);
  await panel.locator("button[type=submit]").click();
  await expect(panel.locator(".share-row", { hasText: invited })).toBeVisible();

  // A separate, signed-out browser for the invited account, so the owner's
  // session isn't logged out for the other tests.
  const invitedContext = await browser.newContext({ baseURL, storageState: { cookies: [], origins: [] } });
  const invitedPage = await invitedContext.newPage();
  await logInViaUi(invitedPage, invited);
  await invitedPage.waitForURL("**/trips");
  await expect(invitedPage.locator("h1")).toHaveText("My trips");
  await expect(invitedPage.locator("text=Shared with me")).toHaveCount(0);
  await expect(invitedPage.locator(`text=From ${owner}`)).toHaveCount(0);
  await invitedContext.close();
});
