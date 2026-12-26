# StayPlex migration status

## Preserved from the uploaded source
- Original homepage layouts and copy, logo, navigation, styling/color tokens, responsive cards, search panel, footer, original UI component library, CSS animations.
- All original public routes, property details, search filters, grid/list/map, comparison (up to four), wishlist interface, offers, help/FAQ, draft policies, owner application and customer dashboard.
- Original English/Hindi translation catalog (coverage is partial; text added in this conversion is English), dark mode, theme preference.
- 24 demonstration property records and 2 coupons from SQL, converted to JSON with stable UUID IDs and seeds. Removed seed verified flags so demo listings are not represented as genuinely verified.
- Booking/rental request, cancellation/withdrawal, support tickets and owner onboarding have new Express endpoints and MongoDB schemas.
- Actual original JPEG bytes were not in the archive. Replacement illustrative Unsplash URLs are used, not actual listings. Network delivery was not verified; a gradient and hidden broken images provide fallback. Replace with owned/local property photos before deployment. Font styles retained, fallback fonts may differ. Maps use external tiles and geolocation browser permission.
- TanStack route metadata/SSR changed to SPA routing and basic index.html metadata. Dynamic SEO/SSR is not carried over. No actual user database or uploaded images migrated.

## Implemented, but external integration untested
- MongoDB-backed registration, email+SMS OTP, password login, email password reset, JWT HTTP-only cookie, account view.
- Real SMTP and Twilio Verify provider adapters; requires keys and sender/provider setup.
- Server-side owner/admin roles, basic listing moderation, owner property submission, rental approval, support ticket response.
- Database-backed customer dashboard, wishlist, rental and booking requests. Protected actions return a configuration error in browse-only mode.
- Quote calculated by backend based on stored prices, dates, occupancy, coupon and overlapping requests. Availability is only advisory for requests: no atomic per-day inventory reservation; concurrent requests can exceed available stock. Never treat a request as a confirmed reservation. First-booking eligibility verified when submitting; anonymous quote can differ. No automatic customer email/SMS confirmations outside verification/reset.

## Missing or intentionally not represented as complete
- Google OAuth (original used hosted Lovable Auth; replaced by custom authentication, no Google OAuth yet), OTP login, full session rotation, complete account management.
- Property image upload/storage, editing and deletion, full owner and admin operations, audit logging.
- Guaranteed inventory/reservation and confirmations, availability-aware search dates, full booking cancellation policy enforcement/refunds.
- Razorpay, UPI QR, online payments and refunds, payment webhooks, PDF invoices/receipts.
- Tenant management, agreement generation, monthly rent and maintenance workflows.
- AI assistant, Socket.IO chat, booking/payment/rent email/SMS notifications.
- Confirmed real geographic property data, reviews, fully translated new UI, production anti-abuse and security audit, scalable indexed search (currently uses in-memory filtering of approved database records), deployment.
- Original Lovable image upload helper and hosted account settings were not portable; replaced by basic account page and future upload note.

## Verified here
- npm install succeeded for frontend and backend.
- Vite production build passed (large JS chunk warning, no errors).
- Six Node unit tests passed: 24 labeled demo records, city/type/budget filters, pagination and price sorting, quote computation, dates/unavailable inventory, coupon restriction.
- HTTP smoke: GET /api/health and GET /api/properties?city=Lucknow returned 200; protected GET /api/me/bookings returned 503 in no-DB mode; Vite index returned 200.
- Headless Chromium smoke: homepage, search, offers, about, help, list-your-property, sign-in, dashboard, wishlist, compare, privacy policy, admin and owner guards, and property details rendered without reported JS page errors. External stock image requests were deliberately blocked to exercise fallbacks. No visual comparison against the original running Lovable site was possible. No full mobile, map tile or authenticated end-to-end tests executed.
- No live MongoDB credentials, SMTP, SMS verification, actual paid transactions or deployment used. Protected database workflows are source implementations, not verified in an authenticated live environment.

## Learning next steps
1. Run browse-only website locally. Learn App routes, props, hooks and API calls.
2. Connect Atlas, seed and inspect property documents.
3. Configure SMTP and Twilio; test dual OTP, session and protected routes with your own accounts.
4. Test owner and admin roles; build media upload, listing edit, role tests.
5. Implement transaction-safe room inventory and confirmed bookings, then test-mode payments/webhooks, PDF invoices and notifications.
6. Implement full tenancy, chat and AI modules; improve validation, tests, performance and deployment.
