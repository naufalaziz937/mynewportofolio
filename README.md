# NZWN — The Creative Playground

Next.js App Router, TypeScript, MongoDB, Auth.js, Tailwind CSS and Framer Motion. The development branch is dev-sticker in the existing mynewportofolio repository. No production deployment is part of this change.

## Local use

Use Node 24 and npm ci. Copy .env.example to .env.local and run npm run dev. Open http://localhost:3000. The three project references, original Figma sticker assets and study topics are available without external services. Contact, moderation, persistence and the CMS require MongoDB. Writes never pretend to succeed when storage is missing.

## Configure the editor

1. Use a separate Atlas database and a database-scoped read/write account with network access restricted to your development or hosting environment. Set MONGODB_URI and MONGODB_DB_NAME. Use a distinct database per environment.
2. Set NEXTAUTH_URL and NEXT_PUBLIC_SITE_URL to the same exact origin. Register /api/auth/callback/google on that origin in your Google OAuth client. Set AUTH_GOOGLE_ID, AUTH_GOOGLE_SECRET, a random AUTH_SECRET of at least 32 bytes and ADMIN_EMAIL for the one verified Google account allowed into Studio. Rotate the secret to invalidate existing sessions. No local passwords or public admin registration.
3. Open /admin, sign in and select Add missing starter content once before editing. This inserts each missing default slug only. Repeating it can restore deliberately deleted defaults. Keep at least one homepage section visible. Section keys are fixed. Enter lower display order numbers first. A saved draft preserves the last live revision. Publish to replace it, hide to exclude it and withdraw to remove the live copy.
4. For a real profile, add an image, a confirmed email and availability, CV, social links, organizations and education. The default journey is a labeled build log. Replace the concept covers and study examples with verified media, links and details. Use Related projects for comma-separated project slugs.
5. Use Media library with CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET. Choose a folder slug and provide alt text. Copy the resulting HTTPS URL into an image, CV, rich text or gallery field. Uploads accept JPEG, PNG, WebP, MP4 and PDF up to 4.2 MB. SVG uploads are disabled. Check PDF delivery permissions on the Cloudinary account. The CV counter measures redirect requests, not completed downloads.
6. Approve public notes in Guestbook. Contact messages are private. Moderation and edits appear in Activity log. Public messages share a five-per-ten-minute limit locally. Hosted rate limiting uses a hashed Vercel client address. For another host configure a trusted proxy before exposing public writes.

## Integrations

- GitHub uses public repository and event endpoints with a one-hour cache. Set GITHUB_USERNAME or edit the integration record. A server-only GITHUB_TOKEN enables the GraphQL contribution calendar. Use a token limited to public data.
- Spotify uses SPOTIFY_CLIENT_ID, SPOTIFY_CLIENT_SECRET and SPOTIFY_REFRESH_TOKEN authorized for user-read-currently-playing and user-read-recently-played. The server returns track metadata only. Configure the offline fallback in Studio. The music widget never plays audio.
- Sticker IDs persist in local storage by slug. Discovery can use a section appearing or an illustration being clicked. Use arrow keys on the selected sticker, Delete or Peel, and Place for keyboard play. Reset on the board leaves the album intact.

## Checks and release preparation

Run npm run check, npm run build, then npm run e2e. Avoid rebuilding while type checking because Next regenerates its types. Tests use disposable MongoDB instances. The first test downloads the MongoDB binary. Playwright uses installed Chrome or set PW_CHANNEL=chromium with the matching Playwright browser installed. The test server binds to 127.0.0.1:3219. Do not use production credentials in tests. Test screenshots go to ignored test-results.

Before any release, configure isolated preview secrets, verify Google callback and logout, upload and replace actual files, verify guest moderation and delivery, test integration scopes, and collect real-user performance measurements. Use the Next.js preset in Vercel. Git deployment is disabled for dev-sticker in vercel.json. Keep production on main. Avoid linking a production database or deploying without approval.

## Verification scope

The production build passed locally. Vitest covers schema validation, sanitization, draft separation, form retries, MongoDB persistence, moderation, private message handling, rate limits, public GitHub fields and media reference checks. Playwright checks anonymous denial, a short-lived Auth.js session for an isolated test editor, public navigation, six homepage widths, detail views at 320 px, message submission, album persistence, pointer dragging and keyboard deletion. The session fixture uses a random per-run key and does not add a sign-in bypass to the application.

The latest local Chrome run at 1440 px recorded a 2256 ms largest contentful paint and 0.0022 cumulative layout shift. Later sizes in the same browser context used warm caches. These are diagnostic samples with reduced motion enabled. They do not establish production Web Vitals, INP or a sustained frame rate.

Google OAuth, production Atlas connectivity, Cloudinary upload and deletion, Spotify scopes, and token-authorized GitHub contributions require an independently configured environment. No live service credentials are included. Original art was exported from the NZWN Figma sticker library. Project previews are editable concept illustrations, not claims about released functionality.
