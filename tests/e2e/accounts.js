import { readFileSync } from "node:fs";

export const AUTH_DIR = new URL("./.auth/", import.meta.url).pathname;
export const ACCOUNTS_FILE = `${AUTH_DIR}accounts.json`;
export const OWNER_STATE = `${AUTH_DIR}owner.json`;
export const TEST_PASSWORD = "correct-horse-42";

// A fresh address per run, so runs never collide on "email already registered".
export function uniqueEmail(prefix = "e2e") {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
}

// Accounts made once per run by global-setup.js: member (signs in through the
// UI), owner (starts signed in), invited (a never-verified account).
export function testAccounts() {
  return JSON.parse(readFileSync(ACCOUNTS_FILE, "utf8"));
}
