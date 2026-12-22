export const EXPENSE_CATEGORIES = [
  "Sewa",
  "Utilitas",
  "Entertain",
  "Software",
  "Transport",
  "ATK",
  "Gaji",
  "Marketing",
  "Lainnya",
];

/** Pill status ala desain expense list: draft→Pending, posted→Posted, cancelled→Void. */
export function ExpenseStatusPill({ status }: { status: string }) {
  const label = status === "draft" ? "Pending" : status === "cancelled" ? "Void" : "Posted";
  return (
    <span className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-normal text-bo-body">
      {label}
    </span>
  );
}
