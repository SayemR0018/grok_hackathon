import { Suspense } from "react";
import { CoinsSuccessClient } from "./CoinsSuccessClient";

export default function CoinsSuccessPage() {
  return (
    <Suspense>
      <CoinsSuccessClient />
    </Suspense>
  );
}
