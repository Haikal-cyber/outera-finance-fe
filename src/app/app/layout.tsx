import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { COOKIE_RT } from "@/lib/api";
import { AppShell } from "./_components/app-shell";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const store = await cookies();
  if (!store.get(COOKIE_RT)?.value) redirect("/login");

  return <AppShell>{children}</AppShell>;
}
