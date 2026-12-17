import { mkdirSync, writeFileSync } from "node:fs";
import { request } from "@playwright/test";
import { ACCOUNTS_FILE, AUTH_DIR, OWNER_STATE, TEST_PASSWORD, uniqueEmail } from "./accounts.js";

// The backend allows 5 sign-ups per IP per hour, and every test runs from
// the same IP. So the accounts the specs share are made once per run, here,
// not once per test (or again on every retry). Only the sign-up test itself
// creates an account through the UI.
async function signUp(baseURL, email) {
  const ctx = await request.newContext({ baseURL });
  const res = await ctx.post("/api/auth/signup", { data: { email, password: TEST_PASSWORD } });
  if (!res.ok()) {
    throw new Error(`e2e setup: sign-up for ${email} failed with ${res.status()}: ${await res.text()}`);
  }
  return ctx;
}

export default async function globalSetup(config) {
  const baseURL = config.projects[0].use.baseURL;
  mkdirSync(AUTH_DIR, { recursive: true });

  const accounts = {
    member: uniqueEmail("member"),
    owner: uniqueEmail("owner"),
    invited: uniqueEmail("invited"),
  };

  await (await signUp(baseURL, accounts.member)).dispose();

  // The owner's sign-up cookie is saved, so the sharing specs start signed in
  // without spending a login on every test.
  const ownerCtx = await signUp(baseURL, accounts.owner);
  await ownerCtx.storageState({ path: OWNER_STATE });
  await ownerCtx.dispose();

  await (await signUp(baseURL, accounts.invited)).dispose();

  writeFileSync(ACCOUNTS_FILE, JSON.stringify(accounts, null, 2));
}
