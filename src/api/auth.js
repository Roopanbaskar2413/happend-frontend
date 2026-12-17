import { API_BASE_URL as BASE_URL } from "./config.js";
import { ApiError, detailToMessage } from "./errors.js";

async function handle(res) {
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new ApiError(detailToMessage(body.detail, `request failed: ${res.status}`), res.status);
  }
  return res.json();
}

export function signup(email, password) {
  return fetch(`${BASE_URL}/auth/signup`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  }).then(handle);
}

export function login(email, password) {
  return fetch(`${BASE_URL}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email, password }),
  }).then(handle);
}

export function logout() {
  return fetch(`${BASE_URL}/auth/logout`, {
    method: "POST",
    credentials: "include",
  }).then(handle);
}

export async function getMe() {
  // The backend returns 200 + null for a logged-out visitor (not a 401) --
  // that's the expected, common case on every page load, not an error.
  const res = await fetch(`${BASE_URL}/auth/me`, { credentials: "include" });
  return handle(res);
}

export function verifyEmail(token) {
  return fetch(`${BASE_URL}/auth/verify-email`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ token }),
  }).then(handle);
}

export function resendVerification() {
  return fetch(`${BASE_URL}/auth/resend-verification`, {
    method: "POST",
    credentials: "include",
  }).then(handle);
}

export function forgotPassword(email) {
  return fetch(`${BASE_URL}/auth/forgot-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ email }),
  }).then(handle);
}

export function resetPassword(token, newPassword) {
  return fetch(`${BASE_URL}/auth/reset-password`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({ token, new_password: newPassword }),
  }).then(handle);
}
