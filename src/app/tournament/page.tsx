import { Suspense } from "react";
import { TournamentClient } from "./TournamentClient";

export default function Page() {
  return (
    <Suspense>
      <TournamentClient />
    </Suspense>
  );
}
