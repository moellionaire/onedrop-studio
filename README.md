# ONEDROP Store

A Cloudflare Pages storefront with a D1-backed order API, private operations dashboard, and per-size stock control.

## One-time Cloudflare setup

1. In Cloudflare Dashboard, open **Workers & Pages → D1 SQL Database → Create** and create a database named `onedrop-orders`.
2. In its SQL Console, execute the full contents of `migrations/0001_initial.sql`.
3. Execute the full contents of `migrations/0002_inventory.sql`. This adds size-level inventory and database triggers that validate and deduct stock atomically when an order is created.
4. Open **Workers & Pages → Pages → your ONEDROP project → Settings → Functions → D1 database bindings**.
5. Add a D1 binding with variable name **DB** and select `onedrop-orders`. Save.
6. In **Settings → Variables and Secrets**, add a production secret named **ADMIN_TOKEN** with a long random value (at least 32 characters). Never put it in source code or share it in chat.
7. Trigger a production deployment from the `main` branch.

The API is available at `/api/orders`; inventory is managed at `/api/orders/inventory`. The private dashboard is `/admin.html`.

## Before accepting public orders

1. Open `/admin.html`, enter the ADMIN_TOKEN and connect.
2. Open **Stok idarəetməsi** and enter the real available quantity for each product and size. All sizes start at zero and cannot be ordered until stock is entered.
3. Confirm the actual product prices in `migrations/0001_initial.sql` before launch. Current prices (89 AZN hoodies, 49 AZN T-shirt) are provisional.
4. Confirm physical garment measurements, delivery fees, pickup location, and actual product photos against production samples.

## Store workflow

- Product pages support size selection, cart quantity changes, checkout, and AZ/EN/RU content.
- The server validates customer fields, active product IDs, sizes, authoritative D1 prices, and per-size stock.
- A database trigger checks and deducts stock in the same transaction as order creation, protecting against overselling.
- Orders are saved with status `new`; admin can update status to `confirmed`, `preparing`, `shipped`, `completed`, or `cancelled`.
- Customer receives an order reference and can copy the summary and open the ONEDROP Instagram DM.

## What is not connected yet

- Card payments are not collected. Checkout records cash-on-delivery or bank-transfer preference only. Online payments require a payment provider account, merchant onboarding, and credentials.
- Instagram DMs are not automatically imported into the order database. Instagram is currently a manual contact/confirmation channel.
- Courier pricing, courier booking, and tracking are not integrated.
- No claim of payment or delivery confirmation should be made until checked manually.

## Brand direction

The permanent ONEDROP identity is neutral, editorial and tactile. Individual capsule drops can change their accent and imagery without changing the core brand system.
