import { ModulePlaceholder } from "@/components/app-ui";

export default function Page() {
  return (
    <ModulePlaceholder
      title="Umur Piutang"
      description="Aging piutang per pelanggan."
      endpoints={["/v1/reports/ar-aging"]}
    />
  );
}
