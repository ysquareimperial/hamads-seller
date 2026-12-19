# Hamads Seller

Seller app for the Hamads marketplace. Expo SDK 58 · Expo Router · JavaScript · Axios · Zustand · SecureStore.
Same theme, API client and UI kit as the customer app (`hamads`), so both stay visually identical.

## Run

```bash
npm install
npx expo start
```

`.env` already points at `https://hamads.onrender.com` (`EXPO_PUBLIC_API_URL`). Pushes and the keyboard handling need a development build (`eas build --profile development`), not Expo Go.
Lint: `npm run lint`.

## Two businesses, one login

A seller signs in once and runs up to two businesses:

- **Online Store**: products that ship (catalog + fulfilment APIs).
- **Food Shop**: meals, drinks and perishables for delivery or pickup (`/food/vendor/*` APIs).

After login the **hub** (`/`) shows both as cards. A business that isn't set up shows faded and opens setup when tapped. Sign-up collects the seller's own details first and asks Online Store or Food Shop last.

Rename either business in `src/features/business/businessConfig.js`.

## Screens

| Route | Screen | API |
|---|---|---|
| `/login` | Login (both businesses) | `POST /auth/seller/login` |
| `/register/phone`, `/register/email` | Steps 1–2: phone + email OTP | `/auth/seller/phone/*`, `/auth/seller/email/*` |
| `/register/details` | Step 3: name, date of birth, password (kept on the device) | — |
| `/register/business` | Step 4: choose Online Store or Food Shop, its details, username → creates the account | `POST /auth/seller/complete-registration` (+ `PUT /food/vendor/profile` for food) |
| `/` | Hub: two business cards | `GET /food/vendor/profile`, `/catalog/seller/products`, `/seller/orders` |
| `/profile` | Edit name, brand, address, avatar; log out | `PATCH /auth/seller/me`, `POST /auth/seller/me/avatar-upload-url` |
| `/setup/store` | Open the Online Store | `PATCH /auth/seller/me` |
| `/setup/food`, `/food/settings` | Create / edit Food Shop (pin location) | `PUT /food/vendor/profile` |
| `/store` | Store dashboard | `/seller/orders`, `/catalog/seller/products` |
| `/store/products`, `/store/products/new`, `/store/products/[id]` | Products CRUD + photos | catalog APIs |
| `/store/orders`, `/store/orders/[id]` | Process / ship / cancel | `/seller/orders/*` |
| `/food` | Food dashboard + Open/Closed switch | `PUT /food/vendor/status`, `GET /food/vendor/orders`, `/items` |
| `/food/menu`, `/food/menu/new`, `/food/menu/[id]` | Menu CRUD, availability switch, photo | `/food/vendor/items*`, `/food/categories` |
| `/food/orders`, `/food/orders/[id]` | Accept (prep time) / reject / ready / pickup code | `/food/vendor/orders/*` |
| `/profile/username` | Change public username (limited changes) | `PUT /auth/seller/me/username`, `GET /auth/seller/username-available` |
| `/store-preview` | What customers see at the seller's link | `GET /stores/{username}` |
| `/payments` | Wallet balances, transactions, withdraw | `/seller/payments/wallet`, `/transactions`, `POST /payouts` |
| `/payments/bank` | Bank accounts: add, re-check | `/seller/payments/banks`, `/bank-accounts*` |
| `/payments/payouts` | Payout history | `GET /seller/payments/payouts` |
| `/store/pickups` | Handover: each paid order's way to the warehouse; switch per order | `GET /seller/market/pickups`, `POST .../{job_id}/handover` |
| `/store/handover` | Default handover: rider pickup or seller drop-off | `GET/PUT /seller/market/settings` |
| `/notifications` | Bell list, mark read / read all (badge on hub) | `GET /notifications`, `/unread-count`, `/read-all`, `/{id}/read` |

**Hamads delivery** (warehouse method 3): sellers never deliver to buyers. Products send `delivery_fee` (default ₦1,000); `delivery_method` is left to its default `hamads_pickup`. Orders with `fulfilled_by: "hamads"` hide Process/Ship and show the handover card instead; Cancel works until a rider is assigned. Seller warehouse stock/shipments (method 2) are not built, as it's off.

**Food: planned orders & several shops** (from `FRONTEND_FOOD.md`, Part 2):
- `/food/menu/[id]/schedule`: dish schedule (every day / some weekdays / set dates), planned and same-day limits, upcoming days with sold counts, per-day limits (`/food/vendor/items/{id}/schedule`, `/days/{date}`).
- Shop settings: planned-order hours (`PUT /food/vendor/schedule-settings`).
- Plan tab (`/food/plan`): `GET /food/vendor/plan?days=`.
- Orders: `scheduled` (Planned) filter and badge, "Planned for Fri 14 Nov, 12:00–13:00"; planned orders have Reject only (the system starts them). Multi-shop orders (`group_id`) are tagged; the shop accepts/rejects only its part.
- These endpoints weren't in `openapi.json` yet, so responses are read defensively (see `src/features/food/utils/schedule.js`).

**Notifications**: in-app bell (hub, store and food dashboards) + push. On login the app registers its Expo push token (`POST /notifications/devices`), removes it on logout, shows pushes as banners while open, refreshes the related lists, and opens the right screen when one is tapped (`notificationRoute.js`).
Push setup (one time):
1. `npm install` (adds `expo-notifications`, `expo-device`).
2. Firebase console → add an Android app with package `com.ysquareimperial.hamadsseller` → download `google-services.json` to the project root → add `"googleServicesFile": "./google-services.json"` under `expo.android` in `app.json`.
3. Upload the Firebase **service-account key** to EAS (never into the app/repo): `eas credentials` → Android → production → Google Service Account → FCM V1.
4. Build with EAS (`eas build --profile development`). Expo Go on Android can't receive pushes.

Rejections: `rejection_reason` on the seller, food shop and products shows as "Not approved"/"Rejected" with the reason.

The hub also shows the store link, the setup checklist (`GET /seller/onboarding`) and the wallet balance.

**Product variants**: a product can have up to 3 options (e.g. Size, Colour). The form builds every combination; each has its own price (falls back to the base price), stock, SKU and on/off switch. Edit loads `GET /catalog/seller/products/{id}`, then syncs with `PUT .../options`, `POST/PATCH/DELETE .../variants`.

Food order lists refresh every 20 s while open (`FOOD_ORDERS_POLL_MS`).

## Structure

```
src/
  app/            routes only (thin re-exports)
  api/            axios client, endpoints, dev logger
  components/ui/  shared UI kit (Button, TextField, SelectField, BottomSheet, …)
  features/       auth, dashboard, products, orders, account (screens, hooks, services)
  hooks/          useAsyncData, usePagedList
  store/          authStore, refreshStore (bump to refetch lists after writes)
  theme/          colors (light/dark), spacing, radius, typography, themed StyleSheet
  config.js       flags: OTP_FROM_RESPONSE, page size, limits
```

## Assumptions to confirm with backend

**Food / two-business**

A. **Which businesses**: `SellerMe.sells` (`products` / `food` / `both`). Opening the other business PATCHes it to `both`.
B. **No food shop** = `GET /food/vendor/profile` returns **404**.
C. **Sign-up order**: `complete-registration` needs personal and business fields in one call, so the account is only created on step 4. A seller who quits after step 3 starts again. For a food sign-up, `brand_name` and `location` are filled from the shop name and pickup address.
D. **No GET-one endpoints** for vendor orders or menu items, so detail screens read from the list (last 100 orders).
E. **Removing an item photo** sends `image_key: null`.

**Online Store**


1. **Dev OTP** – if `request-otp` returns the code (`code`/`otp` key or any 6-digit run), it's auto-filled. Toggle `OTP_FROM_RESPONSE` in `src/config.js`.
2. **Phone format** – sent as `+2348012345678`, same as the customer app.
3. **Editing photos** – the API returns `image_urls` but `PATCH` takes `image_keys`. When photos change on edit, existing ones are re-sent as the URL path (`https://bucket/…/abc.jpg` → `…/abc.jpg`). Untouched photos are never sent. Best fix: return `image_keys` alongside `image_urls` on seller product responses.
4. **Edit form** – loads `GET /catalog/seller/products/{id}` (works for unapproved products).
5. **Cancel** – offered for *To fulfil* and *Processing*.
6. **Counts** – product list has no `total`, so dashboard product counts cap at "100+".

**New (payments, links)**

7. **Store link domain** – set `EXPO_PUBLIC_STORE_URL` in `.env` (e.g. `https://hamads.ng`). Until then the app shows and shares `@username`.
8. **Username rules** – the app lowercases and allows `a-z 0-9 . _ -`, min 3; the server's `reason` is shown when it rejects one.
9. **Money** – payments amounts are minor units (kobo) and shown in Naira. Wallet entries with `direction` containing "credit"/"in" show as money in.
10. **Withdraw** – only works when the backend runs payouts in manual mode; otherwise the server's message is shown.
11. **Onboarding steps** – step keys are matched loosely to screens (bank, username, food shop, menu, product, profile). Unknown steps show but aren't tappable.

## Push notifications

- `src/features/notifications/push.js` asks permission, gets the Expo push token and saves it with `POST /notifications/devices` after every login; logout removes it.
- **Account → Push notifications** shows whether it worked and, if not, the exact error (permission, token, or server). *Share token* lets you test at expo.dev/notifications.
- Android needs `google-services.json` (Firebase app `shop.hamads.seller`, project `hamads-52619`) in `app.json` → `android.googleServicesFile`, **and** an FCM V1 service-account key **from the same Firebase project** uploaded with `eas credentials` → Android → `shop.hamads.seller` → Google Service Account Key for Push Notifications (FCM V1). Rebuild after changing either.

## Keyboard

`react-native-keyboard-controller` (`KeyboardProvider` in `src/app/_layout.js`). Screens with inputs use `FormScroll` (scrolls the focused field above the keyboard); bottom Save bars use `FormFooter` (rides on the keyboard); `BottomSheet` rises above the keyboard and scrolls when tall.

## Shop location map

Food shop sign-up and Shop settings pin the pickup point on a map (`src/features/location`), limited to Kano State (camera bounds + the address lookup must say Kano). Fills `latitude`/`longitude`, and the address/LGA when empty.
- iOS uses Apple Maps (no key). Android uses Google Maps: works in Expo Go; for builds put a Maps SDK for Android key in `GOOGLE_MAPS_ANDROID_API_KEY` (`.env` locally, EAS environment variable for `eas build`). `app.config.js` passes it to the `react-native-maps` plugin.
