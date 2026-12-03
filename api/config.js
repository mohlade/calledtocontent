/* Vercel serverless version of GET /api/config. */

export default function handler(_req, res) {
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    checkout: {
      tier1: process.env.KAJABI_CHECKOUT_TIER1 || "",
      tier2: process.env.KAJABI_CHECKOUT_TIER2 || "",
      coffee: process.env.KAJABI_CHECKOUT_COFFEE || "",
      workshop: process.env.KAJABI_CHECKOUT_WORKSHOP || "",
      bundle: process.env.KAJABI_CHECKOUT_BUNDLE || "",
    },
    login: process.env.KAJABI_LOGIN_URL || "",
  });
}
