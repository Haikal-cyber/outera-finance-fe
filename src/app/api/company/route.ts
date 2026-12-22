import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import { COOKIE_CO } from "@/lib/api";
import { backendFetch, setCompanyCookie } from "@/lib/server/backend";

interface Membership {
  company: { id: string; name: string };
  role?: { name: string };
}

/** GET → { data: [{id, name, role}], current: company_id aktif | null } */
export async function GET() {
  const store = await cookies();
  const res = await backendFetch(store, "companies");
  const data = await res.json();
  if (!res.ok) return NextResponse.json(data, { status: res.status });

  const companies = (data as Membership[]).map((m) => ({
    id: m.company.id,
    name: m.company.name,
    role: m.role?.name,
  }));
  return NextResponse.json({ data: companies, current: store.get(COOKIE_CO)?.value ?? null });
}

/** POST {company_id} → set cookie company aktif. */
export async function POST(req: NextRequest) {
  const { company_id } = (await req.json()) as { company_id?: string };
  if (!company_id) {
    return NextResponse.json({ code: "BAD_REQUEST", message: "company_id wajib" }, { status: 400 });
  }
  const store = await cookies();
  setCompanyCookie(store, company_id);
  return NextResponse.json({ ok: true });
}
