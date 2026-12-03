/* Vercel serverless version of POST /api/kajabi/webhook. */

export default function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const body = typeof req.body === "string" ? req.body : JSON.stringify(req.body);
  console.log("[kajabi webhook]", String(body).slice(0, 1000));
  return res.status(200).json({ received: true });
}
