/**
 * In-browser replacement for the Next.js route handlers that lived under
 * src/app/api. Pages keep calling fetch("/api/..."); installLocalApi() routes
 * those requests to the same service functions, running against the
 * IndexedDB-backed store, so the app works as a fully static export.
 */

import { clearSessionUser } from "@/lib/auth";
import {
  callDuelStat,
  callStatSchema,
  cancelDuel,
  createCoinCheckoutSchema,
  createCoinCheckoutSession,
  createDevLoginResponse,
  createDevLogoutResponse,
  createSearch,
  createTournamentForCard,
  createTournamentSchema,
  devLoginSchema,
  fulfillCoinCheckoutSession,
  fulfillCoinSchema,
  getCurrentUserPayload,
  getDuelView,
  getKaraokeDuelView,
  getNextSearchQuestion,
  getPackReplay,
  getSandboxCheckoutSession,
  getSearchQuestions,
  getTournamentReplay,
  getUserCollection,
  getUserSettings,
  handleApiError,
  listPackOpens,
  listTournaments,
  nextQuestionRequestSchema,
  openPack,
  openPackSchema,
  paySandboxCheckout,
  pickKaraokeCardSchema,
  pickKaraokeSongCard,
  rehydrateSavedCard,
  repeatPack,
  requireUser,
  resetUserAccount,
  respondToKaraokeInviteSchema,
  respondToKaraokeSongInvite,
  sandboxPaySchema,
  searchRequestSchema,
  sellCards,
  sellCardsSchema,
  startDuel,
  startDuelSchema,
  startKaraokeDuel,
  startKaraokeDuelSchema,
  submitKaraokeScoreSchema,
  submitKaraokeSongScore,
  updateProfileSchema,
  updateSettingsSchema,
  updateUserProfile,
  updateUserSettings,
} from "@/lib/api";
import { ApiError } from "@/lib/api/core";
import { searchCities } from "@/lib/cities";
import { prisma } from "@/lib/db";
import { prepareCommentaryAudio } from "@/lib/presentation/audio.server";
import { renderPresentationCommentary } from "@/lib/presentation/commentary.server";
import { commentaryRequestSchema } from "@/lib/presentation/cues";
import {
  resolveCardSelectionEvent,
  resolveJourneyEvent,
  resolvePresentationEvent,
} from "@/lib/presentation/events.server";
import { withDb } from "./store";

interface RouteContext {
  params: Record<string, string>;
  query: URLSearchParams;
  body: unknown;
}

type Handler = (ctx: RouteContext) => Promise<unknown> | unknown;

interface Route {
  method: string;
  pattern: RegExp;
  keys: string[];
  handler: Handler;
}

const routes: Route[] = [];

function route(method: string, path: string, handler: Handler) {
  const keys: string[] = [];
  const pattern = new RegExp(
    `^${path.replace(/:(\w+)/g, (_, key: string) => {
      keys.push(key);
      return "([^/]+)";
    })}/?$`,
  );
  routes.push({ method, pattern, keys, handler });
}

async function audioResponse(model: "presentationAudio" | "karaokeSongAudio", cacheKey: string) {
  const asset = await prisma[model].findUnique({ where: { cacheKey } });
  if (!asset) throw new ApiError(404, "Audio not found");
  return new Response(new Blob([asset.audio], { type: asset.mimeType }), {
    headers: { "Content-Type": asset.mimeType },
  });
}

// Account & session
route("GET", "/api/me", () => getCurrentUserPayload());
route("PATCH", "/api/me", async ({ body }) =>
  updateUserProfile((await requireUser()).id, updateProfileSchema.parse(body)),
);
route("POST", "/api/dev/login", ({ body }) => createDevLoginResponse(devLoginSchema.parse(body).username));
route("POST", "/api/dev/logout", () => createDevLogoutResponse());
route("GET", "/api/settings", async () => getUserSettings(await requireUser()));
route("PATCH", "/api/settings", async ({ body }) =>
  updateUserSettings((await requireUser()).id, updateSettingsSchema.parse(body)),
);
route("POST", "/api/account/reset", async () => {
  await resetUserAccount(await requireUser());
  clearSessionUser();
  return { ok: true, redirectTo: "/" };
});
route("GET", "/api/cities/search", async ({ query }) => ({
  results: await searchCities(query.get("q") ?? ""),
}));

// Cards
route("GET", "/api/cards", async () => getUserCollection(await requireUser()));
route("POST", "/api/cards/sell", async ({ body }) =>
  sellCards(await requireUser(), sellCardsSchema.parse(body).cardIds),
);
route("GET", "/api/cards/:id/rehydrate", async ({ params }) =>
  rehydrateSavedCard(await requireUser(), params.id),
);

// Search & packs
route("POST", "/api/search", async ({ body }) =>
  createSearch(await requireUser(), searchRequestSchema.parse(body)),
);
route("GET", "/api/search/:id/questions", async ({ params }) =>
  getSearchQuestions(params.id, (await requireUser()).id),
);
route("POST", "/api/search/:id/questions", async ({ params, body }) =>
  getNextSearchQuestion(params.id, (await requireUser()).id, nextQuestionRequestSchema.parse(body ?? {}).answers),
);
route("GET", "/api/packs", async () => ({ packs: await listPackOpens(await requireUser()) }));
route("POST", "/api/packs/open", async ({ body }) => {
  const { searchId, scope } = openPackSchema.parse(body);
  return openPack(await requireUser(), searchId, scope);
});
route("GET", "/api/packs/:id", async ({ params }) => getPackReplay(await requireUser(), params.id));
route("POST", "/api/packs/:id/repeat", async ({ params }) => repeatPack(await requireUser(), params.id));

// Tournaments
route("GET", "/api/tournaments", async () => ({ tournaments: await listTournaments(await requireUser()) }));
route("POST", "/api/tournaments", async ({ body }) =>
  createTournamentForCard(await requireUser(), createTournamentSchema.parse(body)),
);
route("GET", "/api/tournaments/:id", async ({ params }) =>
  getTournamentReplay(await requireUser(), params.id),
);

// Presentation commentary
route("POST", "/api/presentation/commentary", async ({ body: raw }) => {
  const body = commentaryRequestSchema.parse(raw);
  const event =
    body.source === "journey"
      ? resolveJourneyEvent(body.cue.moment)
      : body.source === "card"
        ? await resolveCardSelectionEvent(await requireUser(), body.cardId)
        : await resolvePresentationEvent(await requireUser(), body.tournamentId, body.cue);
  const rendered = await renderPresentationCommentary(event);
  const audio = body.audio
    ? await prepareCommentaryAudio(event.kind, rendered.caption)
    : { status: "not_requested" as const, cacheKey: null };
  return {
    event,
    caption: rendered.caption,
    captionSource: rendered.source,
    audioUrl: audio.cacheKey ? `/api/presentation/audio/${audio.cacheKey}` : null,
    audioStatus: audio.status,
  };
});
route("GET", "/api/presentation/audio/:key", ({ params }) => audioResponse("presentationAudio", params.key));

// Coins (static Stripe)
route("POST", "/api/coins/checkout", async ({ body }) =>
  createCoinCheckoutSession(
    await requireUser(),
    createCoinCheckoutSchema.parse(body).tierId,
    window.location.origin,
  ),
);
route("GET", "/api/coins/session", async ({ query }) =>
  getSandboxCheckoutSession(await requireUser(), query.get("session_id") ?? ""),
);
route("POST", "/api/coins/sandbox/pay", async ({ body }) =>
  paySandboxCheckout(await requireUser(), sandboxPaySchema.parse(body)),
);
route("POST", "/api/coins/fulfill", async ({ body }) => {
  const { sessionId, tierId } = fulfillCoinSchema.parse(body);
  return fulfillCoinCheckoutSession(await requireUser(), sessionId, tierId);
});

// Duels
route("POST", "/api/duel/start", async ({ body }) => startDuel(await requireUser(), startDuelSchema.parse(body)));
route("GET", "/api/duel/:id", async ({ params }) => getDuelView(await requireUser(), params.id));
route("POST", "/api/duel/:id/call", async ({ params, body }) =>
  callDuelStat(await requireUser(), params.id, callStatSchema.parse(body)),
);
route("POST", "/api/duel/:id/cancel", async ({ params }) => cancelDuel(await requireUser(), params.id));

// Karaoke bonus round
route("POST", "/api/karaoke/start", async ({ body }) =>
  startKaraokeDuel(await requireUser(), startKaraokeDuelSchema.parse(body)),
);
route("GET", "/api/karaoke/audio/:key", ({ params }) => audioResponse("karaokeSongAudio", params.key));
route("GET", "/api/karaoke/:id", async ({ params }) => getKaraokeDuelView(await requireUser(), params.id));
route("POST", "/api/karaoke/:id/pick", async ({ params, body }) =>
  pickKaraokeSongCard(await requireUser(), params.id, pickKaraokeCardSchema.parse(body)),
);
route("POST", "/api/karaoke/:id/respond", async ({ params, body }) =>
  respondToKaraokeSongInvite(await requireUser(), params.id, respondToKaraokeInviteSchema.parse(body)),
);
route("POST", "/api/karaoke/:id/score", async ({ params, body }) =>
  submitKaraokeSongScore(await requireUser(), params.id, submitKaraokeScoreSchema.parse(body)),
);

async function readBody(request: Request): Promise<unknown> {
  if (request.method === "GET" || request.method === "HEAD") return undefined;
  const text = await request.text();
  if (!text) return undefined;
  try {
    return JSON.parse(text);
  } catch {
    throw new ApiError(400, "Invalid JSON body");
  }
}

export async function handleLocalRequest(request: Request): Promise<Response> {
  const url = new URL(request.url);
  const method = request.method.toUpperCase();
  for (const candidate of routes) {
    if (candidate.method !== method) continue;
    const match = candidate.pattern.exec(url.pathname);
    if (!match) continue;
    const params = Object.fromEntries(candidate.keys.map((key, i) => [key, decodeURIComponent(match[i + 1])]));
    return withDb(async () => {
      try {
        const body = await readBody(request);
        const result = await candidate.handler({ params, query: url.searchParams, body });
        return result instanceof Response ? result : Response.json(result ?? null);
      } catch (error) {
        return handleApiError(error);
      }
    });
  }
  return Response.json({ error: "Not found" }, { status: 404 });
}

declare global {
  interface Window {
    __cicLocalApiInstalled?: boolean;
  }
}

/** Patch window.fetch so same-origin /api/* requests are served in the browser. */
export function installLocalApi() {
  if (typeof window === "undefined" || window.__cicLocalApiInstalled) return;
  window.__cicLocalApiInstalled = true;
  const nativeFetch = window.fetch.bind(window);
  window.fetch = async (input: RequestInfo | URL, init?: RequestInit) => {
    const request = new Request(input, init);
    const url = new URL(request.url);
    if (url.origin === window.location.origin && url.pathname.startsWith("/api/")) {
      return handleLocalRequest(request);
    }
    return nativeFetch(input, init);
  };
}
