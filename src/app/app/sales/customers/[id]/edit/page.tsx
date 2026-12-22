import { use } from "react";
import { CustomerForm } from "../../_components/form";

export default function EditCustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <CustomerForm id={id} />;
}
