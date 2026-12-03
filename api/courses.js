/* Vercel serverless version of GET /api/courses (keeps the secret server-side). */

const KAJABI_API = "https://api.kajabi.com";

let tokenCache = { token: null, expiresAt: 0 };

async function getToken() {
  const clientId = process.env.KAJABI_CLIENT_ID;
  const clientSecret = process.env.KAJABI_CLIENT_SECRET;
  if (!clientId || !clientSecret) throw new Error("Kajabi credentials are not configured");

  if (tokenCache.token && Date.now() < tokenCache.expiresAt - 60_000) {
    return tokenCache.token;
  }

  const response = await fetch(`${KAJABI_API}/v1/oauth/token`, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
      Accept: "application/json",
    },
    body: new URLSearchParams({
      grant_type: "client_credentials",
      client_id: clientId,
      client_secret: clientSecret,
    }),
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

export default async function handler(_req, res) {
  try {
    const token = await getToken();
    const url = new URL(`${KAJABI_API}/v1/courses`);
    url.searchParams.set("page[size]", "50");

    const response = await fetch(url, {
      headers: { Authorization: `Bearer ${token}`, Accept: "application/json" },
    });

    if (!response.ok) throw new Error(`Kajabi courses failed (${response.status})`);

    const payload = await response.json();
    const courses = (payload.data || []).map((course) => ({
      id: course.id,
      title: course.attributes?.title ?? "Untitled course",
      description: course.attributes?.description ?? "",
      status: course.attributes?.status ?? "unknown",
      thumbnail: course.attributes?.thumbnail_url ?? null,
    }));

    res.status(200).json({ courses });
  } catch (error) {
    res.status(502).json({
      error: error.message,
      hint: "Add KAJABI_CLIENT_ID and KAJABI_CLIENT_SECRET in Vercel environment variables",
    });
  }
}
