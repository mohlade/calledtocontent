/* Vercel serverless version of GET /api/health. */

export default function handler(_req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    ok: true,
    kajabiConfigured: Boolean(
      process.env.KAJABI_CLIENT_ID && process.env.KAJABI_CLIENT_SECRET
    ),
    checkoutConfigured: {
      tier1: Boolean(process.env.KAJABI_CHECKOUT_TIER1),
      tier2: Boolean(process.env.KAJABI_CHECKOUT_TIER2),
      coffee: Boolean(process.env.KAJABI_CHECKOUT_COFFEE),
      workshop: Boolean(process.env.KAJABI_CHECKOUT_WORKSHOP),
      bundle: Boolean(process.env.KAJABI_CHECKOUT_BUNDLE),
    },
    loginConfigured: Boolean(process.env.KAJABI_LOGIN_URL),
    time: new Date().toISOString(),
  });
}
