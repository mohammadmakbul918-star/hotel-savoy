# Hotel Savoy Website

Multi-page, mobile-first hospitality website for **Hotel Savoy** (Nashik Highway, Kasara Ghat, near Orange City, Maharashtra).

## Pages Included
- `index.html` — Home (Hero, At a Glance, 8 Services Preview, 9-Photo Lightbox Gallery, Google Reviews placeholders, Latest Posts, Final CTA)
- `services.html` — Detailed Products & Services with category filters & WhatsApp Enquire buttons
- `about.html` — Story, Why Choose Us pillars, Vision & Core Values
- `contact.html` — Address, Business Hours table, Google Map embed box, Get Directions, WhatsApp Enquiry Form
- `posts.html` — Blog listing + 3 SEO articles:
  - `post-best-highway-restaurant-kasara-ghat.html`
  - `post-why-stay-hotel-savoy-nashik-highway.html`
  - `post-family-friendly-dining-orange-city.html`
- `privacy-policy.html` — Standard privacy policy
- `sitemap.xml` & `robots.txt`

## Placeholders to Replace Before Launch
Search across the project files and replace these clearly marked placeholders:
1. `[PHONE NUMBER]` — Replace with your clickable phone number (e.g., `+91 98XXXXXXXX`) in `tel:` links and displayed text.
2. `[WHATSAPP NUMBER]` and `91XXXXXXXXXX` — Replace `91XXXXXXXXXX` in `https://wa.me/91XXXXXXXXXX?text=...` (including inside `js/main.js`) and `[WHATSAPP NUMBER]` in visible text.
3. `[BUSINESS HOURS]` — Replace with actual dining and lodge check-in timings.
4. `[ROOM PRICES]` — Replace with starting room tariffs.
5. `[GOOGLE MAPS LINK]` — Replace with your Google Maps share link (and replace the `.map-embed-box` in `contact.html` with your Google Maps embed `<iframe>`).
6. `[IMAGES]` — Sample AI-generated hospitality images are placed in `assets/images/` so the layout previews cleanly. Replace them with real photos of Hotel Savoy (and remove the `[IMAGES]` badges if desired).
7. `[GOOGLE RATING / 5.0]`, `[NUMBER]`, and the 5 review cards in `index.html` — Replace with real Google Business Profile ratings and reviews.
8. `https://www.hotelsavoykasara.example/` in `sitemap.xml` and `robots.txt` — Replace with your live domain.

## Admin Panel (`/admin`)
Hotel Savoy includes a password-protected Admin Panel powered by **Vercel Serverless Functions** and **Upstash Redis / Vercel Blob** (zero external npm dependencies).

### What you can manage in `/admin`
- **Menu Dishes**: Add, edit, delete, search/filter, set single or dual prices (`H/F`, `P/B`, `B`, custom text), toggle **Chef's Special** and **In Stock / Out of Stock**, and attach or upload dish photos.
- **Categories**: Add, edit, delete, and reorder menu tabs.
- **Customer Enquiries**: Contact page submissions appear privately inside Admin with one-click Call, WhatsApp Reply, and status tracking (`New`, `Contacted`, `Completed`).
- **Settings & Banner**: Update phone number, WhatsApp number, Google Maps link, address, business hours, and show/hide a top announcement banner across the website.
- **Backup & Export**: Export/import JSON backups or download an updated static `menu-data.js`.

### Vercel Environment Variables & Storage Setup
1. **Admin Login**: Add `ADMIN_PASSWORD` in **Vercel Project Settings → Environment Variables** (and optionally `ADMIN_SESSION_SECRET` with a random 32+ char string).
2. **Upstash Redis (Recommended)**: Connect **Upstash Redis** via **Vercel Marketplace / Storage** (auto-sets `UPSTASH_REDIS_REST_URL` & `UPSTASH_REDIS_REST_TOKEN`) for live menu, settings, and private enquiries.
3. **Vercel Blob (Optional / Photo Uploads)**: Create a **Vercel Blob** store (auto-sets `BLOB_READ_WRITE_TOKEN`) to enable direct dish photo uploads from `/admin` (also serves as fallback storage for menu & settings if Redis isn't connected).
4. **Redeploy** once on Vercel after adding env vars or storage, then open `https://<your-domain>/admin`.
