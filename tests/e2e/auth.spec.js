import { test, expect } from "@playwright/test";
import { generatePlan, logInViaUi, logOut, signUpViaUi, uniqueEmail, TEST_PASSWORD } from "./helpers.js";

test("sign up, log out, and log back in", async ({ page }) => {
  const email = uniqueEmail("auth");
  await signUpViaUi(page, email);
  await expect(page.locator("h1")).toHaveText("My trips");
  await expect(page.locator("button:has-text('Log out')")).toContainText(email);

  await logOut(page);
  await logInViaUi(page, email);
  await page.waitForURL("**/trips");
  await expect(page.locator("button:has-text('Log out')")).toContainText(email);
});

test("a wrong password shows an error and stays on the login page", async ({ page }) => {
  const email = uniqueEmail("auth-wrong");
  await signUpViaUi(page, email);
  await logOut(page);

  await logInViaUi(page, email, `${TEST_PASSWORD}-nope`);
  await expect(page.locator(".auth-card .error")).toBeVisible();
  await expect(page.locator(".auth-card .error")).not.toHaveText(/object Object/);
  await expect(page).toHaveURL(/\/login$/);
});

test("a signed-out visitor sent to login returns to the page they wanted", async ({ page }) => {
  const email = uniqueEmail("auth-return");
  await signUpViaUi(page, email);
  await logOut(page);

  await page.goto("/memories");
  await page.waitForURL("**/login");
  // Fill the form on the redirected page itself, so its "from" state is kept.
  await page.fill("form.planner-form input[type=email]", email);
  await page.fill("form.planner-form input[type=password]", TEST_PASSWORD);
  await page.click("form.planner-form button[type=submit]");
  await page.waitForURL("**/memories");
});

test("the AI Guide asks a signed-out visitor to sign in, without losing the plan", async ({ page }) => {
  await generatePlan(page);
  const stopsBefore = await page.locator(".itin-card").count();

  await page.click("button[aria-label='AI Guide']");
  await expect(page.getByTestId("guide-signin")).toBeVisible();
  await expect(page.getByRole("textbox", { name: "Message the AI guide" })).toHaveCount(0);

  const email = uniqueEmail("guide");
  await page.getByTestId("guide-signin").getByRole("tab", { name: "Sign up" }).click();
  await page.getByTestId("guide-signin").getByLabel("Email").fill(email);
  await page.getByTestId("guide-signin").getByLabel("Password").fill(TEST_PASSWORD);
  await page.getByTestId("guide-signin").getByRole("button", { name: "Sign up & chat" }).click();

  await expect(page.getByRole("textbox", { name: "Message the AI guide" })).toBeVisible();
  await expect(page).toHaveURL(/\/itinerary$/);
  await expect(page.locator(".itin-card")).toHaveCount(stopsBefore);
});

test("an unknown page shows the 404 screen", async ({ page }) => {
  await page.goto("/this-page-does-not-exist");
  await expect(page.locator("h1")).toHaveText("Page not found");
});
