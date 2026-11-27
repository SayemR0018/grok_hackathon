import { Suspense } from "react";
import { TournamentHistoryDetailClient } from "./TournamentHistoryDetailClient";

export default function Page() {
  return (
    <Suspense>
      <TournamentHistoryDetailClient />
    </Suspense>
  );
}
