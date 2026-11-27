import { Suspense } from "react";
import { PackClient } from "./PackClient";

export default function Page() {
  return (
    <Suspense>
      <PackClient />
    </Suspense>
  );
}
