"use client";

import { installLocalApi } from "@/lib/local/api";

// Runs at module evaluation, before any component effect issues a fetch.
installLocalApi();

export function LocalApiBoot() {
  return null;
}
