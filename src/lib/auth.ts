export interface SessionUser {
  sub: string;
  name: string;
  email: string | null;
  picture: string | null;
}

/**
 * Browser-only demo session. The tab's session (sessionStorage) wins so two
 * tabs can be signed in as different players for live duels; new tabs fall
 * back to the most recent sign-in (localStorage).
 */
const SESSION_KEY = "cic_session";

function read(storage: Storage | undefined): SessionUser | null {
  try {
    const raw = storage?.getItem(SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (typeof parsed.sub !== "string" || !parsed.sub.startsWith("dev|")) return null;
    return {
      sub: parsed.sub,
      name: typeof parsed.name === "string" ? parsed.name : "Traveler",
      email: null,
      picture: null,
    };
  } catch {
    return null;
  }
}

export function getSessionUser(): SessionUser | null {
  if (typeof window === "undefined") return null;
  return read(window.sessionStorage) ?? read(window.localStorage);
}

export function setSessionUser(username: string) {
  const slug = username.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const value = JSON.stringify({ sub: `dev|${slug}`, name: username });
  window.sessionStorage.setItem(SESSION_KEY, value);
  window.localStorage.setItem(SESSION_KEY, value);
}

export function clearSessionUser() {
  window.sessionStorage.removeItem(SESSION_KEY);
  window.localStorage.removeItem(SESSION_KEY);
}

export function isAuth0Mode(): boolean {
  return false;
}
