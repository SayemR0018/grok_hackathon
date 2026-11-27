"use client";

import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { DuelRoomClient } from "./DuelRoomClient";

function Room() {
  const id = useSearchParams().get("id") ?? "";
  return <DuelRoomClient key={id} duelId={id} />;
}

export default function Page() {
  return (
    <Suspense>
      <Room />
    </Suspense>
  );
}
