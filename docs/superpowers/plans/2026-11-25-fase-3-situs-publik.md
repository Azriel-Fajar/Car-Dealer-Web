# Fase 3 — Situs Publik Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let a guest explore the whole dealer from the dark public site — animated Home fed by real catalog data, Katalog with filters/sort/compare tray, Detail with gallery/hotspots/credit simulator, Compare, and Kontak with showroom map and an inquiry form.

**Architecture:** Read-only public controllers under `App\Http\Controllers\Public\` render Inertia pages under `resources/js/pages/public/`. Catalog data leaves the server only through two API resources (`CarCardResource`, `CarDetailResource`) so every page shows the same card shape. Credit math lives in `App\Services\CreditSimulator` with an identical TS mirror in `resources/js/lib/pricing.ts` (server is the source of truth; the mirror powers the live slider). All motion goes through the existing `resources/js/lib/motion/` hooks. The only write path is `POST /contact` (inquiries), guarded by a honeypot and a rate limiter.

**Tech Stack:** Laravel 13 / PHP 8.5 (no intl), Inertia 3, React 19, TypeScript, Tailwind 4, shadcn/ui, Wayfinder (`--with-form`), Lenis + GSAP (ScrollTrigger, SplitText) + Motion, Leaflet (new), Pest (class-style tests), Vite+ (`vp`).

**Spec:** `docs/superpowers/specs/2026-11-20-car-dealer-design.md` — sections "Halaman & desain → Bahasa desain, Publik, Sistem animasi, Aset gambar", "Fitur tambahan", "Keamanan aplikasi", "Database → inquiries", Fase 3 row of "Fase implementasi". Previous plans (style, existing pieces): `docs/superpowers/plans/2026-11-21-fase-1-foundation.md`, `docs/superpowers/plans/2026-11-23-fase-2-katalog.md`.

## Global Constraints

- NEVER run `git commit` or `git push`, and never modify `.git`. The user commits manually. No commit steps in this plan.
- Prefix every bash command that runs php, composer, artisan, `npm run build` or `npm run dev` with `export PATH="$HOME/.config/herd-lite/bin:$PATH"` (PowerShell: `$env:Path = "$env:USERPROFILE\.config\herd-lite\bin;$env:Path"`).
- PHP 8.5.13 has no `intl`: never use `NumberFormatter`, `Number::format()`, `Number::currency()`. Money display uses `App\Support\Rupiah` / `resources/js/lib/format.ts` (`formatRupiah` → `Rp 485.000.000`, `formatRupiahShort` → `Rp 9,8 jt`). Installments are shown as `Rp 9,8 jt / bln`.
- Every migration must run on SQLite (tests) and MariaDB 10.4 (dev).
- PHP tests follow the existing class style (`namespace Tests\Feature\Public`, `extends Tests\TestCase`, `use RefreshDatabase`, `public function test_*(): void`). Inertia assertions use `assertInertia(fn (Assert $page) => ...)`.
- JS unit tests are `*.test.ts` next to their module, import from `vite-plus/test`, run with `npx vp test run <file>`, and must not import from `@/routes`.
- Green at the end of every task: `php artisan test`, `npx vp test run`, `npm run build`, `npm run types:check`, `npm run check`, `vendor/bin/pint --test`, `vendor/bin/phpstan analyse --memory-limit=1G`.
- After any route change run `php artisan wayfinder:generate --with-form`. Generated `resources/js/{routes,actions,wayfinder}` are gitignored.
- UI copy Indonesian, identifiers English.
- Public surface = dark cinematic (`PublicLayout`, `.surface-public dark`), ember accent for CTAs/indicators, `font-display` condensed headlines, `label-spec` mono labels. Reuse the Fase 1 home building blocks (`SectionLabel`, display sizes) rather than inventing new tokens.
- Every GSAP effect is created inside `useGsapContext` (auto-revert on unmount) and inside `mm.add(DESKTOP_QUERY, …)` when it pins or scrolls horizontally. With `prefers-reduced-motion: reduce` Lenis is off and effects collapse to plain fades (or nothing). Custom cursor only on `(hover: hover) and (pointer: fine)`.
- Responsive at 375 / 768 / 1280 / 1920 px with no horizontal page scroll. Images: `loading="lazy"` (except the first above-the-fold image), explicit `width`/`height` or an aspect-ratio box.
- Only new packages allowed: npm `leaflet` and `@types/leaflet` (Task 6). No Composer packages. No `react-leaflet`.
- Flash feedback uses `Inertia::flash('toast', ['type' => 'success'|'error', 'message' => '...'])`.
- Browser checks use the Claude Browser pane (or Playwright via npx) at `http://localhost:8000` (`composer run dev`, XAMPP MySQL running, DB seeded). If MySQL is down, start XAMPP `mysqld`; never point `.env` at SQLite. Stop any server you start.

## Review Focus

1. **A draft, soft-deleted or unknown car slug opened at `/cars/{slug}` (or put in `/compare?cars=`).** Expect 404 on detail and silent omission on compare/catalog/home; drafts never leak through any public prop. Test owner: Tasks 2, 3, 4, 5.
2. **Garbage catalog query strings** (`price_min=abc`, `price_max=-5`, `sort=drop`, `brand=nope`, `page=999`, `view=x`). Expect no 500: invalid values are ignored and fall back to defaults; an over-range page shows the empty state. Test owner: Task 3.
3. **Inquiry spam and abuse:** a bot fills the honeypot, a person submits 4 times in a minute, or a message of 5000 chars or containing `<script>`. Expect no row for the honeypot (but the same success toast), an Indonesian error toast with no row on the 4th submit, a validation error over 2000 chars, and script text stored and rendered as plain text. Test owner: Task 6.
4. **Cars with no photos, no colors, no hotspots** (every seeded car today). Expect a styled placeholder, never a broken `<img>`, and no crash or empty gap on Home, Katalog, Detail and Compare. Test owner: Tasks 3, 4, 5, 7 (each renders a car without media in its feature test).
5. **Compare tray abuse:** adding a 4th car, the same car twice, or stale localStorage holding a car that was later unpublished. Expect a max of 3 unique cars, a toast on the 4th, and the compare page dropping the unpublished one. Test owner: Tasks 3 (tray util) and 5.

## Rulings (spec silent or in tension)

- **Public visibility.** Catalog, Home and Similar lists show `status = published` only. Detail and Compare also accept `sold_out` (shown with a "Terjual" label and no Test Drive CTA). Draft and soft-deleted cars → 404 / omitted. Implemented once as `Car::scopeVisible(Builder $q)` (published + sold_out) and `Car::scopePublished(Builder $q)`.
- **Seed photos.** No downloads (spec allows, but downloading needs the user's go-ahead). Every image slot falls back to `<CarPhoto>`'s placeholder (brand wordmark, index number, ember glow — same language as the Fase 1 highlight card). Real photos come from the dashboard. The Home hero keeps the Fase 1 gradient composition (no hero video in this phase).
- **Credit formula (flat).** `dp = round(price × dp% / 100)`, `principal = price − dp`, `interest = round(principal × rate × tenor / 12)`, `monthly = ceil((principal + interest) / tenor)`, `total = dp + principal + interest`. Rate/DP/tenor from `config('dealer.credit')`. Card "mulai" installment uses the first DP option (20 %) and the last tenor (60). Fixture both sides must reproduce: price 485 000 000, DP 30 %, tenor 36, rate 0.05 → dp 145 500 000, principal 339 500 000, interest 50 925 000, monthly 10 845 139, total 535 925 000.
- **Price meter.** Per category, median `base_price` of published cars. `price ≤ 0.9 × median` → `great` ("Great deal"), `≤ 1.1 × median` → `fair` ("Fair price"), else `null` (no meter). Categories with fewer than 3 published cars → `null`. Labels stay English as in the spec.
- **Catalog query params:** `q` (name or brand name, `like`), `brand` and `category` (comma-separated slugs), `fuel`, `transmission` (single enum value), `price_min`, `price_max` (non-negative integers, rupiah), `sort` ∈ `latest` (default, newest `created_at`) | `price_asc` | `price_desc` | `year_desc`, `view` ∈ `grid` (default) | `list`, `page`. 12 per page, `->withQueryString()`. Invalid values are dropped (normalised in `CatalogFilters`), never a validation redirect.
- **Compare** lives in the URL (`/compare?cars=slug-a,slug-b,slug-c`) so it is shareable; the tray is client-side (`localStorage` key `pm-compare`, list of `{slug, name}`), max 3.
- **CTAs not yet backed by routes.** Configure (Fase 4) and Wishlist ♡ (Fase 4) are not rendered in this phase. "Jadwalkan Test Drive" links to `/contact?car={slug}&service=test_drive` until Fase 5 adds booking.
- **Inquiries.** New table per spec (`name`, `email`, `phone` nullable, `service`, `message`, `status` default `new`, `handled_by` nullable FK users `nullOnDelete`, timestamps). New enums `InquiryService` (`buy` Pembelian, `credit` Kredit, `trade_in` Servis & Trade-in, `test_drive` Test Drive, `other` Lainnya) and `InquiryStatus` (`new` Baru, `replied` Dibalas), both with `HasOptions`. `status`/`handled_by` are non-fillable. Staff management is Fase 5.
- **Inquiry protection.** Honeypot input `website` (visually hidden, `tabindex=-1`, `autocomplete=off`): when filled, respond exactly like success and store nothing. Rate limiter `inquiries`: 3/minute and 20/day per IP; when exceeded, redirect back with error toast "Terlalu banyak pesan terkirim. Coba lagi nanti." (no 429 page). Turnstile is Fase 6.
- **Map.** Vanilla Leaflet + OpenStreetMap tiles (`https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png`, attribution required), markers via `L.divIcon` (ember dot — avoids Vite's broken default icon paths), `scrollWheelZoom: false`. No CSP exists, so no header change is needed.
- **Fase 1/2 carry-overs** fold into Task 1: nullable `auth.user` + `useAuthUser()`, guarded scroll reset, and clearing hotspots when the cover changes (they are relative to the cover; markers on a different photo would mislead the public detail page).
- **Car slugs stay stable** when a brand is renamed (public URLs must not break); document this in Task 9.

---

## File Structure

| Area | Files |
|---|---|
| Carry-overs | `resources/js/types/auth.ts`, `resources/js/hooks/use-auth-user.ts`, `resources/js/lib/motion/scroll-reset.ts` (+ `.test.ts`), `resources/js/lib/motion/hooks.ts`, `app/Http/Controllers/Dashboard/CarImageController.php` |
| Domain | `app/Services/CreditSimulator.php`, `app/Support/PriceMeter.php`, `app/Support/CatalogFilters.php`, `app/Models/Car.php` (scopes), `app/Http/Resources/{CarCardResource,CarDetailResource}.php`, `app/Enums/{InquiryService,InquiryStatus}.php`, `app/Models/Inquiry.php`, `database/migrations/2026_11_25_000001_create_inquiries_table.php`, `database/factories/InquiryFactory.php` |
| Controllers & routes | `app/Http/Controllers/Public/{HomeController,CarCatalogController,CarDetailController,CompareController,ContactController}.php`, `app/Http/Requests/Public/InquiryRequest.php`, `routes/web.php`, `app/Providers/AppServiceProvider.php` (rate limiter) |
| JS libs | `resources/js/lib/pricing.ts` (+ `.test.ts`), `resources/js/lib/compare-tray.ts` (+ `.test.ts`), `resources/js/types/catalog.ts` |
| Components | `resources/js/components/public/{car-photo,car-card,price-meter,compare-tray,catalog-filters,credit-simulator,hotspot-viewer,showroom-map,inquiry-form,page-transition,cursor-follower}.tsx`, `resources/js/components/public/nav-items.ts` |
| Pages | `resources/js/pages/public/{home,compare,contact}.tsx`, `resources/js/pages/public/cars/{index,show}.tsx` |
| Tests | `tests/Feature/Public/{CarryOverTest,CreditSimulatorTest,CatalogTest,CarDetailTest,CompareTest,InquiryTest,HomeTest,PublicAccessTest}.php` |
| Docs | `docs/DOKUMENTASI.md`, `docs/FLOWCHART.md` |

---

### Task 1: Carry-overs from Fase 1 & 2

**Files:** Modify `resources/js/types/auth.ts`, `resources/js/lib/motion/hooks.ts`, `app/Http/Controllers/Dashboard/CarImageController.php`, every TS call site `tsc` flags. Create `resources/js/hooks/use-auth-user.ts`, `resources/js/lib/motion/scroll-reset.ts` + `.test.ts`. Test: `tests/Feature/Dashboard/CarMediaTest.php` (extend).

**Interfaces:**
- Produces: `useAuthUser(): User | null` (reads `usePage().props.auth.user`); `Auth.user: User | null`.
- Produces: `shouldResetScroll(prev: URL, next: URL, visit: { preserveScroll: boolean; isHistory: boolean; isPartial: boolean }): boolean`.

- [ ] **Step 1:** Change `Auth.user` to `User | null`, add `useAuthUser()`, fix every call site `npm run types:check` reports (guest-aware branches, not non-null assertions).
- [ ] **Step 2:** Write `scroll-reset.test.ts`: returns `true` for a new pathname via normal visit; `false` when only the query string changes (catalog filters/pagination keep position — `preserveScroll` covers explicit cases); `false` for `isHistory`, `isPartial`, or `preserveScroll`. Run → FAIL. Implement → PASS.
- [ ] **Step 3:** Use `shouldResetScroll` in `useLenis`'s navigate listener (track the previous URL; detect history visits via a `popstate` flag and partial reloads via the visit's `only`/`except`).
- [ ] **Step 4:** Tests in `CarMediaTest`: `test_setting_a_new_cover_clears_hotspots` (car with 2 images + 2 hotspots → `cover` on the other image → `hotspots` null, toast contains "Hotspot dihapus"), `test_deleting_the_cover_clears_hotspots`, `test_deleting_a_non_cover_image_keeps_hotspots`. RED → implement in `CarImageController::cover` / `destroy` (only when the cover actually changes) → GREEN.
- [ ] **Step 5:** Green list.

### Task 2: Credit simulator, price meter, card/detail resources, public scopes

**Files:** Create `app/Services/CreditSimulator.php`, `app/Support/PriceMeter.php`, `app/Http/Resources/CarCardResource.php`, `app/Http/Resources/CarDetailResource.php`, `resources/js/lib/pricing.ts` + `.test.ts`, `resources/js/types/catalog.ts`. Modify `app/Models/Car.php`. Test: `tests/Feature/Public/CreditSimulatorTest.php`.

**Interfaces:**
- Produces: `CreditSimulator::simulate(int $price, int $dpPercent, int $tenorMonths): array{down_payment: int, principal: int, interest: int, monthly_installment: int, total_payment: int}` (rate from config) and `CreditSimulator::startingMonthly(int $price): int` (first DP, last tenor).
- Produces: `PriceMeter::medians(): array<int, int>` (category_id ⇒ median of published prices, only categories with ≥ 3) and `PriceMeter::rate(int $price, ?int $median): ?string` (`'great'|'fair'|null`).
- Produces: `Car::scopePublished`, `Car::scopeVisible`.
- Produces: `CarCardResource` (pass medians via `CarCardResource::collection($cars)->additional(...)` or a static setter — implementer's choice, documented in the class) emitting TS type `CarCard` in `types/catalog.ts`:
  `{ id; slug; name; year; brand: {name, slug}; category: {name, slug}; badge: {value, label} | null; status: 'published' | 'sold_out'; cover_url: string | null; mileage_km; transmission: {value, label}; fuel_type: {value, label}; accel_0_100: string | null; power_hp; engine: string; range_km: number | null; base_price; monthly_installment; price_meter: 'great' | 'fair' | null; showroom_city: string | null }`.
- Produces: `CarDetailResource` = `CarCard` + `{ description; torque_nm; top_speed; seats; condition: {value, label}; stock; images: {id, url}[]; colors: {id, name, hex, image_url, price_delta}[]; hotspots: {x, y, title, description}[]; showroom: {name, city, address, phone} | null }` as TS `CarDetail`.
- Produces: `simulateCredit(price: number, dpPercent: number, tenorMonths: number, rate: number): CreditResult` (same keys camelCased: `downPayment, principal, interest, monthlyInstallment, totalPayment`).

- [ ] **Step 1:** PHP tests: the Rulings fixture (exact five numbers); DP 50 / tenor 12 on 100 000 000 (dp 50 000 000, interest 2 500 000, monthly 4 375 000); `startingMonthly(485_000_000)` equals `simulate(…, 20, 60)['monthly_installment']`; `PriceMeter::rate` boundaries (0.9×, 1.1×, null median); `medians()` ignores drafts and categories with < 3 cars; `Car::visible()` excludes draft and trashed, includes sold_out. RED.
- [ ] **Step 2:** Implement until GREEN.
- [ ] **Step 3:** `pricing.test.ts` with the same fixture and the DP 50 case → RED → implement → GREEN.
- [ ] **Step 4:** Resources + TS types. `engine` column is `''` when empty — emit it unchanged; the UI chooses Range for electric cars. Eager-load `brand`, `category`, `showroom`, `cover` wherever cards are built (no N+1).
- [ ] **Step 5:** Green list.

### Task 3: Katalog `/cars` (filters, sort, grid/list, card, compare tray)

**Files:** Create `app/Support/CatalogFilters.php`, `app/Http/Controllers/Public/CarCatalogController.php`, `resources/js/pages/public/cars/index.tsx`, `resources/js/components/public/{car-photo,car-card,price-meter,catalog-filters,compare-tray}.tsx`, `resources/js/lib/compare-tray.ts` + `.test.ts`. Modify `routes/web.php`, `resources/js/components/public/nav-items.ts`. Test: `tests/Feature/Public/CatalogTest.php`.

**Interfaces:**
- Consumes: Task 2 resources/scopes/`PriceMeter`.
- Produces: route `GET /cars` name `cars.index`. Props: `cars` (paginated `CarCard`), `filters` (normalised `{q, brand: string[], category: string[], fuel, transmission, price_min, price_max, sort, view}`), `facets` (`brands: {name, slug, count}[]`, `categories: {name, slug, count}[]`, `fuel_types`, `transmissions` (enum options), `price_bounds: {min, max}`).
- Produces: `CatalogFilters::fromRequest(Request): self`, `->apply(Builder): Builder`, `->toArray(): array`.
- Produces components: `<CarPhoto src alt index? brand? className? priority? />` (placeholder when `src` null), `<CarCard car index layout: 'grid' | 'list' />`, `<CompareTray />`, and `compare-tray.ts`: `readTray(): TrayItem[]`, `addToTray(item): {ok: boolean; reason?: 'full' | 'duplicate'}`, `removeFromTray(slug)`, `clearTray()`, `trayHref(items): string`, `MAX_COMPARE = 3`, change event `pm-compare-change`.
- Nav: Beranda, Mobil (`/cars`), Bandingkan (`/compare`), Kontak (`/contact`).

- [ ] **Step 1:** Feature tests: guest 200 with component `public/cars/index`; only published cars listed; each filter narrows correctly (brand multi-slug, category, fuel, transmission, price range, `q` on brand name); each sort orders correctly; 13 cars → 12 + page 2; every Review Focus #2 garbage value → 200 with defaults; a car without images/colors appears with `cover_url` null; `price_meter`/`monthly_installment` present. RED → implement → GREEN.
- [ ] **Step 2:** `compare-tray.test.ts` (with a fake `localStorage`): max 3 → `full`, duplicate → `duplicate`, remove, malformed JSON in storage → empty list. RED → GREEN.
- [ ] **Step 3:** UI. Card (spec ref 2): index number, badge, `CarPhoto`, meta `2024 · 0 km · AT`, name, 3-col spec grid (0–100 / Power / Engine or Range for electric), price meter, `Rp X jt / bln` + OTR price, showroom city, arrow link, "Bandingkan" toggle. Filters: sidebar ≥ 1024 px, sheet/drawer below. Filter/sort/page changes use `router.get(…, {preserveState: true, preserveScroll: true, only: ['cars', 'filters']})`. Empty state with reset link. Tray fixed at the bottom when non-empty, toast on `full`.
- [ ] **Step 4:** Browser at 375 and 1280: filter, sort, paginate, toggle view, add 3 to compare; no horizontal scroll, no console errors.
- [ ] **Step 5:** Green list.

### Task 4: Detail `/cars/{slug}`

**Files:** Create `app/Http/Controllers/Public/CarDetailController.php`, `resources/js/pages/public/cars/show.tsx`, `resources/js/components/public/{credit-simulator,hotspot-viewer}.tsx`. Modify `routes/web.php`. Test: `tests/Feature/Public/CarDetailTest.php`.

**Interfaces:**
- Consumes: `CarDetailResource`, `CarCardResource`, `simulateCredit`, `CarPhoto`, `CarCard`, compare tray.
- Produces: route `GET /cars/{car:slug}` name `cars.show`. Props: `car: CarDetail`, `similar: CarCard[]` (same category, published, not self, up to 4, ordered by `abs(base_price - car.base_price)`), `credit: {rate, down_payment_percents, tenor_months}`.

- [ ] **Step 1:** Tests: published → 200 with all `CarDetail` keys; sold_out → 200 with `status` sold_out; draft → 404; soft-deleted → 404; unknown slug → 404; similar excludes self, drafts and other categories, max 4; car with no images/colors/hotspots → 200 with empty arrays. RED → GREEN.
- [ ] **Step 2:** UI (spec ref 6): hero (name, brand, price, monthly), sticky sub-nav (Ringkasan · Galeri · Fitur · Spesifikasi · Kredit, scrolls via Lenis), swipe gallery (scroll-snap, keyboard arrows), big stats band (0–100, hp, top speed or range), `HotspotViewer` (numbered markers on the cover like the dashboard editor; each opens a popover with title/description; hidden when no cover or no hotspots), color strip (swatch + name, switching shows that color's image when present), spec table, `CreditSimulator` (DP chips, tenor chips, live result from `simulateCredit`, note "Simulasi, bukan penawaran final"), CTA "Jadwalkan Test Drive" → `/contact?car={slug}&service=test_drive` (hidden when sold_out), similar cars grid.
- [ ] **Step 3:** Browser at 375 and 1280 on a seeded car (no media) and on a car you give 2 photos + 2 colors + 2 hotspots via the dashboard; popovers usable by keyboard (Enter/Escape).
- [ ] **Step 4:** Green list.

### Task 5: Compare `/compare`

**Files:** Create `app/Http/Controllers/Public/CompareController.php`, `resources/js/pages/public/compare.tsx`. Modify `routes/web.php`. Test: `tests/Feature/Public/CompareTest.php`.

**Interfaces:**
- Consumes: `CarDetailResource`, compare tray.
- Produces: route `GET /compare` name `compare`. Props: `cars: CarDetail[]` (0–3, in the order given).

- [ ] **Step 1:** Tests: `?cars=a,b` → 2 in order; 4 slugs → first 3 valid; duplicate slug once; draft/trashed/unknown dropped; no param → empty list 200. RED → GREEN.
- [ ] **Step 2:** UI: side-by-side columns (horizontal scroll inside its own wrapper on mobile), photo, price, monthly, spec rows with the best value per row highlighted (lowest price/0–100, highest hp/torque/top speed/range), remove button (updates tray + URL), empty state linking to `/cars`. When opened from a shared link, sync the tray to the URL.
- [ ] **Step 3:** Browser 375 / 1280; Green list.

### Task 6: Inquiries + Kontak `/contact` with showroom map

**Files:** Create migration `2026_11_25_000001_create_inquiries_table.php`, `app/Enums/{InquiryService,InquiryStatus}.php`, `app/Models/Inquiry.php`, `database/factories/InquiryFactory.php`, `app/Http/Requests/Public/InquiryRequest.php`, `app/Http/Controllers/Public/ContactController.php`, `resources/js/pages/public/contact.tsx`, `resources/js/components/public/{showroom-map,inquiry-form}.tsx`. Modify `routes/web.php`, `app/Providers/AppServiceProvider.php`, `package.json` (`leaflet`, `@types/leaflet`). Test: `tests/Feature/Public/InquiryTest.php`.

**Interfaces:**
- Produces: `GET /contact` name `contact` (props `showrooms: {id, name, city, address, phone, lat, lng}[]`, `services` (enum options), `prefill: {service: string | null, car: {slug, name} | null}` from `?service=&car=`, invalid values → null); `POST /contact` name `contact.store`, middleware `throttle:inquiries`.
- Produces: `Inquiry` model, `#[Fillable(['name','email','phone','service','message'])]`, casts `service`/`status` to the enums.

- [ ] **Step 1:** Tests: valid submit → 1 row with `status` new, success toast "Pesan terkirim. Tim kami akan segera menghubungi Anda."; honeypot `website` filled → 0 rows, same toast; 4th submit within a minute → 3 rows, error toast from Rulings, redirect (not 429); validation: `name` required max 100, `email` required email max 150, `phone` nullable same regex as `ShowroomRequest`, `service` required enum, `message` required min 10 max 2000 (Indonesian messages); `<script>alert(1)</script>` message is stored verbatim; `status`/`handled_by` in the payload are ignored; prefill with `?service=test_drive&car=<published slug>` and with a draft slug (→ car null). RED → GREEN.
- [ ] **Step 2:** `npm install leaflet @types/leaflet`; `ShowroomMap` creates the map in an effect, `fitBounds` over all showrooms, popup with name/address/phone, removes the map on unmount; import `leaflet/dist/leaflet.css` in that component only.
- [ ] **Step 3:** Page: showroom list (city, address, `tel:` link) beside the map (stacked on mobile, map height 320 px mobile / 480 px desktop), inquiry form (useForm + Wayfinder `contact.store.form`), message prefilled "Saya tertarik dengan {car name}." when `prefill.car` exists, service select defaulted from `prefill.service`.
- [ ] **Step 4:** Browser 375 / 1280: map tiles load, markers open popups, submit shows toast, honeypot not reachable by Tab. Green list.

### Task 7: Home with real data (all sections)

**Files:** Create `app/Http/Controllers/Public/HomeController.php`. Modify `resources/js/pages/public/home.tsx` (split sections into `resources/js/components/public/home/*.tsx` if the file passes ~350 lines), `routes/web.php` (`/` → controller, keep name `home`). Test: `tests/Feature/Public/HomeTest.php`.

**Interfaces:**
- Consumes: `CarCardResource`, `CarPhoto`, `CarCard`, motion hooks.
- Produces: props `featured: CarCard[]` (published, `is_featured`, max 6, newest first; fallback newest published when none are featured), `deals: CarCard[]` (published, not in `featured`, max 4; order: badge `hot` first, then `price_meter` `great`, then lowest `base_price`), `brands: {name, slug, logo_url}[]` (brands with ≥ 1 published car), `stats: {cars: int, brands: int, showrooms: int}`.

- [ ] **Step 1:** Tests: props shapes; drafts never in `featured`/`deals`/`stats.cars`; fallback when no featured; brands without published cars omitted; cars without media render (props only). RED → GREEN.
- [ ] **Step 2:** Sections in spec order: preloader (logo, once per browser session via `sessionStorage` key `pm-preloaded`, skipped under reduced motion, ≤ 1.6 s) → hero (existing, CTA "Cari Mobil Impianmu ↗" → `/cars`) → brand marquee (CSS loop, pauses on hover/reduced motion; brand links → `/cars?brand=slug`) → scrub-words statement (existing) → featured pinned horizontal scroll ≥ 1024 px / swipe carousel below, using real `CarCard`s → services 01/02/03 (existing) → stats count-up (ScrollTrigger once) → popular deals grid → testimonials (3 static quotes, Indonesian, fictional first names only) → split CTA (Test drive → `/contact?service=test_drive`, Kontak → `/contact`).
- [ ] **Step 3:** Browser 375 / 1280 / 1920 with reduced motion on and off: pin releases cleanly, no horizontal page scroll, no layout jump after the preloader. Green list.

### Task 8: Site-wide motion polish (page transition, cursor, magnetic)

**Files:** Create `resources/js/components/public/{page-transition,cursor-follower}.tsx`, `resources/js/lib/motion/magnetic.ts`. Modify `resources/js/layouts/public-layout.tsx`.

**Interfaces:**
- Produces: `<PageTransition />` (curtain wipe with Motion on Inertia `start`/`finish` between public pages only; skipped for partial reloads, preserveState visits and reduced motion); `<CursorFollower />` (shows "Lihat" over elements with `data-cursor="view"` — car cards; desktop fine-pointer only); `magnetic(el: HTMLElement, strength?: number): () => void` applied to primary CTAs via `data-magnetic`.

- [ ] **Step 1:** Implement; mark car cards `data-cursor="view"` and the hero/CTA buttons `data-magnetic`.
- [ ] **Step 2:** Browser: navigate Home → Katalog → Detail → back; filter on Katalog shows no curtain; touch emulation (375 preset) shows no cursor; reduced motion shows no curtain. No console errors. Green list.

### Task 9: Documentation update & end-to-end check

**Files:** Modify `docs/DOKUMENTASI.md`, `docs/FLOWCHART.md`.

- [ ] **Step 1:** DOKUMENTASI: routes (regenerate `php artisan route:list --except-vendor`), fitur per halaman for every public page, `inquiries` table + enums, credit formula with the fixture, price meter rule, compare/tray behavior, inquiry protection (honeypot + limiter), Leaflet/OSM, car slug stability on brand rename, remove `_(Fase 3)_` markers now done. Run prettier on both docs.
- [ ] **Step 2:** FLOWCHART: guest browsing flow (Home → Katalog → Detail → Compare / Kontak), inquiry sequence, ERD gains `inquiries`. Validate with `npx -y @mermaid-js/mermaid-cli@11 -i docs/FLOWCHART.md -o <scratchpad>/flowchart-check/out.md`.
- [ ] **Step 3:** `tests/Feature/Public/PublicAccessTest.php`: guest, customer, sales and admin each get 200 on `/`, `/cars`, `/cars/{published}`, `/compare`, `/contact`. Full green list; `php artisan migrate:fresh --seed` on MariaDB; browser pass of every public page at 375 / 768 / 1280 / 1920 as guest.
