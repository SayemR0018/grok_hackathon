"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useCurrentUser } from "@/lib/useCurrentUser";

interface CheckoutSession {
  sessionId: string;
  status: string;
  label: string;
  coins: number;
  amountCents: number;
  currency: string;
}

const TEST_CARDS = [
  { number: "4242 4242 4242 4242", result: "Succeeds" },
  { number: "4000 0000 0000 0002", result: "Declined" },
  { number: "4000 0000 0000 9995", result: "Insufficient funds" },
];

function formatCard(value: string) {
  return value
    .replace(/\D/g, "")
    .slice(0, 16)
    .replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiry(value: string) {
  const digits = value.replace(/\D/g, "").slice(0, 4);
  return digits.length > 2 ? `${digits.slice(0, 2)} / ${digits.slice(2)}` : digits;
}

/**
 * Stripe-style sandbox checkout used when no Stripe Payment Link is
 * configured. It mirrors Stripe test-mode card behaviour entirely in the
 * browser, so the coin economy demo works on a static deploy.
 */
export function SandboxCheckoutClient() {
  const router = useRouter();
  const sessionId = useSearchParams().get("session_id") ?? "";
  const { loaded, profile } = useCurrentUser();
  const [session, setSession] = useState<CheckoutSession | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [card, setCard] = useState("");
  const [expiry, setExpiry] = useState("");
  const [cvc, setCvc] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [payError, setPayError] = useState<string | null>(null);

  useEffect(() => {
    if (!loaded || !profile) return;
    fetch(`/api/coins/session?session_id=${encodeURIComponent(sessionId)}`)
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Checkout session not found");
        if (data.status !== "pending") {
          router.replace(`/coins/success?session_id=${encodeURIComponent(sessionId)}`);
          return;
        }
        setSession(data);
      })
      .catch((caught) => setLoadError(caught instanceof Error ? caught.message : "Checkout session not found"));
  }, [loaded, profile, router, sessionId]);

  async function pay(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setPayError(null);
    try {
      const response = await fetch("/api/coins/sandbox/pay", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId, cardNumber: card, expiry, cvc }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Payment failed");
      await new Promise((resolve) => setTimeout(resolve, 600));
      router.push(data.redirectTo);
    } catch (caught) {
      setPayError(caught instanceof Error ? caught.message : "Payment failed");
      setBusy(false);
    }
  }

  if (loaded && !profile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <p className="font-display text-xl text-chalk">Sign in to complete checkout.</p>
      </div>
    );
  }
  if (loadError) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <p className="font-display text-xl text-chalk">{loadError}</p>
        <Link href="/coins" className="btn-gold mt-6 inline-block rounded-lg px-6 py-3">
          Back to coin shop
        </Link>
      </div>
    );
  }
  if (!session) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center text-chalk-dim sm:px-6">
        Opening secure checkout…
      </div>
    );
  }

  const price = new Intl.NumberFormat(undefined, {
    style: "currency",
    currency: session.currency.toUpperCase(),
  }).format(session.amountCents / 100);

  return (
    <div className="mx-auto max-w-5xl px-4 py-10 sm:px-6">
      <div className="mb-6 flex items-center justify-between gap-3">
        <Link href="/coins" className="text-sm text-chalk-dim hover:text-chalk">
          ← Back to coin shop
        </Link>
        <span className="rounded-md bg-[#ffde92] px-2.5 py-1 text-[11px] font-bold uppercase tracking-wide text-[#8a5300]">
          Test mode
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="panel rounded-2xl p-7">
          <p className="eyebrow">Check-In Champions</p>
          <p className="mt-3 text-sm text-chalk-dim">{session.label} coin pack</p>
          <p className="font-score mt-1 text-5xl text-chalk">{price}</p>
          <div className="mt-8 flex items-center justify-between border-t border-chalk/10 pt-5 text-sm">
            <span className="text-chalk">{session.coins.toLocaleString()} Check-In Champions coins</span>
            <span className="font-score text-chalk">{price}</span>
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-chalk/10 pt-3 text-sm">
            <span className="text-chalk-dim">Total due</span>
            <span className="font-score text-gold-bright">{price}</span>
          </div>

          <div className="mt-8 rounded-xl border border-chalk/10 bg-chalk/5 p-4">
            <p className="eyebrow !text-[9px]">Stripe test cards</p>
            <ul className="mt-2 space-y-1.5">
              {TEST_CARDS.map((test) => (
                <li key={test.number}>
                  <button
                    type="button"
                    onClick={() => setCard(test.number)}
                    className="flex w-full items-center justify-between rounded px-2 py-1 text-left text-xs hover:bg-chalk/10"
                  >
                    <span className="font-score text-chalk">{test.number}</span>
                    <span className="text-chalk-dim">{test.result}</span>
                  </button>
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-chalk-dim">Any future expiry date and any 3-digit CVC.</p>
          </div>
        </section>

        <form onSubmit={pay} className="panel rounded-2xl p-7">
          <h1 className="font-display text-xl text-chalk">Pay with card</h1>

          <label className="mt-5 block">
            <span className="eyebrow">Card information</span>
            <input
              className="input-field mt-1"
              inputMode="numeric"
              autoComplete="cc-number"
              placeholder="1234 1234 1234 1234"
              value={card}
              onChange={(e) => setCard(formatCard(e.target.value))}
              required
            />
          </label>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <input
              className="input-field"
              inputMode="numeric"
              autoComplete="cc-exp"
              placeholder="MM / YY"
              value={expiry}
              onChange={(e) => setExpiry(formatExpiry(e.target.value))}
              aria-label="Expiration date"
              required
            />
            <input
              className="input-field"
              inputMode="numeric"
              autoComplete="cc-csc"
              placeholder="CVC"
              value={cvc}
              onChange={(e) => setCvc(e.target.value.replace(/\D/g, "").slice(0, 4))}
              aria-label="CVC"
              required
            />
          </div>
          <label className="mt-4 block">
            <span className="eyebrow">Cardholder name</span>
            <input
              className="input-field mt-1"
              autoComplete="cc-name"
              placeholder={profile?.username ?? "Full name"}
              value={name}
              onChange={(e) => setName(e.target.value)}
            />
          </label>

          {payError && (
            <div className="mt-4 rounded-lg border border-whistle/50 bg-whistle/10 px-4 py-3 text-sm text-chalk">
              {payError}
            </div>
          )}

          <button
            type="submit"
            disabled={busy}
            className="btn-primary mt-6 w-full rounded-lg px-6 py-3 text-base disabled:opacity-60"
          >
            {busy ? "Processing…" : `Pay ${price}`}
          </button>
          <p className="mt-4 text-center text-[10px] uppercase tracking-[0.16em] text-chalk-dim/70">
            Sandbox checkout · Powered by Stripe test mode · No real charge
          </p>
        </form>
      </div>
    </div>
  );
}
