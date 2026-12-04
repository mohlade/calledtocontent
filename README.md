# Called to Content

A premium, multi-page membership site for freelancers, creators and founders.
Static HTML, CSS and a little vanilla JavaScript, with **Kajabi** as the
membership, checkout and course backend.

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
| `/community` | The Collective — £49.99 membership, four benefits, FAQ, photos and community preview |
| `/events` | Coffee & Create, workshops and how booking works |
| `/templates` | ACE Carousel System gallery and £39.99 bundle |
| `/newsletter` | Newsletter sign-up page (Kajabi form) |
| `/about` | Story, mission, values, contact |
| `/course` | The course — "Coming soon 2027" |
| `/privacy` | Privacy policy (wording pending) |
| `/terms` | Terms and conditions (wording pending) |
| `/refund` | Cancellation and refund policy |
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

### Editing on GitHub

A GitHub Action in `.github/workflows/build-site.yml` rebuilds the site when
source files change on `main`. That means a collaborator can edit text in
`src/pages/`, `src/partials/` or `build.js` directly on GitHub, commit the
change, and the action will run `npm run build` and commit the regenerated
`public/*.html` files. Vercel then deploys the updated site.

Media lives in `public/media/`:

- `ctc-logo.png`, `ctc-logo-ink.png`, `ctc-logo-cream.png` — real CTC logos
- `ctc-poster.jpg` — hero / film poster frame (from the intro film)
- `ctc-hero.mp4` — short silent hero loop (1280×720, ~1.5 MB)
- `ctc-intro.mp4` — full intro film with audio (1080p, ~35 MB)
- `templates/` — template preview images
- `events/` — real event photography, resized for web

---

## Connecting Kajabi

All checkout and login URLs are read from `.env` at runtime, so you can connect
Kajabi without touching the code or rebuilding:

```env
KAJABI_CHECKOUT_BUNDLE=https://your-site.mykajabi.com/offers/.../checkout
KAJABI_LOGIN_URL=https://your-site.mykajabi.com/community
LUMA_COFFEE_URL=https://lu.ma/...
TICKETTAILOR_EVENTS_URL=https://www.tickettailor.com/...
```

The membership checkout is linked directly on `/membership`:
`https://called-to-content.mykajabi.com/offers/cwL2bRfb/checkout`.

The front end fetches `/api/config` and wires every `data-checkout`,
`data-booking` and `data-login` control automatically. Until a URL is set, the
buttons show an honest notice rather than a dead link.

`KAJABI_CLIENT_ID` / `KAJABI_CLIENT_SECRET` enable the server-side Public API
proxy at `/api/courses`. Secrets never reach the browser.

### API

```bash
curl http://localhost:3000/api/health
curl http://localhost:3000/api/config
curl http://localhost:3000/api/courses
```

### Newsletter

The footer uses the Kajabi embed for the "Exclusive Access to CTC Events" form,
so sign-ups land directly in Kajabi:

```html
<script src="https://called-to-content.mykajabi.com/forms/2149802624/embed.js"></script>
```

`/api/notify` remains available for any other webhook destination. Set
`NOTIFY_WEBHOOK_URL` to a Zapier, Make, Mailchimp or ConvertKit webhook that
accepts a JSON POST of `{ email, source, at }`. Until that is set, the endpoint
returns an honest "sign-ups aren't connected yet" message instead of pretending
to save the email.

---

## Deploying to Vercel

The repo includes `vercel.json` and a set of serverless functions in `api/`.

1. In Vercel, **Add New → Project** and import `mohlade/calledtocontent`.
2. Framework preset: **Other**. Build command, output directory, clean URLs and
   cache headers are already defined in `vercel.json`.
3. Add the environment variables from `.env.example` (Kajabi checkout URLs,
   login URL, optional Kajabi API credentials, `NOTIFY_WEBHOOK_URL`).
4. Deploy. `public/` is served from the CDN, so the 35 MB film streams normally;
   it never passes through a function's 4.5 MB response limit.

`/api/config`, `/api/health`, `/api/courses`, `/api/notify` and
`/api/kajabi/webhook` are the Vercel versions of the Express routes. The Express
server remains for local development. On Vercel, `/api/notify` needs
`NOTIFY_WEBHOOK_URL`; the other endpoints work with the same environment variables.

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
