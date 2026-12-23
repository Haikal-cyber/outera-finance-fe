import type { ReactNode } from "react";
import { LogoMark } from "./logo";
import { cn } from "@/lib/cn";

/** Split editorial layout — pola artboard auth/onboarding (jud, zip, big, rio, ing). */
export function AuthShell({
  headline,
  subline,
  cardClassName = "max-w-[400px]",
  children,
}: {
  headline: ReactNode;
  subline: string;
  cardClassName?: string;
  children: ReactNode;
}) {
  return (
    <div className="flex min-h-screen bg-bo-cream text-bo-ink">
      <div className="hidden w-[560px] flex-col justify-between border-r border-bo-border bg-bo-surface p-12 lg:flex">
        <div className="flex items-center gap-2.5">
          <LogoMark />
          <span className="text-xl font-semibold">Outera</span>
        </div>
        <div>
          <h1 className="text-[44px] leading-[1.05] tracking-[-0.88px]">{headline}</h1>
          <p className="mt-4 max-w-[380px] text-sm leading-[1.6] text-bo-muted">{subline}</p>
        </div>
        <div className="text-[11px] text-bo-receding">
          © {new Date().getFullYear()} Outera · Pembukuan yang rapi, bisnis yang tenang.
        </div>
      </div>
      <div className="flex flex-1 items-center justify-center p-6">
        <div
          className={cn(
            "w-full rounded-2xl border border-bo-border bg-bo-surface p-9",
            cardClassName,
          )}
        >
          <div className="mb-6 flex items-center gap-2.5 lg:hidden">
            <LogoMark size={28} />
            <span className="text-lg font-semibold">Outera</span>
          </div>
          {children}
        </div>
      </div>
    </div>
  );
}
