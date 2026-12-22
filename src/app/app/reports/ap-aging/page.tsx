import { ModulePlaceholder } from "@/components/app-ui";

export default function Page() {
  return (
    <ModulePlaceholder
      title="Umur Hutang"
      description="Aging hutang per pemasok."
      endpoints={["/v1/reports/ap-aging"]}
    />
  );
}
