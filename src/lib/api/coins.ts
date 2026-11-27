import { z } from "zod";
import type { User } from "@/lib/local/models";
import { COIN_TIERS, getCoinTier, SANDBOX_TEST_CARDS, stripeCurrency, stripePaymentLink } from "@/lib/coins";
import { prisma } from "@/lib/db";
import { ApiError } from "./core";

export const createCoinCheckoutSchema = z.object({
  tierId: z.string().min(1),
});

export const sandboxPaySchema = z.object({
  sessionId: z.string().min(1),
  cardNumber: z.string().min(12).max(23),
  expiry: z.string().regex(/^\d{2}\s*\/\s*\d{2}$/),
  cvc: z.string().regex(/^\d{3,4}$/),
});

export const fulfillCoinSchema = z.object({
  sessionId: z.string().min(1),
  tierId: z.string().nullish(),
});

function sandboxSessionId() {
  const random = Array.from(crypto.getRandomValues(new Uint8Array(12)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  return `cs_test_sandbox_${random}`;
}

/**
 * Static checkout. With a configured Stripe Payment Link the browser goes to
 * Stripe-hosted checkout (test mode); otherwise to the built-in sandbox page.
 * Both return to /coins/success, which credits coins exactly once.
 */
export async function createCoinCheckoutSession(user: User, tierId: string, origin: string) {
  const tier = getCoinTier(tierId);
  if (!tier) throw new ApiError(400, "Unknown coin pack");

  const paymentLink = stripePaymentLink(tier.id);
  if (paymentLink) {
    const url = new URL(paymentLink);
    url.searchParams.set("client_reference_id", user.id);
    return { url: url.toString(), mode: "payment_link" as const };
  }

  const sessionId = sandboxSessionId();
  await prisma.coinPurchase.create({
    data: {
      userId: user.id,
      stripeCheckoutSessionId: sessionId,
      tierId: tier.id,
      coinAmount: tier.coins,
      amountCents: tier.amountCents,
      currency: stripeCurrency(),
      status: "pending",
    },
  });
  return {
    url: `${origin}/coins/checkout?session_id=${encodeURIComponent(sessionId)}`,
    mode: "sandbox" as const,
  };
}

async function requireOwnPurchase(user: User, sessionId: string) {
  const purchase = await prisma.coinPurchase.findUnique({
    where: { stripeCheckoutSessionId: sessionId },
  });
  if (!purchase) throw new ApiError(404, "Checkout session not found");
  if (purchase.userId !== user.id) {
    throw new ApiError(403, "This checkout session belongs to another user");
  }
  return purchase;
}

export async function getSandboxCheckoutSession(user: User, sessionId: string) {
  const purchase = await requireOwnPurchase(user, sessionId);
  const tier = getCoinTier(purchase.tierId);
  return {
    sessionId,
    status: purchase.status as string,
    tierId: purchase.tierId as string,
    label: tier?.label ?? "Coin pack",
    coins: purchase.coinAmount as number,
    amountCents: purchase.amountCents as number,
    currency: purchase.currency as string,
  };
}

function passesLuhn(number: string) {
  let sum = 0;
  for (let i = 0; i < number.length; i++) {
    let digit = Number(number[number.length - 1 - i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  return number.length >= 12 && sum % 10 === 0;
}

/** Mirrors Stripe test-mode card behaviour for the sandbox checkout page. */
export async function paySandboxCheckout(user: User, body: z.infer<typeof sandboxPaySchema>) {
  const purchase = await requireOwnPurchase(user, body.sessionId);
  const redirectTo = `/coins/success?session_id=${encodeURIComponent(body.sessionId)}`;
  if (purchase.status !== "pending") return { sessionId: body.sessionId, redirectTo };

  const [month, year] = body.expiry.split("/").map((part) => Number(part.trim()));
  if (!(month >= 1 && month <= 12) || new Date(2000 + year, month, 1) <= new Date()) {
    throw new ApiError(402, "Your card's expiration date is in the past.");
  }

  const card = body.cardNumber.replace(/\D/g, "");
  if (!passesLuhn(card)) throw new ApiError(402, "Your card number is invalid.");
  if (card === SANDBOX_TEST_CARDS.declined) throw new ApiError(402, "Your card was declined.");
  if (card === SANDBOX_TEST_CARDS.insufficientFunds) {
    throw new ApiError(402, "Your card has insufficient funds.");
  }
  if (card !== SANDBOX_TEST_CARDS.success) {
    throw new ApiError(
      402,
      "Your card was declined. This is a sandbox — use the Stripe test card 4242 4242 4242 4242.",
    );
  }

  await prisma.coinPurchase.update({
    where: { stripeCheckoutSessionId: body.sessionId },
    data: { status: "paid", stripePaymentIntentId: `pi_test_sandbox_${body.sessionId.slice(-12)}` },
  });
  return { sessionId: body.sessionId, redirectTo };
}

/**
 * Credits coins once per checkout session. Sandbox sessions must have been
 * paid on the sandbox page; Payment Link sessions (cs_...) arrive from
 * Stripe's redirect with the tier in the query string. A static site cannot
 * verify a Stripe session without a secret key, so this is demo-grade.
 */
export async function fulfillCoinCheckoutSession(
  user: User,
  sessionId: string,
  tierId?: string | null,
) {
  let purchase = await prisma.coinPurchase.findUnique({
    where: { stripeCheckoutSessionId: sessionId },
  });

  if (!purchase) {
    const tier = tierId ? getCoinTier(tierId) : null;
    if (!tier || !/^cs_(test|live)_/.test(sessionId)) {
      throw new ApiError(422, "Stripe session does not match a known coin pack");
    }
    purchase = await prisma.coinPurchase.create({
      data: {
        userId: user.id,
        stripeCheckoutSessionId: sessionId,
        tierId: tier.id,
        coinAmount: tier.coins,
        amountCents: tier.amountCents,
        currency: stripeCurrency(),
        status: "paid",
      },
    });
  }

  if (purchase.userId !== user.id) {
    throw new ApiError(403, "This checkout session belongs to another user");
  }
  if (purchase.status === "pending") {
    return { status: "unpaid" as const, coins: 0, balance: null, sessionId };
  }

  const purchaseId: string = purchase.id;
  const coins: number = purchase.coinAmount;
  return prisma.$transaction(async (tx) => {
    const fulfilled = await tx.coinPurchase.updateMany({
      where: { id: purchaseId, fulfilledAt: null },
      data: { status: "fulfilled", fulfilledAt: new Date() },
    });

    if (fulfilled.count === 0) {
      const account = await tx.user.findUniqueOrThrow({ where: { id: user.id } });
      return { status: "already_fulfilled" as const, coins, balance: account.currency as number, sessionId };
    }

    const account = await tx.user.update({
      where: { id: user.id },
      data: { currency: { increment: coins } },
    });
    return { status: "fulfilled" as const, coins, balance: account.currency as number, sessionId };
  });
}

export function publicCoinTiers() {
  return COIN_TIERS;
}
