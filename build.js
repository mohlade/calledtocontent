/* ============================================================
   Called to Content — static page builder
   ------------------------------------------------------------
   Composes src/pages/*.html with the shared head/footer partials
   and writes the finished pages into public/.
   Run: node build.js  (npm start runs it automatically)
   ============================================================ */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.dirname(fileURLToPath(import.meta.url));
const srcDir = path.join(root, "src");
const outDir = path.join(root, "public");

const head = fs.readFileSync(path.join(srcDir, "partials", "head.html"), "utf8");
const foot = fs.readFileSync(path.join(srcDir, "partials", "foot.html"), "utf8");

const navItems = [
  { slug: "home", href: "/", label: "Home" },
  { slug: "membership", href: "/membership", label: "Membership" },
  { slug: "events", href: "/events", label: "Events" },
  { slug: "templates", href: "/templates", label: "Templates" },
  { slug: "community", href: "/community", label: "Collective" },
  { slug: "about", href: "/about", label: "About" },
  { slug: "course", href: "/course", label: "Course", soon: true },
];

const pages = [
  {
    slug: "home",
    out: "index.html",
    title: "Called to Content — Membership for freelancers, creators and founders",
    description:
      "One membership at £49.99 a month: monthly group coaching, a 1-1 ACE content audit, event recaps and masterclasses, and the ACE Carousel System for the first 10 members.",
  },
  {
    slug: "membership",
    out: "membership.html",
    title: "Membership — Called to Content",
    description:
      "The Called to Content Collective: one membership at £49.99 a month. Monthly group coaching, a 1-1 ACE content audit, event recaps and masterclasses, plus the ACE Carousel System for the first 10 members.",
  },
  {
    slug: "events",
    out: "events.html",
    title: "Events & Coffee & Create — Called to Content",
    description:
      "Coffee & Create mornings in London and focused online workshops. Dates are being confirmed — join the list to hear first.",
  },
  {
    slug: "templates",
    out: "templates.html",
    title: "The ACE Carousel System — Called to Content",
    description:
      "90 Canva carousel templates across aspirational, conversational and editorial styles, with storytelling prompts and a font and colour guide. Free for the first 10 members, or £39.99.",
  },
  {
    slug: "community",
    out: "community.html",
    title: "Called to Content Collective — Called to Content",
    description:
      "Inside the Called to Content Collective: monthly masterclasses, event recaps, the ACE Carousel System and a members' community.",
  },
  {
    slug: "about",
    out: "about.html",
    title: "About — Called to Content",
    description:
      "Called to Content is a community for freelancers, creators and founders turning their online presence into real opportunities.",
  },
  {
    slug: "course",
    out: "course.html",
    title: "The Course — Coming soon 2027 — Called to Content",
    description:
      "Find your voice. Build your rhythm. The Called to Content course is coming soon in 2027.",
  },
  {
    slug: "privacy",
    out: "privacy.html",
    title: "Privacy — Called to Content",
    description: "How Called to Content handles your information.",
  },
  {
    slug: "terms",
    out: "terms.html",
    title: "Terms — Called to Content",
    description: "The terms for using the Called to Content website and membership.",
  },
  {
    slug: "refund",
    out: "refund.html",
    title: "Cancellation & refunds — Called to Content",
    description:
      "Cancellation and refund policy for the Called to Content Collective and the ACE Carousel System.",
  },
  {
    slug: "not-found",
    out: "404.html",
    title: "Page not found — Called to Content",
    description: "That page doesn't exist. Head back to the home page or explore the membership.",
  },
];

function navHtml(active) {
  return navItems
    .map((item) => {
      const current = item.slug === active ? ' aria-current="page"' : "";
      const soon = item.soon ? ' <span class="nav-soon">Soon 2027</span>' : "";
      return `<a href="${item.href}"${current}>${item.label}${soon}</a>`;
    })
    .join("\n        ");
}

const year = String(new Date().getFullYear());
const siteUrl = (process.env.SITE_URL || "").replace(/\/+$/, "");

for (const page of pages) {
  const body = fs.readFileSync(path.join(srcDir, "pages", `${page.slug}.html`), "utf8");
  const bodyClass = page.slug === "home" ? "home-page" : "inner-page";
  const html = head
    .replaceAll("{{TITLE}}", page.title)
    .replaceAll("{{DESCRIPTION}}", page.description)
    .replaceAll("{{BODYCLASS}}", bodyClass)
    .replaceAll("{{PAGE}}", page.slug)
    .replaceAll("{{NAV}}", navHtml(page.slug))
    .replaceAll("{{SITE_URL}}", siteUrl)
    .concat(body)
    .concat(foot.replaceAll("{{YEAR}}", year));

  fs.writeFileSync(path.join(outDir, page.out), html, "utf8");
  console.log(`built ${page.out}`);
}
