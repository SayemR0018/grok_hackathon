"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCurrentUser } from "@/lib/useCurrentUser";

type SuccessResult = {
  status: "fulfilled" | "already_fulfilled" | "unpaid" | "missing";
  coins: number;
  balance: number | null;
};

export function CoinsSuccessClient() {
  const searchParams = useSearchParams();
  const sessionId = searchParams.get("session_id");
  const tierId = searchParams.get("tier");
  const { loaded, profile, refresh } = useCurrentUser();
  const [result, setResult] = useState<SuccessResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const requested = useRef(false);

  useEffect(() => {
    if (!loaded || !profile || !sessionId || requested.current) return;
    requested.current = true;
    fetch("/api/coins/fulfill", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId, tierId }),
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error ?? "Could not verify this purchase.");
        setResult(data);
        void refresh();
      })
      .catch((caught) => {
        setResult({ status: "missing", coins: 0, balance: null });
        setError(caught instanceof Error ? caught.message : "Could not verify this purchase.");
      });
  }, [loaded, profile, refresh, sessionId, tierId]);

  if (loaded && !profile) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center sm:px-6">
        <p className="font-display text-xl text-chalk">Sign in to finish your purchase.</p>
        <p className="mt-2 text-sm text-chalk-dim">
          Use the same name you checked out with — coins are credited to that player.
        </p>
      </div>
    );
  }

  if (!sessionId) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
        <div className="panel rounded-xl p-8">
          <p className="eyebrow">Stripe sandbox</p>
          <h1 className="font-display mt-2 text-3xl text-chalk">Purchase pending</h1>
          <p className="mt-4 text-sm text-whistle">Stripe did not send a checkout session id.</p>
          <Link href="/coins" className="btn-gold mt-7 inline-block rounded-lg px-6 py-3">
            Back to coin shop
          </Link>
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center text-chalk-dim sm:px-6">
        Confirming your Stripe checkout…
      </div>
    );
  }

  const fulfilled = result.status === "fulfilled" || result.status === "already_fulfilled";

  return (
    <div className="mx-auto max-w-3xl px-4 py-16 text-center sm:px-6">
      <div className="panel rounded-xl p-8">
        <p className="eyebrow">Stripe sandbox</p>
        <h1 className="font-display mt-2 text-3xl text-chalk">
          {fulfilled ? "Coins added" : "Purchase pending"}
        </h1>

        {error ? (
          <p className="mt-4 text-sm text-whistle">{error}</p>
        ) : fulfilled ? (
          <>
            <p className="font-score mt-6 text-5xl text-gold-bright">+{result.coins.toLocaleString()}</p>
            <p className="mt-1 font-display text-sm text-chalk">coins</p>
            <p className="mt-4 text-sm text-chalk-dim">
              Your balance is now{" "}
              <span className="font-score text-gold-bright">
                {result.balance?.toLocaleString()} coins
              </span>
              .
            </p>
            {result.status === "already_fulfilled" && (
              <p className="mt-3 text-xs text-chalk-dim">
                This checkout session was already credited, so no duplicate coins were added.
              </p>
            )}
          </>
        ) : (
          <p className="mt-4 text-sm text-chalk-dim">
            This checkout session has not been paid yet. Head back to the coin shop to try again.
          </p>
        )}

        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Link href="/coins" className="btn-gold rounded-lg px-6 py-3">
            Back to coin shop
          </Link>
          <Link href="/packs" className="btn-chalk rounded-lg px-6 py-3">
            Open packs
          </Link>
        </div>
      </div>
    </div>
  );
}
