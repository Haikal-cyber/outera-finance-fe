import { Suspense } from "react";
import { OrderForm } from "../_components/order-form";

export default function Page() {
  return (
    <Suspense>
      <OrderForm />
    </Suspense>
  );
}
