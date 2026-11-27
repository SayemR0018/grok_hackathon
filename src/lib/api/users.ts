import { z } from "zod";
import type { User } from "@/lib/local/models";
import { clearSessionUser, getSessionUser, isAuth0Mode, setSessionUser } from "@/lib/auth";
import { isKnownCity } from "@/lib/cities";
import { prisma } from "@/lib/db";
import { syncUser } from "@/lib/userSync";
import { ApiError } from "./core";

export const devLoginSchema = z.object({ username: z.string().trim().min(2).max(32) });

export const updateSettingsSchema = z.object({
  numberOfKids: z.number().int().min(0).max(20),
  homeCity: z.string().trim().max(80).nullable(),
  defaultAdults: z.number().int().min(1).max(16),
});

export const DEFAULT_PROFILE_BIO = "Looking for a hotel for my next";

export const updateProfileSchema = z.object({
  bio: z.string().max(160),
});

function normalizeBio(bio: string): string {
  const trimmed = bio.trim();
  return trimmed.length > 0 ? trimmed : DEFAULT_PROFILE_BIO;
}

export function getUserSettings(user: User) {
  return {
    numberOfKids: user.numberOfKids,
    homeCity: user.homeCity,
    defaultAdults: user.defaultAdults,
  };
}

export async function updateUserSettings(
  userId: string,
  data: z.infer<typeof updateSettingsSchema>,
) {
  const homeCity = data.homeCity && data.homeCity.length > 0 ? data.homeCity : null;
  if (homeCity && !(await isKnownCity(homeCity))) {
    throw new ApiError(422, "That doesn't look like a real city — pick one from the suggestions");
  }

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      numberOfKids: data.numberOfKids,
      homeCity,
      defaultAdults: data.defaultAdults,
    },
  });
  return getUserSettings(user);
}

export async function updateUserProfile(userId: string, data: z.infer<typeof updateProfileSchema>) {
  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      bio: normalizeBio(data.bio),
    },
  });
  return {
    bio: user.bio,
  };
}

export async function getCurrentUserPayload() {
  const session = getSessionUser();
  if (!session) {
    return { user: null, authMode: isAuth0Mode() ? "auth0" : "dev" };
  }

  const user = await syncUser(session);
  return {
    authMode: isAuth0Mode() ? "auth0" : "dev",
    user: {
      id: user.id,
      username: user.username,
      avatarUrl: user.avatarUrl,
      bio: user.bio ?? DEFAULT_PROFILE_BIO,
      wins: user.wins,
      losses: user.losses,
      currentWinStreak: user.currentWinStreak,
      bestWinStreak: user.bestWinStreak,
      currency: user.currency,
      xp: user.xp,
      level: user.level,
      packsOpened: user.packsOpened,
      matchesPlayed: user.matchesPlayed,
      mvpCount: user.mvpCount,
    },
  };
}

export function createDevLoginResponse(username: string) {
  setSessionUser(username);
  return Response.json({ ok: true });
}

export function createDevLogoutResponse() {
  clearSessionUser();
  return Response.json({ ok: true });
}
