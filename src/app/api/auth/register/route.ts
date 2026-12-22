import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { BACKEND_URL, type TokenPair } from "@/lib/api";
import { setAuthCookies } from "@/lib/server/backend";

export async function POST(req: NextRequest) {
  const body = await req.text();
  const res = await fetch(`${BACKEND_URL}/v1/auth/register`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body,
  });
  const data = await res.json();
  if (!res.ok) return NextResponse.json(data, { status: res.status });

  const store = await cookies();
  setAuthCookies(store, data as TokenPair);
  return NextResponse.json({ ok: true });
}
