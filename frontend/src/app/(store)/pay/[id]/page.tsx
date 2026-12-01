import { Suspense } from "react";
import { Spinner } from "@/components/ui";
import { PaymentView } from "./PaymentView";

export const metadata = { title: "الدفع عبر شام كاش" };

export default function PaymentPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[60vh] items-center justify-center">
          <Spinner />
        </div>
      }
    >
      <PaymentView />
    </Suspense>
  );
}
