import express from "express";
import path from "node:path";
import fs from "node:fs/promises";
import { fileURLToPath } from "node:url";
import "dotenv/config";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = Number(process.env.PORT) || 3000;
const PUBLIC_DIR = path.join(__dirname, "public");
const DATA_DIR = path.join(__dirname, "data");
const NOTIFY_FILE = path.join(DATA_DIR, "notifications.json");

const KAJABI_API = "https://api.kajabi.com";

app.use(express.json({ limit: "1mb" }));
app.use(express.static(PUBLIC_DIR));

/* ------------------------- Kajabi checkout config ------------------------- */

function checkoutConfig() {
  return {
    checkout: {
      bundle: process.env.KAJABI_CHECKOUT_BUNDLE || "",
    },
    booking: {
      coffee: process.env.LUMA_COFFEE_URL || "",
      events: process.env.TICKETTAILOR_EVENTS_URL || "",
    },
    login: process.env.KAJABI_LOGIN_URL || "https://called-to-content.mykajabi.com/login",
  };
}

/* ------------------------- Kajabi token cache ------------------------- */

let tokenCache = { token: null, expiresAt: 0 };

async function getKajabiToken() {
  const clientId = process.env.KAJABI_CLIENT_ID;
  const clientSecret = process.env.KAJABI_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("Kajabi credentials are not configured");
  }

  if (tokenCache.token && Date.now() < tokenCache.expiresAt - 60_000) {
    return tokenCache.token;
  }

  const body = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
  });

  const response = await fetch(`${KAJABI_API}/v1/oauth/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body,
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(`Kajabi auth failed (${response.status}): ${detail.slice(0, 200)}`);
  }

  const data = await response.json();

  tokenCache = {
    token: data.access_token,
    expiresAt: Date.now() + (Number(data.expires_in) || 3600) * 1000,
  };

  return tokenCache.token;
}

/* ------------------------------ routes ------------------------------ */

app.get("/api/health", (_req, res) => {
  const config = checkoutConfig();
  res.json({
    ok: true,
    kajabiConfigured: Boolean(
      process.env.KAJABI_CLIENT_ID && process.env.KAJABI_CLIENT_SECRET
    ),
    checkoutConfigured: Object.fromEntries(
      Object.entries(config.checkout).map(([key, value]) => [key, Boolean(value)])
    ),
    bookingConfigured: Object.fromEntries(
      Object.entries(config.booking).map(([key, value]) => [key, Boolean(value)])
    ),
    loginConfigured: Boolean(config.login),
    time: new Date().toISOString(),
  });
});

/* The front end reads this so Kajabi URLs can live in .env instead of app.js. */
app.get("/api/config", (_req, res) => {
  res.json(checkoutConfig());
});

app.get("/api/courses", async (_req, res) => {
  try {
    const token = await getKajabiToken();

    const url = new URL(`${KAJABI_API}/v1/courses`);
    url.searchParams.set("page[size]", "50");

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/json",
      },
    });

    if (!response.ok) {
      throw new Error(`Kajabi courses failed (${response.status})`);
    }

    const payload = await response.json();

    const courses = (payload.data || []).map((course) => ({
      id: course.id,
      title: course.attributes?.title ?? "Untitled course",
      description: course.attributes?.description ?? "",
      status: course.attributes?.status ?? "unknown",
      thumbnail: course.attributes?.thumbnail_url ?? null,
    }));

    res.json({ courses });
  } catch (error) {
    res.status(502).json({
      error: error.message,
      hint: "Add KAJABI_CLIENT_ID and KAJABI_CLIENT_SECRET to .env",
    });
  }
});

/* Newsletter / launch-list storage. Replace with your email provider when ready. */
app.post("/api/notify", async (req, res) => {
  const email = String(req.body?.email || "").trim().toLowerCase();
  const source = String(req.body?.source || "site").slice(0, 40);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({ error: "Enter a valid email address." });
  }

  try {
    await fs.mkdir(DATA_DIR, { recursive: true });

    let list = [];
    try {
      list = JSON.parse(await fs.readFile(NOTIFY_FILE, "utf8"));
    } catch {
      list = [];
    }

    if (!Array.isArray(list)) list = [];

    if (!list.some((entry) => entry.email === email)) {
      list.push({ email, source, at: new Date().toISOString() });
      await fs.writeFile(NOTIFY_FILE, JSON.stringify(list, null, 2), "utf8");
    }

    res.json({ ok: true });
  } catch (error) {
    console.error("[notify]", error);
    res.status(500).json({ error: "Could not save that right now. Try again in a moment." });
  }
});

/* Kajabi can POST purchase / form / tag events here. */
app.post("/api/kajabi/webhook", (req, res) => {
  console.log("[kajabi webhook]", JSON.stringify(req.body).slice(0, 1000));
  res.json({ received: true });
});

/* Clean URLs for the marketing pages. */
const PAGES = ["events", "templates", "community", "newsletter", "about", "course", "privacy", "terms", "refund"];
for (const page of PAGES) {
  app.get(`/${page}`, (_req, res) => {
    res.sendFile(path.join(PUBLIC_DIR, `${page}.html`));
  });
}
app.get("/membership", (_req, res) => res.redirect(301, "/community"));
app.get("/home", (_req, res) => res.redirect(301, "/"));

/* API 404s stay JSON; everything else gets the branded 404 page. */
app.use((req, res) => {
  if (req.path.startsWith("/api/")) {
    return res.status(404).json({ error: "Not found" });
  }
  res.status(404).sendFile(path.join(PUBLIC_DIR, "404.html"));
});

app.listen(PORT, () => {
  console.log(`\n  Called to Content running at http://localhost:${PORT}\n`);
});
