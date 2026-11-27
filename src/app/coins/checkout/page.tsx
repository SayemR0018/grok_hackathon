import { Suspense } from "react";
import { SandboxCheckoutClient } from "./SandboxCheckoutClient";

export default function SandboxCheckoutPage() {
  return (
    <Suspense>
      <SandboxCheckoutClient />
    </Suspense>
  );
}
