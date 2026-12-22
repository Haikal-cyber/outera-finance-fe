import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { refreshTokens } from "@/lib/server/backend";

export async function POST() {
  const store = await cookies();
  const tokens = await refreshTokens(store);
  if (!tokens) return NextResponse.json({ code: "UNAUTHORIZED", message: "Sesi berakhir" }, { status: 401 });
  return NextResponse.json({ ok: true });
}
