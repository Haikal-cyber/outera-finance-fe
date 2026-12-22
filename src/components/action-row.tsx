import { ChevronRight } from "lucide-react";
import { cn } from "@/lib/cn";

export function ActionRow({
  icon,
  label,
  onClick,
  disabled,
  danger,
}: {
  icon: React.ReactNode;
  label: string;
  onClick?: () => void;
  disabled?: boolean;
  danger?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="group flex items-center gap-2.5 border-b border-bo-border px-[18px] py-2 text-left transition-colors last:border-0 enabled:cursor-pointer enabled:hover:bg-bo-canvas disabled:cursor-not-allowed disabled:opacity-40"
    >
      <span
        className={cn(
          "shrink-0",
          danger ? "text-bo-danger" : "text-bo-muted group-hover:text-bo-accent",
        )}
      >
        {icon}
      </span>
      <span className="flex-1">
        <span
          className={cn(
            "block text-xs font-medium",
            danger ? "text-bo-danger" : "text-bo-ink group-hover:text-bo-accent",
          )}
        >
          {label}
        </span>
      </span>
      <ChevronRight className="size-3.5 text-bo-receding transition-transform group-hover:translate-x-0.5 group-hover:text-bo-accent" />
    </button>
  );
}
