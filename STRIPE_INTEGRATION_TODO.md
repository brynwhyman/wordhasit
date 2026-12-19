# Stripe integration: what's left

Word Has It takes payments with Stripe's **embedded form** (`ui_mode: "form"`). The form appears on our own page when someone taps the pay button; there is no redirect to a Stripe-hosted page.

## Values to Replace

There are no placeholder values in the code. The existing Checkout Session call already had real values for every parameter that the setup marks as sample-only, so they were kept:

**Files containing these values:**
- [src/lib/payments.ts](src/lib/payments.ts)

| Field | Current value | Notes |
|-------|---------------|-------|
| mode | `payment` | Correct: the speech and keepsake are one-off payments. |
| return_url | `${APP_URL}/projects/{id}/draft?paid=1&session_id={CHECKOUT_SESSION_ID}` (or `/keepsake`) | The page the buyer was paying from. It looks the session up with Stripe and unlocks straight away. |
| line_items | Inline `price_data` in the visitor's currency, amount from `PRICE_TABLE` in [src/lib/pricing.ts](src/lib/pricing.ts), `tax_behavior: "inclusive"`, tax code `txcd_10000000` | No Stripe Price IDs needed. To change prices, edit `PRICE_TABLE`. |

## Configured Parameters

These parameters were configured in Checkout Studio and are already set correctly.

**Files containing these parameters:**
- [src/lib/payments.ts](src/lib/payments.ts)

| Parameter | Value |
|-----------|-------|
| ui_mode | `form` |
| integration_identifier | `custom_embedded_web_0001` |
| billing_address_collection | `auto` |
| phone_number_collection | `{ enabled: false }` |
| automatic_tax | `{ enabled: true, address_collection_precision: "minimal" }` when `STRIPE_AUTOMATIC_TAX=true`, otherwise `{ enabled: false }` |
| submit_type | `auto` |
| payment_method_collection | Not sent, because it only applies to subscriptions and these are one-off payments. |

Kept from the existing call: `customer_email`, `metadata` (project id and product, used by the webhook), `allow_promotion_codes: true`.

Removed from the existing call: `success_url` and `cancel_url` (hosted-page only).

## Setup

### Done already

- Live webhook endpoint `https://wordhasit.app/api/stripe/webhook` (id `we_1UoAFyLAiHi9K0iP…`), listening for `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired` and `charge.refunded`, on API version `2026-12-16.endive`.
- `STRIPE_SECRET_KEY` is in Vercel. It must be the **live** key (`sk_live_…`), because the webhook is in live mode.

### You need to do

1. **Publishable key:** Stripe Dashboard → Developers → API keys → copy the **Publishable key** (`pk_live_…`). In Vercel add `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` with that value.
2. **Webhook signing secret:** Stripe Dashboard → Developers → Webhooks → the `wordhasit.app` endpoint → **Signing secret** → Reveal. In Vercel add `STRIPE_WEBHOOK_SECRET` with that value.
3. **Redeploy** in Vercel. `NEXT_PUBLIC_` values are built into the page, so they only apply after a new deploy.
4. **Stripe account settings** (Dashboard → Settings → Business):
   - The public business website and description still describe a different product. Update them to wordhasit.app and "Wedding speech writing tool", or Stripe may question payments.
   - Add a **support email** so receipts show where to reply.
   - Stripe lists an identity check (live photo of your ID) as **past due**. Finish it, or Stripe may pause payments or payouts.
5. **Receipts:** Settings → Customer emails → turn on **Successful payments**.

## Project structure

No new files or routes besides this one. Changed:

- [src/lib/payments.ts](src/lib/payments.ts): the Checkout Session call, which now returns the session's client secret.
- [src/app/actions/organiser.ts](src/app/actions/organiser.ts): the two pay actions pass the client secret back to the page.
- [src/components/organiser/await-payment.tsx](src/components/organiser/await-payment.tsx): `StripeCheckoutForm`, which loads Stripe.js from `js.stripe.com/dahlia`, mounts the form and confirms the payment.
- [src/components/organiser/voice-form.tsx](src/components/organiser/voice-form.tsx) and [keepsake-tools.tsx](src/components/organiser/keepsake-tools.tsx): show the form in place of the pay button.
- [next.config.ts](next.config.ts): the Content Security Policy allows Stripe.js, its frames, Link and 3-D Secure.

## How it works

1. The organiser taps "Unlock the draft" with their local price, like £25 (or the keepsake button).
2. A server action works out the price from the visitor's country, creates a Checkout Session (`ui_mode: "form"`) in that currency and returns its client secret.
3. The page loads Stripe.js and mounts the embedded form in place of the button.
4. When the buyer confirms, Stripe takes the payment (handling 3-D Secure if needed) and sends them to `return_url`.
5. The return page retrieves the session from Stripe and unlocks immediately if it's paid. The webhook does the same independently, so a payment is never lost if the buyer closes the tab.
6. Refunds arrive by webhook and are recorded. Access isn't taken away.

Without Stripe keys (local development) the app uses a simulated checkout at `/dev/checkout`, so the full flow can be run without paying.

## Testing

This account only has live mode connected, so the simplest real test is:

1. Buy the speech on wordhasit.app with your own card.
2. Check the draft unlocks and the payment shows in the Dashboard with the right description.
3. Refund it from the Dashboard and check the refund appears.

To test without real money, create a Stripe **sandbox**, use its `sk_test_…` and `pk_test_…` keys on a Vercel Preview deployment, add a test-mode webhook for that preview's URL, and pay with:

| Card | Result |
|------|--------|
| 4242 4242 4242 4242 | Succeeds |
| 4000 0025 0000 3155 | Asks for 3-D Secure |
| 4000 0000 0000 9995 | Declined (insufficient funds) |

Use any future expiry date and any CVC.

## Next steps

- Prices live in `PRICE_TABLE` in [src/lib/pricing.ts](src/lib/pricing.ts), one row per currency. Changing them there changes the site and checkout together.
- Promotion codes created in the Dashboard (Products → Coupons) work at checkout straight away.
- To collect VAT or sales tax, add your head office address and registrations in the Dashboard (Settings → Tax), then set `STRIPE_AUTOMATIC_TAX=true`. Prices include tax, so customers pay the same either way.
- Payments, refunds and comps are visible at `/admin`.

## Resources

- https://support.stripe.com
- https://docs.stripe.com/mcp
