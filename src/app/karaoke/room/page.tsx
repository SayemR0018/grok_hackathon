"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { KaraokeRoomClient } from "./KaraokeRoomClient";

function Room() {
  const id = useSearchParams().get("id") ?? "";
  return <KaraokeRoomClient key={id} duelId={id} />;
}

export default function Page() {
  return (
    <Suspense>
      <Room />
    </Suspense>
  );
}
