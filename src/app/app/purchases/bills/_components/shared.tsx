export function billDisplayStatus(
  status: string,
  dueDate?: string | null,
  outstanding?: string | number,
): string {
  if (
    (status === "posted" || status === "partial") &&
    dueDate &&
    Number(outstanding ?? 0) > 0 &&
    new Date(dueDate).getTime() < Date.now()
  ) {
    return "overdue";
  }
  return status;
}

const LABELS: Record<string, string> = {
  draft: "Draft",
  posted: "Posted",
  partial: "Sebagian",
  paid: "Lunas",
  cancelled: "Void",
  overdue: "Overdue",
};

/** Pill status ala desain bill list: rounded-full text-[11px] — netral seragam. */
export function BillStatusPill({ status }: { status: string }) {
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-normal text-bo-body">
      {LABELS[status] ?? status}
    </span>
  );
}
