# Fase 4 - Configurator, Checkout, Order, Bukti Transfer, Wishlist, /account Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A guest configures a car (color → velg → interior → paket, live price), presses Checkout, logs in or registers, lands back on checkout with the configuration intact, places an order (`pending_payment`), sees the bank-transfer instructions, uploads a transfer proof (→ `waiting_verification`), and follows the order timeline in `/account`; customers can also keep a wishlist.

**Architecture:** Prices are computed only on the server by `App\Services\PricingService` (TS mirror `quoteConfiguration` in `resources/js/lib/pricing.ts` powers the live preview). Pressing Checkout persists a `configurations` row (guest = `user_id` null) and puts its id in the session; `/checkout` sits behind `auth` + `role:customer`, so Laravel's intended-URL redirect brings the customer back. Order creation lives in `App\Services\OrderPlacementService`, every status change goes through `App\Services\OrderStatusService` (valid transitions only, writes `order_status_histories`). Transfer proofs live on the private `local` disk and are streamed only through a policy-guarded route.

**Tech Stack:** Laravel 13 / PHP 8.5 (no intl), Inertia 3, React 19, TypeScript, Tailwind 4, shadcn/ui, Wayfinder (`--with-form`), Motion (configurator crossfade), Pest (class-style tests), Vite+ (`vp`).

**Spec:** `docs/superpowers/specs/2026-11-20-car-dealer-design.md` - sections "Arsitektur", "Database" (configurations, configuration_option, wishlists, orders, order_status_histories, payments), "Role & hak akses", "User flow → Customer", "Halaman & desain → Publik (Configurator), Customer `/account`", "Keamanan aplikasi", "Verifikasi", Fase 4 row of "Fase implementasi". Previous plans (style, existing pieces): `docs/superpowers/plans/2026-11-25-fase-3-situs-publik.md` and earlier.

## Global Constraints

- NEVER run `git commit` or `git push`, and never modify `.git`. The user commits manually. No commit steps in this plan; at the end of each task print `git status --short` and a ready-to-copy commit block.
- Prefix every bash command that runs php, composer, artisan, `npm run build` or `npm run dev` with `export PATH="$HOME/.config/herd-lite/bin:$PATH"` (PowerShell: `$env:Path = "$env:USERPROFILE\.config\herd-lite\bin;$env:Path"`).
- PHP 8.5.13 has no `intl`: never use `NumberFormatter`, `Number::format()`, `Number::currency()`. Money display uses `App\Support\Rupiah` / `resources/js/lib/format.ts` (`formatRupiah`, `formatRupiahShort`).
- Every migration must run on SQLite (tests) and MariaDB 10.4 (dev). Money columns are `unsignedBigInteger` rupiah.
- PHP tests follow the existing class style (`namespace Tests\Feature\…`, `extends Tests\TestCase`, `use RefreshDatabase`, `public function test_*(): void`); Inertia assertions use `assertInertia(fn (Assert $page) => ...)`. Files use `Storage::fake('local')`.
- JS unit tests are `*.test.ts` next to their module, import from `vite-plus/test`, run with `npx vp test run <file>`, and must not import from `@/routes`.
- Green at the end of every task: `php artisan test`, `npx vp test run`, `npm run build`, `npm run types:check`, `npm run check`, `vendor/bin/pint --test`, `vendor/bin/phpstan analyse --memory-limit=1G`.
- After any route change run `php artisan wayfinder:generate --with-form`. Generated `resources/js/{routes,actions,wayfinder}` are gitignored.
- Models use the `#[Fillable([...])]` attribute like existing models; `status`, `user_id`, `code`, money and `verified_*` columns are never fillable from requests - set them explicitly in services.
- UI copy Indonesian, identifiers English. Configurator and checkout use the dark public surface (`PublicLayout`); `/account/*` uses `AccountLayout`.
- No new packages (Composer or npm).
- Flash feedback uses `Inertia::flash('toast', ['type' => 'success'|'error', 'message' => '...'])`.
- Booking fee, bank accounts, due hours, credit options come from `config('dealer.*')` - never hard-coded.
- Browser checks use the Claude Browser pane at `http://localhost:8000` (`composer run dev`, XAMPP MySQL running, DB seeded). Never point `.env` at SQLite. Stop any server you start.

## Review Focus

1. **Tampered configuration payloads**: `color_id` or `option_ids` belonging to another car, two wheels options, a `total_price` field sent by the client, unknown ids. Expect 422 with Indonesian messages for foreign/duplicate-group ids, the client total ignored, and the stored total equal to `PricingService` output. Test owner: Task 3.
2. **Guest → login/register → checkout round-trip**: configuration must survive both login and register (and a staff account logging in must not land on checkout). Expect `/checkout` showing the same car, color and options; staff → `/dashboard` and 403 on `/checkout`. Test owner: Task 4.
3. **Another customer's resources**: opening `/account/orders/{code}` or the proof URL of someone else's order, uploading to it, or claiming another user's configuration id put in the session. Expect 403 (orders/proofs) and 404 for a foreign configuration; staff may open any proof. Test owner: Tasks 4, 5.
4. **Bad proof uploads**: a `.php` renamed `.jpg`, a 3 MB image, a `.gif`, a future `transfer_date`, an unknown destination bank, and uploading while the order is already `waiting_verification`. Expect validation errors (or a 403/toast for the wrong status), no file on disk, no `payments` row, status unchanged. Test owner: Task 5.
5. **Double submit / stale checkout**: pressing "Buat Pesanan" twice, browser back then resubmit, or the car becoming `draft`/`sold_out` between configure and checkout. Expect exactly one order per configuration (second submit redirects to the existing order), and an unavailable car → redirect to the car page with error toast "Mobil ini sudah tidak tersedia." and no order. Test owner: Task 4.

## Rulings (spec silent or in tension)

- **Configurator selection rules.** Color: required when the car has colors, otherwise null. `wheels` and `interior`: at most one each (radio, "Standar" = none). `package`: any number (checkboxes). Every id must belong to the car. Only `status = published` cars can be configured; draft/sold_out/trashed → 404, and the Detail page shows the "Konfigurasi" CTA only for published cars. Initial state: first color (by id), no options.
- **Price formula.** `total = base_price + color.price_delta + Σ option.price`. `PricingService::quote(Car $car, ?CarColor $color, Collection $options): array{base_price: int, color_delta: int, options_total: int, total: int}`. TS `quoteConfiguration(basePrice: number, colorDelta: number, optionPrices: number[]): ConfigurationQuote` returns the same keys camelCased. Fixture both sides: base 485 000 000, color +7 500 000, options 12 000 000 + 3 500 000 → options_total 15 500 000, total 508 000 000.
- **Configuration persistence.** `POST /cars/{car:slug}/configure` (public, rate limiter `configurations` 20/minute per IP) validates, creates `configurations` (`user_id` = auth id or null, `car_id`, `car_color_id`, `total_price`) + `configuration_option` rows (price snapshot), stores the id in session key `checkout.configuration_id`, and redirects to `checkout.show`. Guests are bounced to login by the `auth` middleware, which records `url.intended = /checkout`; the existing `RoleRedirectResponse` already honours intended for customers and clears it for staff. On `GET /checkout`, a configuration with `user_id` null is claimed by the current user; one owned by someone else → 404; missing session key → redirect to `cars.index` with toast "Pilih dan konfigurasi mobil dulu."
- **Order fields.** `code` = `PM-{yymm}-{seq4}` (e.g. `PM-2611-0001`), sequence restarts monthly, generated inside the placement transaction (`lockForUpdate` on the month's latest order). `subtotal` = configuration total; `booking_fee` = `config('dealer.booking_fee')`; `payment_scheme` cash|credit; credit stores `dp_amount`, `tenor_months`, `monthly_installment` from `CreditSimulator::simulate(subtotal, dp_percent, tenor)` (dp_percent and tenor must be in `config('dealer.credit')` lists); cash leaves them null. `delivery_method` pickup → `showroom_id` required (exists); delivery → `delivery_address` required (10–500 chars), `showroom_id` = car's showroom. `payment_due_at = now() + config('dealer.payment_due_hours')` (display only, no auto-cancel). `car_name` = "{brand} {name} {year}", `color_name` nullable snapshot. `notes` nullable ≤ 1000. Phone required (`regex:/^[0-9+\-\s]{8,20}$/`) and written back to `users.phone`. `orders.configuration_id` is unique.
- **Stock** is not touched in this phase (booking only); staff handles it in Fase 5.
- **Status machine** (`OrderStatusService::ALLOWED`): `pending_payment → waiting_verification | cancelled`; `waiting_verification → booking_paid | pending_payment | cancelled`; `booking_paid → processing | cancelled`; `processing → ready | cancelled`; `ready → completed | cancelled`; `completed`/`cancelled` terminal. Invalid → `App\Exceptions\InvalidOrderTransition`. Creation writes the first history row (`pending_payment`, note "Pesanan dibuat"). Fase 4 only uses creation and `pending_payment → waiting_verification`; approve/reject/processing UI is Fase 5.
- **Payments.** Customer may upload only while the order is `pending_payment` (first time or after a rejection). `type` = `booking_fee`, `amount` = order `booking_fee` (server-set), `status` = `submitted`. Validation: `bank_destination` ∈ config bank names, `sender_name` 2–100, `sender_bank` 2–50, `transfer_date` date between order `created_at` date and today, `proof` `file|mimes:jpg,jpeg,png,pdf|max:2048`. Stored with `store('payments/'.$order->id, 'local')` (random name). Rate limiter `payment-proofs` 5/minute per user. Rejection note shown = latest `rejected` payment's `rejection_note`.
- **Proof access.** `GET /payments/{payment}/proof` (auth) → `PaymentPolicy::viewProof` (order owner or staff) → `Storage::disk('local')->response(...)` with `Content-Disposition: inline` and `X-Content-Type-Options: nosniff`. Lives outside `/account` so Fase 5 staff reuse it.
- **Order URLs** use `code` as route key (`/account/orders/PM-2611-0001`), not the numeric id.
- **Wishlist.** `POST /wishlist/{car:slug}` toggles (auth + `role:customer`, visible cars only), redirect back with toast "Disimpan ke wishlist." / "Dihapus dari wishlist.". Shared prop `auth.wishlist` = list of car ids for customers, `[]` otherwise. Guests clicking ♡ get an error toast "Masuk untuk menyimpan mobil." with a link to login (no server call); staff never see ♡.
- **/account tabs:** Ringkasan · Pesanan · Wishlist · Pengaturan. Test drive section keeps its Fase 1 placeholder until Fase 5.
- **Notifications/emails** are Fase 5; do not add any here.

## Progress (2026-11-30)

**Status: Tasks 1–7 implemented (inline, no subagents); green list passes (pest 347/347, vp 44/44, types, check, pint, phpstan, build). Browser end-to-end run on MariaDB (guest → register → checkout → order PM-2611-0002 → upload → waiting_verification; sales proof 200; other customer 403; no horizontal overflow at 375). Open: 5 car colors still lack photos (Wuling Binguo EV x3, Mazda CX-5 x2).** `docs/DOKUMENTASI.md` and `docs/FLOWCHART.md` are still Task 7.

| Task | Status | Notes |
|---|---|---|
| 1 Schema, enums, models, factories | Done, review clean | Also `ConfigurationFactory`, `PaymentFactory::rejected()`. MariaDB migration checked with `migrate:status`. |
| 2 Pricing, status service, order code | Done, review clean | `OrderStatusHistory` no longer fills `status`; `record()` truncates notes to 255 chars. |
| 3 Configurator | Done, review clean | Browser-checked at 375/1280. |
| 4 Checkout + order placement | Done, review clean after 1 fix round | Unavailable car: sold_out → `cars.show`, draft/trashed → `cars.index`, same toast (so the toast is visible instead of a 404). |
| 5 Order pages + proof upload | Done | Replaces the Task 4 stub order page (see R2). |
| 6 Wishlist | Done | Detail visibility = published or sold_out. |
| 7 Account overview, access, docs, e2e | Done | Docs updated. Factory `count()` collides on order code; tests loop `create()`. |

**Execution rulings (added during Fase 4):**
- R1: Task 3 created `routes/account.php` with a stub `checkout.show`, so the configurator redirect works before Task 4.
- R2: Task 4 created `account.orders.show` + `OrderPolicy::view` (owner only) with a minimal page; Task 5 completes it.
- R3: `POST /checkout` also posts `configuration_id`. A configuration that already has an order redirects to that order (on GET and POST), so each configuration gets exactly one order while the session key is still cleared.

**Deferred minors for the final review:** an unowned guest configuration can be claimed by any customer who posts its id (require a session match); first order of a month can race on `OrderCode` (unique violation → 500); `OrderStatusService::transition` has no row lock (matters for Fase 5 staff actions); `note`/`rejection_note` are `string(255)`; a few untested FK and redirect paths.

---

## File Structure

| Area | Files |
|---|---|
| Enums | `app/Enums/{OrderStatus,PaymentStatus,PaymentType,PaymentScheme,DeliveryMethod}.php` (all `HasOptions` + `label()`; `OrderStatus` also `tone(): string` for pills) |
| Schema | `database/migrations/2026_11_30_00000{1..6}_create_{configurations,configuration_option,wishlists,orders,order_status_histories,payments}_table.php` |
| Models | `app/Models/{Configuration,Order,OrderStatusHistory,Payment}.php`, modify `app/Models/{User,Car}.php` (relations), factories `database/factories/{Configuration,Order,Payment}Factory.php` |
| Services | `app/Services/{PricingService,OrderStatusService,OrderPlacementService,OrderCode}.php`, `app/Exceptions/{InvalidOrderTransition,CarUnavailable}.php` |
| Policies | `app/Policies/{OrderPolicy,PaymentPolicy,ConfigurationPolicy}.php` |
| Controllers | `app/Http/Controllers/Public/ConfiguratorController.php`, `app/Http/Controllers/Account/{CheckoutController,OrderController,PaymentController,WishlistController,AccountController}.php`, `app/Http/Controllers/PaymentProofController.php` |
| Requests | `app/Http/Requests/Public/ConfigurationRequest.php`, `app/Http/Requests/Account/{CheckoutRequest,PaymentProofRequest}.php` |
| Routes | `routes/web.php`, new `routes/account.php`, `app/Providers/AppServiceProvider.php` (rate limiters), `app/Http/Middleware/HandleInertiaRequests.php` (`auth.wishlist`) |
| JS libs/types | `resources/js/lib/pricing.ts` (+ `.test.ts`), `resources/js/types/order.ts` |
| Components | `resources/js/components/public/{configurator-steps,price-summary,wishlist-button}.tsx`, `resources/js/components/account/{order-timeline,order-status-pill,payment-instructions,payment-proof-form}.tsx` |
| Pages | `resources/js/pages/public/cars/configure.tsx`, `resources/js/pages/account/{index,checkout,wishlist}.tsx`, `resources/js/pages/account/orders/{index,show}.tsx` |
| Modified UI | `resources/js/pages/public/cars/show.tsx` (Konfigurasi CTA, ♡), `resources/js/components/public/car-card.tsx` (♡), `resources/js/layouts/account-layout.tsx` (tabs) |
| Tests | `tests/Feature/Orders/{SchemaTest,PricingServiceTest,OrderStatusServiceTest}.php`, `tests/Feature/Public/ConfiguratorTest.php`, `tests/Feature/Account/{CheckoutTest,OrderPageTest,PaymentProofTest,WishlistTest,AccountAccessTest}.php` |
| Docs | `docs/DOKUMENTASI.md`, `docs/FLOWCHART.md` |

---

### Task 1: Order domain schema, enums, models, factories

**Files:** Create the enums, six migrations, four models, three factories, `app/Policies/` (empty files come in later tasks). Modify `app/Models/User.php` (`orders(): HasMany`, `wishlistCars(): BelongsToMany` via `wishlists` with timestamps), `app/Models/Car.php` (`wishlistedBy(): BelongsToMany`). Test: `tests/Feature/Orders/SchemaTest.php`.

**Interfaces:**
- Produces enums: `OrderStatus` (`PendingPayment='pending_payment'` "Menunggu Pembayaran", `WaitingVerification='waiting_verification'` "Menunggu Verifikasi", `BookingPaid='booking_paid'` "Booking Lunas", `Processing='processing'` "Diproses", `Ready='ready'` "Unit Siap", `Completed='completed'` "Selesai", `Cancelled='cancelled'` "Dibatalkan"; `tone()` ∈ `warning|info|success|neutral|danger`); `PaymentStatus` (`submitted` "Dikirim", `approved` "Disetujui", `rejected` "Ditolak"); `PaymentType` (`booking_fee` "Booking Fee", `remaining` "Pelunasan"); `PaymentScheme` (`cash` "Tunai", `credit` "Kredit"); `DeliveryMethod` (`pickup` "Ambil di Showroom", `delivery` "Diantar").
- Produces models: `Configuration` (`user()`, `car()`, `color(): BelongsTo` via `car_color_id`, `options(): BelongsToMany` withPivot `price`, `order(): HasOne`), `Order` (casts enums + `payment_due_at` datetime; `user()`, `configuration()`, `showroom()`, `sales()`, `histories(): HasMany` ordered by `id`, `payments(): HasMany` latest first, `latestRejectedPayment(): HasOne`; `getRouteKeyName()` = `code`), `OrderStatusHistory` (`changedBy()`), `Payment` (`order()`, `verifiedBy()`).
- Produces factories: `OrderFactory` default `pending_payment` with a configuration for a published car; states `waitingVerification()`, `credit()`. `PaymentFactory` default `submitted`, `proof_path` `payments/test.jpg`.
- FKs: `configurations.user_id` nullOnDelete, `car_id` cascadeOnDelete, `car_color_id` nullOnDelete; `configuration_option` cascade both, unique pair; `wishlists` cascade both, unique pair; `orders.user_id` cascade, `configuration_id` unique restrictOnDelete, `showroom_id` nullOnDelete, `sales_id` nullable nullOnDelete, `code` unique, index `status`; `order_status_histories.changed_by` nullable nullOnDelete; `payments.order_id` cascade, `verified_by` nullOnDelete.

- [x] **Step 1:** `SchemaTest`: `migrate:fresh` tables and columns exist (`Schema::hasColumns` for every spec column); `orders.code` and `orders.configuration_id` unique (second insert throws `UniqueConstraintViolationException`); wishlist pair unique; deleting a user cascades its orders and wishlists; `Order::factory()->create()` resolves route key by code; enum labels exact as above. RED.
- [x] **Step 2:** Implement until GREEN. Run `php artisan migrate:fresh --seed` against MariaDB once and confirm in phpMyAdmin that the six tables exist.
- [x] **Step 3:** Green list.

### Task 2: PricingService, OrderStatusService, order code

**Files:** Create `app/Services/{PricingService,OrderStatusService,OrderCode}.php`, `app/Exceptions/InvalidOrderTransition.php`. Modify `resources/js/lib/pricing.ts` + `pricing.test.ts`. Tests: `tests/Feature/Orders/{PricingServiceTest,OrderStatusServiceTest}.php`.

**Interfaces:**
- Consumes: Task 1 models/enums.
- Produces: `PricingService::quote(Car $car, ?CarColor $color, Collection<int, CarOption> $options): array{base_price: int, color_delta: int, options_total: int, total: int}`.
- Produces: `OrderStatusService::transition(Order $order, OrderStatus $to, ?User $by, ?string $note = null): Order` (throws `InvalidOrderTransition` with message "Status {from} tidak bisa diubah ke {to}." using labels), `OrderStatusService::record(Order $order, ?User $by, string $note): void` (writes the current status as a history row; used at creation), `OrderStatusService::canTransition(OrderStatus $from, OrderStatus $to): bool`.
- Produces: `OrderCode::next(?CarbonInterface $at = null): string` - must be called inside a DB transaction.
- Produces TS: `quoteConfiguration(basePrice, colorDelta, optionPrices): ConfigurationQuote` (`{basePrice, colorDelta, optionsTotal, total}`).

- [x] **Step 1:** `PricingServiceTest`: Rulings fixture (exact four numbers); null color and no options → total = base_price. `OrderStatusServiceTest`: every allowed edge passes and writes one history row with `changed_by` and note; data-provider of invalid edges (`pending_payment→booking_paid`, `completed→cancelled`, `cancelled→pending_payment`, `ready→processing`) throws and writes nothing; `OrderCode::next` → `PM-2611-0001` for Nov 2026 with no orders, `PM-2611-0004` after three, `PM-2612-0001` in December. RED → implement → GREEN.
- [x] **Step 2:** `pricing.test.ts` with the same fixture → RED → implement → GREEN.
- [x] **Step 3:** Green list.

### Task 3: Configurator `/cars/{slug}/configure`

**Files:** Create `app/Http/Controllers/Public/ConfiguratorController.php`, `app/Http/Requests/Public/ConfigurationRequest.php`, `resources/js/pages/public/cars/configure.tsx`, `resources/js/components/public/{configurator-steps,price-summary}.tsx`. Modify `routes/web.php`, `app/Providers/AppServiceProvider.php` (`configurations` limiter), `resources/js/pages/public/cars/show.tsx` (CTA "Konfigurasi" → `cars.configure`, published only, next to Test Drive). Test: `tests/Feature/Public/ConfiguratorTest.php`.

**Interfaces:**
- Consumes: `PricingService::quote`, `quoteConfiguration`, `CarDetailResource`, `CarPhoto`.
- Produces: `GET /cars/{car:slug}/configure` name `cars.configure` → `public/cars/configure` with props `car: CarDetail`, `options: {wheels: Option[], interior: Option[], package: Option[]}` where `Option = {id, name, description, price, image_url}`, `booking_fee: int`. `POST /cars/{car:slug}/configure` name `cars.configure.store` body `{color_id: int|null, option_ids: int[]}` → creates configuration, session `checkout.configuration_id`, redirect `checkout.show`.

- [x] **Step 1:** Tests: guest GET published → 200 with options grouped; draft, sold_out, trashed → 404; POST valid (guest) → one configuration with `user_id` null, pivot prices snapshotted, `total_price` = quote, session key set, redirect to `/checkout`; logged-in customer POST → `user_id` set; Review Focus #1 cases (foreign color, foreign option, two wheels, two interior, unknown id, missing color when car has colors, `total_price: 1` ignored) → 422 / stored total correct; 21st POST in a minute → 429-free redirect back with toast "Terlalu banyak percobaan. Coba lagi nanti.". RED → GREEN.
- [x] **Step 2:** UI (spec "Configurator"): large image left with Motion crossfade between color images (fallback `CarPhoto` placeholder tinted by swatch hex when the color has no image), right panel steps Warna → Velg → Interior → Paket → Ringkasan (each a section with radio cards / checkbox cards showing `+Rp …`), sticky price summary (desktop: panel bottom; mobile: fixed bottom bar with total + "Checkout"), live total from `quoteConfiguration`, booking fee line, "Checkout" submits via Wayfinder form. Steps navigable by keyboard; option groups with no options are skipped.
- [x] **Step 3:** Browser at 375 and 1280: pick color/options, total updates, Checkout as guest lands on login; no horizontal scroll, no console errors.
- [x] **Step 4:** Green list.

### Task 4: Checkout `/checkout` and order placement

**Files:** Create `app/Services/OrderPlacementService.php`, `app/Policies/ConfigurationPolicy.php`, `app/Http/Controllers/Account/CheckoutController.php`, `app/Http/Requests/Account/CheckoutRequest.php`, `resources/js/pages/account/checkout.tsx`, `routes/account.php` (required from `web.php`, group `auth` + `role:customer`). Test: `tests/Feature/Account/CheckoutTest.php`.

**Interfaces:**
- Consumes: Task 3 session key, `CreditSimulator`, `OrderStatusService::record`, `OrderCode::next`.
- Produces: `GET /checkout` name `checkout.show` → `account/checkout` props `configuration: {id, car: CarCard, color: {name, hex} | null, options: {group, name, price}[], total_price}`, `user: {name, email, phone}`, `showrooms: {id, name, city}[]`, `credit: {rate, down_payment_percents, tenor_months}`, `booking_fee`, `default_showroom_id`. `POST /checkout` name `checkout.store` body `{phone, payment_scheme, dp_percent?, tenor_months?, delivery_method, showroom_id?, delivery_address?, notes?}` → redirect `account.orders.show` with toast "Pesanan dibuat. Silakan lakukan pembayaran booking fee.".
- Produces: `OrderPlacementService::place(User $user, Configuration $configuration, array $data): Order` (transaction; throws `App\Exceptions\CarUnavailable` when car not published).
- Produces: `ConfigurationPolicy::checkout(User, Configuration): bool` (owner, or null owner → claim).

- [x] **Step 1:** Tests: guest GET `/checkout` → redirect login, then POST login as customer → redirect `/checkout`; same via register; customer with configuration in session → 200 with matching car/color/options (Review Focus #2); staff login with intended `/checkout` → `/dashboard`, staff GET `/checkout` → 403; no session key → redirect `cars.index` + toast; foreign configuration id in session → 404; POST cash pickup → order with code, `pending_payment`, one history row, subtotal = configuration total, booking fee from config, `payment_due_at` +24h, phone saved, session key cleared; POST credit DP 30 / tenor 36 → dp/monthly equal `CreditSimulator::simulate`; invalid dp 15 / tenor 18 / delivery without address / pickup without showroom → 422; second POST for same configuration (Review Focus #5) → no new order, redirect to existing order; car set to draft before POST → redirect `cars.show` with toast "Mobil ini sudah tidak tersedia." and no order. RED → GREEN.
- [x] **Step 2:** UI multi-step on one page (client state, one final POST): 1 Data Kontak (name/email read-only, phone) → 2 Skema Pembayaran (Cash / Kredit with DP & tenor chips and live `simulateCredit` monthly) → 3 Pengiriman (showroom radio list / address textarea) → 4 Review (car, color, options, subtotal, booking fee, scheme summary, notes) → "Buat Pesanan" (disabled while processing). Step validation errors from the server jump to the owning step. Link "Ubah konfigurasi" back to `cars.configure`.
- [x] **Step 3:** Green list.

### Task 5: Order pages, payment instructions, transfer proof upload

**Files:** Create `app/Policies/{OrderPolicy,PaymentPolicy}.php`, `app/Http/Controllers/Account/{OrderController,PaymentController}.php`, `app/Http/Controllers/PaymentProofController.php`, `app/Http/Requests/Account/PaymentProofRequest.php`, `resources/js/types/order.ts`, `resources/js/pages/account/orders/{index,show}.tsx`, `resources/js/components/account/{order-timeline,order-status-pill,payment-instructions,payment-proof-form}.tsx`. Modify `routes/account.php`, `routes/web.php` (proof route), `app/Providers/AppServiceProvider.php` (`payment-proofs` limiter). Tests: `tests/Feature/Account/{OrderPageTest,PaymentProofTest}.php`.

**Interfaces:**
- Consumes: Task 1 models, `OrderStatusService::transition`.
- Produces: `GET /account/orders` name `account.orders.index` (own orders, latest first, 10/page; props `orders` paginated `OrderSummary = {code, car_name, color_name, status: {value, label, tone}, subtotal, created_at}`); `GET /account/orders/{order:code}` name `account.orders.show` (props `order: OrderDetail` = summary + `{booking_fee, payment_scheme, dp_amount, tenor_months, monthly_installment, delivery_method, showroom, delivery_address, notes, payment_due_at, options, timeline: {status, label, note, at}[], payments: {id, amount, bank_destination, sender_name, sender_bank, transfer_date, status, rejection_note, proof_url, created_at}[], rejection_note: string | null, can_upload: bool}`, `bank_accounts` from config); `POST /account/orders/{order:code}/payments` name `account.orders.payments.store`; `GET /payments/{payment}/proof` name `payments.proof`.
- Produces policies: `OrderPolicy::view` / `uploadPayment` (owner; `uploadPayment` also requires `pending_payment`), `PaymentPolicy::viewProof` (owner or `isStaff()`). Registered via auto-discovery.

- [x] **Step 1:** `OrderPageTest`: owner sees index/show with timeline and bank accounts; other customer → 403 on show; `can_upload` true only in `pending_payment`; rejected payment's note surfaces as `rejection_note`. `PaymentProofTest`: valid jpg and pdf upload → payment `submitted`, amount = booking fee, file on fake `local` disk under `payments/{order_id}/`, order → `waiting_verification` with history row "Bukti transfer dikirim"; every Review Focus #4 case → error, no file, no row, status unchanged; upload on another customer's order → 403; proof route: owner 200 with inline disposition, sales and admin 200, other customer 403, guest → login; after a seeded rejected payment the order (back in `pending_payment`) accepts a new upload; 6th upload in a minute → toast error. RED → GREEN.
- [x] **Step 2:** UI: orders list (status pill, code, car, date, subtotal; empty state → "Jelajahi mobil"); order detail: header with code + pill, `PaymentInstructions` (booking fee big, bank cards with copy-to-clipboard button + toast "Nomor rekening disalin.", due time "Bayar sebelum {tanggal jam}"), rejection alert when present, `PaymentProofForm` (destination bank select, sender name, sender bank, date, file input with accepted types/size hint, client-side size check 2 MB), `OrderTimeline` (vertical, all seven statuses greyed beyond current; cancelled shows as terminal), payment history with proof link, order summary (car, color, options, scheme, delivery).
- [x] **Step 3:** Green list.

### Task 6: Wishlist

**Files:** Create `app/Http/Controllers/Account/WishlistController.php`, `resources/js/pages/account/wishlist.tsx`, `resources/js/components/public/wishlist-button.tsx`, `tests/Feature/Account/WishlistTest.php`. Modify `routes/account.php`, `app/Http/Middleware/HandleInertiaRequests.php` (`auth.wishlist`), `resources/js/types/auth.ts`, `resources/js/components/public/car-card.tsx`, `resources/js/pages/public/cars/show.tsx`.

**Interfaces:**
- Consumes: `User::wishlistCars`, `CarCardResource`, `CarCard`.
- Produces: `POST /wishlist/{car:slug}` name `wishlist.toggle`; `GET /account/wishlist` name `account.wishlist` (props `cars: CarCard[]`, visible cars only, latest saved first). Shared `auth.wishlist: number[]`.
- Produces: `<WishlistButton carId slug className? />` (reads `auth`; guest → toast with login link; staff → renders nothing; customer → `router.post(toggle, {}, {preserveScroll: true, only: ['auth', 'cars']})`, optimistic fill).

- [x] **Step 1:** Tests: customer toggle adds then removes (one row max); draft/trashed car → 404; guest POST → redirect login; sales/admin POST → 403; shared prop lists ids for customer and `[]` for guest/staff; wishlist page lists only visible cars (a saved car later set to draft disappears). RED → GREEN.
- [x] **Step 2:** UI: ♡ on card (top-right, `aria-pressed`, label "Simpan ke wishlist"/"Hapus dari wishlist") and Detail hero; wishlist page uses the catalog grid with empty state.
- [x] **Step 3:** Green list.

### Task 7: Account overview, tabs, access matrix, docs, end-to-end

**Files:** Create `app/Http/Controllers/Account/AccountController.php`, `tests/Feature/Account/AccountAccessTest.php`. Modify `routes/web.php` (replace `Route::inertia('/account', …)` with the controller, name `account` unchanged), `resources/js/pages/account/index.tsx`, `resources/js/layouts/account-layout.tsx`, `docs/DOKUMENTASI.md`, `docs/FLOWCHART.md`.

**Interfaces:**
- Consumes: everything above.
- Produces: `GET /account` props `active_orders: OrderSummary[]` (not completed/cancelled, max 3, latest first, each with `timeline` of its last 3 entries), `wishlist_count: int`.

- [x] **Step 1:** `AccountAccessTest` (spec role table, Fase 4 rows): data-provider over every new route × guest/customer/sales/admin - guest → login redirect for account/checkout/wishlist/proof, customer 200/302 where owner, sales/admin 403 on `/account*`, `/checkout`, `/wishlist/*`; configurator GET open to all four. Overview shows only the user's active orders. RED → GREEN.
- [x] **Step 2:** UI: overview card "Pesanan aktif" lists active orders (pill + mini timeline + link) or the existing empty state; wishlist count card; test drive card unchanged. Tabs Ringkasan · Pesanan · Wishlist · Pengaturan with active state for nested order pages.
- [x] **Step 3:** Docs: DOKUMENTASI (tables, status machine, pricing formula, routes, policies, private proof storage, rate limiters, how to test the flow) and FLOWCHART (Mermaid: checkout flow with login round-trip, order status state diagram, upload sequence).
- [x] **Step 4:** Browser end-to-end on MariaDB: guest configures seeded car → Checkout → register → back on checkout with same config → credit + pickup → order page → copy rekening → upload a jpg → status "Menunggu Verifikasi" and timeline updated; log in as sales and open the proof URL (200); log in as a second customer and open the first order URL (403). Check phpMyAdmin: `configurations`, `orders`, `order_status_histories`, `payments` rows, proof file under `storage/app/private/payments/`. 375 and 1280 px, no console errors.
- [x] **Step 5:** Green list, then print `git status --short` and the commit block:
  ```powershell
  git add -A
  git commit -m "feat: fase 4 configurator, checkout, orders, payment proof, wishlist"
  git push -u origin main
  ```
