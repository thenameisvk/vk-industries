# PayBack V2 — Merge & Change Log

## Source projects
- Base: `vk-industries-main` (VK Industries V1)
- Overlay: `PayBack.zip` (PayBack update package)
- Merge strategy: PayBack files are overlaid on the VK Industries V1 project using the same relative paths. VK-only files are retained.

## V1 functionality retained
- Existing customer and admin authentication flow and role-based routing.
- Existing MongoDB models and records for users, cash/loan accounts, payments, messages, settings, and events.
- Loan schedule and calculation engine in `server/loanMath.js`.
- Rebate eligibility, late-interest calculation, arrears, overpayment prevention, manual closure, and payment history logic.
- Admin dashboard, analytics, customer management, customer profile, calendar/events, and draggable calculator.
- Existing API configuration and deployment structure for Render/Vercel.

## PayBack V2 overlay added
- PayBack name, logo, page title, footer and application icon assets.
- Customer key generation for new PB keys while retaining existing VK key login compatibility in the update code.
- Light, Dark and System appearance preferences, font/text-size preferences, translation and browser speech controls.
- Customer/admin notification centre, payment/completion notices, warnings and alerts.
- Admin notification and offer management page.
- Customer offers banner.
- WhatsApp message preparation for payment/completion (requires a human to press Send; no automatic WhatsApp sending).
- Completed-account PDF bill download/share actions.
- Community, Privacy, Terms and payment guidance information pages.
- Reduced-motion preference and responsive PayBack styling.
- Optional notification and preference fields are added to existing documents when used; no migration script is included.

## Files overlaid from PayBack.zip
The following paths from the PayBack update package replaced or were added at their matching project paths:

### Server
- `server/middleware/auth.js`
- `server/models/User.js`
- `server/models/Message.js`
- `server/models/Settings.js`
- `server/api.test.js`
- `server/notify.test.js`
- `server/.env.example`
- `server/server.js`
- `server/utils/notices.js`
- `server/utils/secretkey.js`
- `server/utils/validators.js`
- `server/routes/user.js`
- `server/routes/settings.js`
- `server/routes/notify.js`

### Client
- `client/index.html`
- `client/src/App.jsx`
- `client/src/main.jsx`
- `client/src/Pages/Info.jsx`
- `client/src/Pages/admin/Notify.jsx`
- `client/src/Pages/admin/Settings.jsx`
- `client/src/Pages/user/Auth.jsx`
- `client/src/Pages/user/Home.jsx`
- `client/src/Layouts/UserLayout.jsx`
- `client/src/components/About.jsx`
- `client/src/components/AdminHeader.jsx`
- `client/src/components/UserHeader.jsx`
- `client/src/components/ViewCustomer.jsx`
- `client/src/components/Footer.jsx`
- `client/src/components/PrefsDock.jsx`
- `client/src/components/BillActions.jsx`
- `client/src/components/OfferBanner.jsx`
- `client/src/context/Notify.jsx`
- `client/src/context/Prefs.jsx`
- `client/src/utils/offerText.js`
- `client/src/utils/translate.js`
- `client/src/utils/whatsapp.js`
- `client/src/utils/bill.js`
- `client/src/styles/payback.css`
- `client/src/assets/payback.png`
- `client/public/site.webmanifest`
- `client/public/favicon.ico`
- `client/public/favicon-16x16.png`
- `client/public/favicon-32x32.png`
- `client/public/apple-touch-icon.png`
- `client/public/android-chrome-192x192.png`
- `client/public/android-chrome-512x512.png`
- `client/.env.example`

## VK V1 files retained (not overwritten by PayBack package)
- `server/loanMath.js`, `server/models/Cash.js`, `server/models/Event.js`
- `server/routes/dashboard.js`, `server/config/*`, `server/utils/cache.js`, `server/utils/http.js`, `server/utils/serialize.js`, `server/utils/seed.js`
- `client/src/Pages/admin/Dashboard.jsx`
- `client/src/Layouts/AdminLayout.jsx`
- `client/src/UI/AdminUI.jsx`, `client/src/UI/UserUI.jsx`
- `client/src/components/DraggableCalculator.jsx`, `client/src/components/Protectedroute.jsx`, `client/src/components/ErrorBoundary.jsx`, `client/src/components/Contact.jsx`
- `client/src/context/Authcontext.jsx`, `client/src/api.js`
- Existing admin/user styles and remaining V1 assets/configuration.

## Existing-user / data safety
- The merge does not include a database reset, collection drop, data rename, or migration command.
- Keep the existing production MongoDB URI and secrets in the hosting environment. Do not replace them with example values.
- Back up the database and deploy to a staging environment before production.
- Compatibility is not certified against the live hosted database; test old VK keys, old customer accounts, existing payments, chats, and all account calculations before release.

## Validation performed in this build environment
- Backend JavaScript syntax: passed for all server `.js` files using `node --check`.
- Frontend relative import scan: no missing local relative imports detected.
- Loan calculation unit tests: 16 passed.
- Full backend test suite: incomplete because `supertest` is not installed in this build environment (3 API test files could not start). Install dependencies with `npm ci` in `server` and rerun `npm test`.
- Frontend production build: not run; client dependencies are not installed in this build environment. Run `npm ci` and `npm run build` in `client`.
- Live MongoDB, browser interaction, WhatsApp, PDF share-sheet, and production-host tests: not run.

## Skyee / Sky CSS V2 status
The supplied project ZIPs do not contain the Skyee CSS framework package, icon package, CSS files, npm package name, CDN URL, or a local API reference. The public `https://getskyee.com` site could not be retrieved from this execution environment. Therefore this archive does **not** claim an official Skyee/Sky CSS V2 integration, and existing Bootstrap / Bootstrap Icons / React Icons imports have not been falsely replaced with guessed APIs. Provide the actual Skyee CSS/icon distribution or its installation/API documentation to complete that specific migration safely.
