"use client";

import type { ApiError } from "./api";

export class ApiRequestError extends Error {
  constructor(
    public code: string,
    message: string,
    public status: number,
    public details?: unknown,
  ) {
    super(message);
    this.name = "ApiRequestError";
  }
}

async function parseError(res: Response): Promise<ApiRequestError> {
  let body: ApiError | undefined;
  try {
    body = await res.json();
  } catch {
    /* non-JSON body */
  }
  return new ApiRequestError(
    body?.code ?? `HTTP_${res.status}`,
    body?.message ?? `Request gagal (${res.status})`,
    res.status,
    body?.details,
  );
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Client-side API call → BFF proxy. Retry sekali pada 401 (proxy sudah rotate token). */
export async function api<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`/api/backend/${path}`, {
    ...init,
    headers: { "content-type": "application/json", ...init?.headers },
  });
  if (res.status === 401) {
    await sleep(300);
    const retry = await fetch(`/api/backend/${path}`, {
      ...init,
      headers: { "content-type": "application/json", ...init?.headers },
    });
    if (!retry.ok) throw await parseError(retry);
    return retry.json() as Promise<T>;
  }
  if (!res.ok) throw await parseError(res);
  return res.json() as Promise<T>;
}

/** Upload FormData (multipart) via BFF proxy — tanpa content-type agar boundary ter-set. */
export async function apiUpload<T>(path: string, form: FormData): Promise<T> {
  const res = await fetch(`/api/backend/${path}`, { method: "POST", body: form });
  if (res.status === 401) {
    await sleep(300);
    const retry = await fetch(`/api/backend/${path}`, { method: "POST", body: form });
    if (!retry.ok) throw await parseError(retry);
    return retry.json() as Promise<T>;
  }
  if (!res.ok) throw await parseError(res);
  return res.json() as Promise<T>;
}
