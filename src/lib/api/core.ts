import { z } from "zod";
import type { Prisma, User } from "@/lib/local/models";
import { getSessionUser } from "@/lib/auth";
import { syncUser } from "@/lib/userSync";

export { PACK_COST } from "@/lib/game/economy";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}

export async function requireUser(): Promise<User> {
  const session = getSessionUser();
  if (!session) throw new ApiError(401, "Sign in to play");
  return syncUser(session);
}

export function handleApiError(error: unknown): Response {
  if (error instanceof ApiError) {
    return Response.json({ error: error.message }, { status: error.status });
  }
  if (error instanceof z.ZodError) {
    return Response.json({ error: "Invalid request", issues: error.issues }, { status: 400 });
  }
  console.error(error);
  return Response.json({ error: "Something went wrong" }, { status: 500 });
}

export function asJson<T>(value: T): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(value)) as Prisma.InputJsonValue;
}
