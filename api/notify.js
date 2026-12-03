/*
 * Vercel serverless version of POST /api/notify.
 *
 * Vercel's filesystem is ephemeral, so a local JSON file is not a safe place to
 * keep sign-ups. Set NOTIFY_WEBHOOK_URL (Zapier, Make, Mailchimp, ConvertKit,
 * etc.) and each sign-up is forwarded there. Until that is configured the
 * endpoint says so honestly instead of pretending the email was saved.
 */

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = typeof req.body === "string" ? safeParse(req.body) : req.body;
  const email = String(body?.email || "").trim().toLowerCase();
  const source = String(body?.source || "site").slice(0, 40);

  if (!EMAIL_RE.test(email)) {
    return res.status(400).json({ error: "Enter a valid email address." });
  }

  const webhook = process.env.NOTIFY_WEBHOOK_URL;
  if (!webhook) {
    return res.status(503).json({
      error: "Email sign-ups aren't connected yet. Please try again soon.",
    });
  }

  try {
    const upstream = await fetch(webhook, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, source, at: new Date().toISOString() }),
    });

    if (!upstream.ok) throw new Error(`Webhook responded ${upstream.status}`);
    return res.status(200).json({ ok: true });
  } catch (error) {
    console.error("[notify]", error);
    return res
      .status(502)
      .json({ error: "Could not save that right now. Try again in a moment." });
  }
}

function safeParse(value) {
  try {
    return JSON.parse(value);
  } catch {
    return null;
  }
}
