import "server-only";
import { cookies } from "next/headers";
import { BACKEND_URL, COOKIE_AT, COOKIE_CO, COOKIE_RT } from "../api";
import type { TokenPair } from "../api";

const AT_MAX_AGE = 15 * 60;
const RT_MAX_AGE = 30 * 24 * 3600;
const CO_MAX_AGE = 30 * 24 * 3600;

type CookieStore = Awaited<ReturnType<typeof cookies>>;

export function setAuthCookies(store: CookieStore, tokens: TokenPair, remember = true) {
  const opts = {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    secure: process.env.NODE_ENV === "production",
  };
  store.set(COOKIE_AT, tokens.access_token, { ...opts, maxAge: tokens.expires_in ?? AT_MAX_AGE });
  // remember=false → session cookie (hilang saat browser ditutup), bukan 30 hari
  store.set(COOKIE_RT, tokens.refresh_token, { ...opts, maxAge: remember ? RT_MAX_AGE : undefined });
}

export function setCompanyCookie(store: CookieStore, companyId: string) {
  store.set(COOKIE_CO, companyId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: CO_MAX_AGE,
    secure: process.env.NODE_ENV === "production",
  });
}

export function clearAuthCookies(store: CookieStore) {
  for (const name of [COOKIE_AT, COOKIE_RT, COOKIE_CO]) {
    store.set(name, "", { httpOnly: true, path: "/", maxAge: 0 });
  }
}

/** Single-flight: rotasi refresh token dedup di level module (per event loop). */
let refreshPromise: Promise<TokenPair | null> | null = null;

async function doRefresh(store: CookieStore): Promise<TokenPair | null> {
  const rt = store.get(COOKIE_RT)?.value;
  if (!rt) return null;
  const res = await fetch(`${BACKEND_URL}/v1/auth/refresh`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ refresh_token: rt }),
    cache: "no-store",
  });
  if (!res.ok) {
    clearAuthCookies(store);
    return null;
  }
  const tokens = (await res.json()) as TokenPair;
  setAuthCookies(store, tokens);
  return tokens;
}

export function refreshTokens(store: CookieStore): Promise<TokenPair | null> {
  refreshPromise ??= doRefresh(store).finally(() => {
    refreshPromise = null;
  });
  return refreshPromise;
}

/**
 * Server-side call ke backend /v1 — inject Authorization + X-Company,
 * rotate refresh token dan retry sekali pada 401.
 */
export async function backendFetch(
  store: CookieStore,
  path: string,
  init: RequestInit = {},
  retry = true,
): Promise<Response> {
  const at = store.get(COOKIE_AT)?.value;
  const co = store.get(COOKIE_CO)?.value;

  const headers = new Headers(init.headers);
  if (at) headers.set("authorization", `Bearer ${at}`);
  if (co) headers.set("x-company", co);

  const res = await fetch(`${BACKEND_URL}/v1/${path}`, { ...init, headers, cache: "no-store" });

  if (res.status === 401 && retry) {
    const tokens = await refreshTokens(store);
    if (tokens) {
      headers.set("authorization", `Bearer ${tokens.access_token}`);
      return fetch(`${BACKEND_URL}/v1/${path}`, { ...init, headers, cache: "no-store" });
    }
  }
  return res;
}
