/* Vercel serverless version of GET /api/config. */

export default function handler(_req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    checkout: {
      bundle: process.env.KAJABI_CHECKOUT_BUNDLE || "",
    },
    booking: {
      coffee: process.env.LUMA_COFFEE_URL || "",
      events: process.env.TICKETTAILOR_EVENTS_URL || "",
    },
    login: process.env.KAJABI_LOGIN_URL || "https://called-to-content.mykajabi.com/login",
  });
}
