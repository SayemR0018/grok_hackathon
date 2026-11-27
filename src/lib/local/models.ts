/**
 * Browser-side record types. These mirror the original Prisma schema so the
 * service layer keeps its contracts while persisting to IndexedDB instead of
 * Postgres (see src/lib/local/store.ts).
 */

import type { LocalDb } from "./store";

export type JsonValue = string | number | boolean | null | JsonObject | JsonArray;
export type JsonObject = { [key: string]: JsonValue };
export type JsonArray = JsonValue[];

export interface User {
  id: string;
  auth0Sub: string;
  username: string;
  email: string | null;
  avatarUrl: string | null;
  bio: string;
  wins: number;
  losses: number;
  currentWinStreak: number;
  bestWinStreak: number;
  currency: number;
  xp: number;
  level: number;
  packsOpened: number;
  matchesPlayed: number;
  mvpCount: number;
  numberOfKids: number;
  homeCity: string | null;
  defaultAdults: number;
  lastLoginAt: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface Duel {
  id: string;
  status: string;
  player1Id: string;
  player1CardIds: JsonValue;
  player2Id: string | null;
  player2CardIds: JsonValue | null;
  turnPlayerId: string | null;
  rounds: JsonValue;
  player1Wins: number;
  player2Wins: number;
  winnerId: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface KaraokeDuel {
  id: string;
  status: string;
  sourceDuelId: string;
  invitedById: string;
  player1Id: string;
  player1CardId: string | null;
  player2Id: string;
  player2CardId: string | null;
  player1Lyrics: string | null;
  player2Lyrics: string | null;
  player1AudioCacheKey: string | null;
  player2AudioCacheKey: string | null;
  player1LoudnessScore: number | null;
  player2LoudnessScore: number | null;
  winnerId: string | null;
  verdict: JsonValue | null;
  createdAt: Date;
  updatedAt: Date;
}

// eslint-disable-next-line @typescript-eslint/no-namespace
export namespace Prisma {
  export type InputJsonValue = JsonValue;
  export type TransactionClient = LocalDb;
}
