# Stripe coin purchases (static edition)

Stripe is used only for demo coin purchases. It does not affect hotel booking links, inventory, or
the recommendation engine.

The app is a fully static site, so there is no server to hold a Stripe secret key, create Checkout
Sessions, or receive webhooks. Two static-friendly modes are supported instead.

## Mode 1: built-in sandbox checkout (default)

Used when no Payment Links are configured. Nothing to set up.

1. A signed-in user opens `/coins` and picks a tier.
2. `/api/coins/checkout` (served in the browser by `src/lib/local/api.ts`) records a pending
   `CoinPurchase` with a `cs_test_sandbox_…` session id.
3. The browser goes to `/coins/checkout?session_id=…`, a Stripe-style test-mode payment page.
4. The page mirrors Stripe test cards:

   | Card                  | Result             |
   | --------------------- | ------------------ |
   | `4242 4242 4242 4242` | Succeeds           |
   | `4000 0000 0000 0002` | Declined           |
   | `4000 0000 0000 9995` | Insufficient funds |

   Any future expiry and any 3-digit CVC.
5. On success it redirects to `/coins/success?session_id=…`, which credits the coins.

## Mode 2: real Stripe Payment Links (test mode)

Payment Links are hosted by Stripe, so they work from a static site.

1. In the Stripe Dashboard (test mode), create three Payment Links matching the tiers:

   | Tier ID          | Price  | Coins |
   | ---------------- | -----: | ----: |
   | `starter`        | `$5`   | 100   |
   | `pack-night`     | `$20`  | 1,000 |
   | `champion-vault` | `$100` | 5,100 |

2. For each link, open **After payment**, choose **Don't show confirmation page**, and redirect to:

   ```text
   https://<your-site>/coins/success?tier=<tier-id>&session_id={CHECKOUT_SESSION_ID}
   ```

3. Add the link URLs to Vercel (or `.env.local`) and redeploy:

   ```env
   NEXT_PUBLIC_STRIPE_LINK_STARTER="https://buy.stripe.com/test_..."
   NEXT_PUBLIC_STRIPE_LINK_PACK_NIGHT="https://buy.stripe.com/test_..."
   NEXT_PUBLIC_STRIPE_LINK_CHAMPION_VAULT="https://buy.stripe.com/test_..."
   ```

The coin shop then sends buyers to Stripe-hosted checkout (with `client_reference_id` set to the
player id), and Stripe's redirect lands on `/coins/success`.

## Fulfillment and idempotency

`fulfillCoinCheckoutSession()` in `src/lib/api/coins.ts` credits coins once per session id: the
`CoinPurchase.fulfilledAt` timestamp guards against refreshes and repeat visits, so reloading the
success page shows "already credited" instead of adding coins again.

## Limitations

- A static site cannot verify a Stripe session server-side, so the success page trusts the redirect.
  This is fine for a sandbox demo; real money needs a server (or serverless function) that verifies
  the session with the secret key or a signed webhook.
- Coin balances live in the browser's IndexedDB, per device and browser.

## Code map

| File                                         | Purpose                                         |
| -------------------------------------------- | ----------------------------------------------- |
| `src/lib/coins.ts`                           | Tiers, Payment Link config, sandbox test cards  |
| `src/lib/api/coins.ts`                       | Checkout, sandbox payment, fulfillment          |
| `src/app/coins/CoinsClient.tsx`              | Coin shop UI                                    |
| `src/app/coins/checkout/SandboxCheckoutClient.tsx` | Sandbox payment page                      |
| `src/app/coins/success/CoinsSuccessClient.tsx` | Success page and crediting                    |
