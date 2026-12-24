// Set per build in eas.json (development/preview -> dev API, production -> live API) and in .env for local runs.
// Fallback if unset: dev API while developing, live API in release builds.
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || (__DEV__ ? 'https://dev-api.hamads.shop' : 'https://api.hamads.shop')).replace(/\/$/, '');
// Dev stand-in: the request-otp endpoints may return the code in their response.
// When a code is found it is filled in for you. Set to false once real SMS/email delivery is live.
export const OTP_FROM_RESPONSE = true;
export const OTP_LENGTH = 6;
export const OTP_RESEND_SECONDS = 30;
export const PASSWORD_MIN_LENGTH = 8;
export const PAGE_SIZE = 20;
export const MAX_PRODUCT_IMAGES = 10;
export const MAX_PRODUCT_TAGS = 20;
// Food orders are time-sensitive: lists refresh in the background this often while open.
export const FOOD_ORDERS_POLL_MS = 20_000;
export const FOOD_PREP_MIN = 5;
export const FOOD_PREP_MAX = 180;
export const FOOD_PICKUP_CODE_LENGTH = 4;
// Share links (hamads.shop/p/..., /d/..., /v/..., /s/<username>): the same links the buyer app shares.
// They open in the buyer app when it's installed, otherwise on the website.
export const WEB_URL = (process.env.EXPO_PUBLIC_WEB_URL || 'https://hamads.shop').replace(/\/$/, '');
/** A seller's public page is <STORE_URL>/<username>. */
export const STORE_URL = `${WEB_URL}/s`;

// Tawk.to live chat (public widget IDs, same widget as the rider app; sellers carry a 'seller' tag).
// Signed-in sellers are identified with GET /chat/tawk-hash.
export const TAWK_PROPERTY_ID = '6b2a8bb93f282d87275d8f8d';
export const TAWK_WIDGET_ID = '1kaf33k10';

// Help & support contacts shown on the Support page.
export const SUPPORT_EMAIL = 'support@hamads.shop';
export const SUPPORT_PHONE = '+2347073265833';
export const SUPPORT_PHONE_DISPLAY = '+234 707 326 5833';
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 30;
// Product delivery fee default (naira). One fee per order: the highest among its items.
export const DEFAULT_DELIVERY_FEE = 1000;
// Prints every API request/response to the Metro terminal. Dev builds only.
export const LOG_API = __DEV__;
