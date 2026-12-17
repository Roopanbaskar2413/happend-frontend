// Shared setup used by most specs: run the planner form through to a fresh,
// unsaved itinerary (own-stay toggle keeps it deterministic -- no live stay
// picker results to depend on).
export async function generatePlan(page) {
  await page.goto("/plan");
  await page.waitForSelector("form.planner-form");
  await page.click("form.planner-form button[type=submit]");
  await page.waitForSelector(".stay-select__own-toggle input[type=checkbox]");
  await page.check(".stay-select__own-toggle input[type=checkbox]");
  await page.click("button:has-text('Continue')");
  await page.waitForSelector(".itin-card", { timeout: 15_000 });
}

export async function dragHandleOnto(page, fromCard, toCard) {
  const handle = await fromCard.$(".itin-card__drag-handle");
  const handleBox = await handle.boundingBox();
  const toBox = await toCard.boundingBox();
  await page.mouse.move(handleBox.x + 5, handleBox.y + 5);
  await page.mouse.down();
  await page.mouse.move(handleBox.x + 5, handleBox.y + 20, { steps: 5 });
  await page.mouse.move(toBox.x + 10, toBox.y + toBox.height / 2, { steps: 10 });
  await page.mouse.move(toBox.x + 10, toBox.y + toBox.height - 5, { steps: 5 });
  await page.mouse.up();
}

// A fresh address per test, so runs never collide on "email already registered".
export function uniqueEmail(prefix = "e2e") {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

export const TEST_PASSWORD = "correct-horse-42";

export async function signUpViaUi(page, email, password = TEST_PASSWORD) {
  await page.goto("/signup");
  await page.fill("form.planner-form input[type=email]", email);
  await page.fill("form.planner-form input[type=password]", password);
  await page.click("form.planner-form button[type=submit]");
  await page.waitForURL("**/trips");
}

export async function logInViaUi(page, email, password = TEST_PASSWORD) {
  await page.goto("/login");
  await page.fill("form.planner-form input[type=email]", email);
  await page.fill("form.planner-form input[type=password]", password);
  await page.click("form.planner-form button[type=submit]");
}

export async function logOut(page) {
  await page.click("button:has-text('Log out')");
}

// Generates a plan, goes to the summary page and saves it while signed in.
export async function saveGeneratedPlan(page) {
  await generatePlan(page);
  await page.click("button:has-text('Looks good')");
  await page.click("button:has-text('Save & remind me')");
  await page.waitForSelector(".save-plan__confirmation");
}
