export const COIN_TIERS = [
  {
    id: "starter",
    priceLabel: "$5",
    amountCents: 500,
    coins: 100,
    label: "Starter stack",
    badge: null,
  },
  {
    id: "pack-night",
    priceLabel: "$20",
    amountCents: 2000,
    coins: 1000,
    label: "Pack night",
    badge: null,
  },
  {
    id: "champion-vault",
    priceLabel: "$100",
    amountCents: 10000,
    coins: 5100,
    label: "Champion vault",
    badge: "Best value",
  },
] as const;

export type CoinTierId = (typeof COIN_TIERS)[number]["id"];

export function getCoinTier(tierId: string) {
  return COIN_TIERS.find((tier) => tier.id === tierId) ?? null;
}

export function stripeCurrency() {
  return process.env.NEXT_PUBLIC_STRIPE_CURRENCY?.trim().toLowerCase() || "cad";
}

/**
 * Optional Stripe Payment Links (test mode), one per tier. Payment Links are
 * Stripe-hosted, so they work from a fully static site with no server or
 * secret key. Leave unset to use the built-in sandbox checkout page.
 * NEXT_PUBLIC_* values must be referenced literally so Next can inline them.
 */
const PAYMENT_LINKS: Record<CoinTierId, string | undefined> = {
  starter: process.env.NEXT_PUBLIC_STRIPE_LINK_STARTER,
  "pack-night": process.env.NEXT_PUBLIC_STRIPE_LINK_PACK_NIGHT,
  "champion-vault": process.env.NEXT_PUBLIC_STRIPE_LINK_CHAMPION_VAULT,
};

export function stripePaymentLink(tierId: CoinTierId): string | null {
  return PAYMENT_LINKS[tierId]?.trim() || null;
}

/** Stripe test cards accepted by the built-in sandbox checkout. */
export const SANDBOX_TEST_CARDS = {
  success: "4242424242424242",
  declined: "4000000000000002",
  insufficientFunds: "4000000000009995",
} as const;
