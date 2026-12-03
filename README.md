# Called to Content

A premium, multi-page membership site for freelancers and creators. Static HTML,
CSS and a little vanilla JavaScript, with **Kajabi** as the membership, checkout
and course backend.

---

## Run it

```bash
npm install
copy .env.example .env    # Windows (or: cp .env.example .env)
npm run dev
```

Open <http://localhost:3000>.

`npm run dev` runs `build.js` (which composes the pages from `src/`) and then
starts the Express server in watch mode.

### Pages

| URL | Page |
| --- | --- |
| `/` | Home |
| `/membership` | Tiers, comparison and FAQ |
| `/events` | Calendar, what a morning looks like, pricing |
| `/templates` | Template bundle gallery and what's included |
| `/community` | Members' space preview (dashboard, feed, events, recaps) |
| `/about` | Story, mission, values, contact |
| `/course` | The course — premium "coming 2026" page |
| `/404` | Branded not-found page |

---

## Editing the site

Pages live in `src/pages/` and share `src/partials/head.html` and
`src/partials/foot.html`. `build.js` writes the finished files into `public/`.

```bash
npm run build
```

Do not edit the generated `public/*.html` files directly — edit the source in
`src/` and rebuild. Styles and scripts (`public/styles.css`, `public/app.js`)
are edited directly.

Media lives in `public/media/`:

- `ctc-logo.png`, `ctc-logo-ink.png`, `ctc-logo-cream.png` — real CTC logos
- `grain-fire-water.jpg` — brand texture / hero poster
- `templates/` — template preview images
- `ctc-intro.mp4` — drop the intro film here; the hero and film modal pick it up

---

## Connecting Kajabi

All checkout and login URLs are read from `.env` at runtime, so you can connect
Kajabi without touching the code or rebuilding:

```env
KAJABI_CHECKOUT_TIER1=https://your-site.mykajabi.com/offers/.../checkout
KAJABI_CHECKOUT_TIER2=https://your-site.mykajabi.com/offers/.../checkout
KAJABI_CHECKOUT_COFFEE=https://your-site.mykajabi.com/offers/.../checkout
KAJABI_CHECKOUT_WORKSHOP=https://your-site.mykajabi.com/offers/.../checkout
KAJABI_CHECKOUT_BUNDLE=https://your-site.mykajabi.com/offers/.../checkout
KAJABI_LOGIN_URL=https://your-site.mykajabi.com/login
```

The front end fetches `/api/config` and wires every `data-checkout` and
`data-login` control automatically. Until a URL is set, the buttons show an
honest notice rather than a dead link.

`KAJABI_CLIENT_ID` / `KAJABI_CLIENT_SECRET` enable the server-side Public API
proxy at `/api/courses`. Secrets never reach the browser.

### API

```bash
curl http://localhost:3000/api/health
curl http://localhost:3000/api/config
curl http://localhost:3000/api/courses
```

### Launch list

The footer newsletter and the course "Tell me first" form POST to `/api/notify`.
Entries are stored in `data/notifications.json` (git-ignored) until an email
provider is connected. Replace `app.post("/api/notify", ...)` in `server.js` with
your provider (Kajabi form, Mailchimp, ConvertKit, etc.) when ready.

---

## Kajabi reality check

Kajabi is **not** a general-purpose headless backend. Current facts (2026 docs):

| Capability | Available? | Notes |
| --- | --- | --- |
| Contacts (create/update/search, tags, notes) | Yes | Write access |
| Offers / grants (enroll a member) | Yes | Write access |
| Courses, products | **Read only** | Cannot create/edit via API |
| Orders, purchases, transactions | Yes | Read + some subscription actions |
| Webhooks (purchase, form, tag) | Yes | Needs a public endpoint |
| Community feed / posts / channels / DMs | **No** | Not exposed by the API |
| Custom CSS / layout in Kajabi Community | **No** | Cover image, brand colour, light/dark only |

The Public API requires the **current Pro plan** or the add-on.

So "custom marketing site + Kajabi backend" means:

```
Browser (HTML/CSS/JS)
        │
        ├── Express proxy  ──► Kajabi Public API
        │   (this server)      members · offers · courses · orders · webhooks
        │
        └── Community DB (e.g. Supabase)
                               posts · comments · profiles · channels
```

Kajabi owns **membership, courses, payments**. Your database owns **community**.
The hard part is auth: Kajabi has no public SSO for custom apps, so you run your
own login (Supabase / Clerk / Auth.js) and sync members with Kajabi via API +
webhooks.

The `/community` page is deliberately an honest preview: no invented members,
posts or activity. Posting, comments and replies switch on when real auth and
persistence are connected.

---

## Still needed

1. Kajabi offer checkout URLs and the members' login URL.
2. Confirmation of final pricing: £49.99 vs £49/£50; £39.99 vs $39.99.
3. Template count confirmation: 90 vs 60.
4. Course launch timing, curriculum and standalone price (if any).
5. Real intro film and real event photography.
6. Hosting / domain and a production email provider.
