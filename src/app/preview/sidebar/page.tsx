"use client";

import { AppShell } from "@/app/app/_components/app-shell";

/** Halaman preview sementara untuk memverifikasi sidebar tanpa sesi login. */
export default function Page() {
  return (
    <AppShell>
      <div className="text-sm text-bo-muted">Preview sidebar — konten dummy.</div>
    </AppShell>
  );
}
