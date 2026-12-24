# ONEDROP Store

A Cloudflare Pages storefront with a D1-backed order API and a private order dashboard.

## Cloudflare Pages setup (required once)

1. In Cloudflare Dashboard, open **Workers & Pages → D1 SQL Database → Create** and name it `onedrop-orders`.
2. Open the new database, select **Console**, and execute the complete SQL in `migrations/0001_initial.sql`.
3. Open **Workers & Pages → Pages → your ONEDROP project → Settings → Functions → D1 database bindings**.
4. Add a binding with variable name **DB** and select the `onedrop-orders` database. Save.
5. In the same Pages project, open **Settings → Variables and Secrets** and add a production secret named **ADMIN_TOKEN**. Use a long random value (at least 32 characters). Do not put it in source code or share it.
6. Trigger a new production deployment from the `main` branch.

The API becomes available at `/api/orders`. The private order dashboard is at `/admin.html`. Enter the ADMIN_TOKEN secret in the dashboard to load orders and update their status.

## Order workflow

- Website checkout sends the order to the Pages Function.
- The server validates customer fields, product IDs, sizes and prices against the D1 catalogue. The browser cannot set the final price.
- New orders are stored with status `new`.
- Admin can update status: `new`, `confirmed`, `preparing`, `shipped`, `completed`, `cancelled`.
- Instagram remains an additional contact channel via `@onedrop.az`. Instagram DMs are not automatically imported into the database; enter those orders manually in the dashboard is not currently supported.

## Current payment and fulfilment limits

The store currently accepts order requests with cash-on-delivery or bank-transfer preference. It does **not** collect card payments, calculate courier fees, sync courier tracking, or reserve stock by size. Do not describe an order as paid or stock-confirmed until you verify it manually. Payment gateway onboarding and merchant credentials are required before enabling online card payments.

## Catalogue and brand system

- Current catalogue prices are provisional: hoodies 89 AZN, T-shirt 49 AZN. Confirm before public sales.
- Confirm garment dimensions and availability against physical production samples.
- The visual system uses a neutral permanent brand base. Each drop can set its own accent without recoloring the entire storefront.
