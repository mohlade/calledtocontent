/* Vercel serverless version of GET /api/health. */

export default function handler(_req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    ok: true,
    kajabiConfigured: Boolean(
      process.env.KAJABI_CLIENT_ID && process.env.KAJABI_CLIENT_SECRET
    ),
    checkoutConfigured: {
      bundle: Boolean(process.env.KAJABI_CHECKOUT_BUNDLE),
    },
    bookingConfigured: {
      coffee: Boolean(process.env.LUMA_COFFEE_URL),
      events: Boolean(process.env.TICKETTAILOR_EVENTS_URL),
    },
    loginConfigured: Boolean(process.env.KAJABI_LOGIN_URL),
    time: new Date().toISOString(),
  });
}
