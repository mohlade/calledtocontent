/* ============================================================
   Called to Content — front-end interactions
   ------------------------------------------------------------
   Kajabi checkout links live in the KAJABI object below. Paste the
   offer checkout URLs (and the members' login URL) from Kajabi and
   every CTA on the page will use them automatically.
   ============================================================ */

const KAJABI = {
  checkout: {
    tier1: "",     // Kajabi offer checkout URL — Coffee Club £19.99/mo
    tier2: "",     // Kajabi offer checkout URL — The Collective £49.99/mo
    coffee: "",    // Kajabi offer checkout URL — Coffee & Create £10
    workshop: "",  // Kajabi offer checkout URL — workshop ticket
    bundle: "",    // Kajabi offer checkout URL — template bundle
  },
  login: "",       // Kajabi members' login URL
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/* Kajabi URLs can be set in .env; this fills them in without a rebuild. */
fetch("/api/config")
  .then((response) => (response.ok ? response.json() : null))
  .then((config) => {
    if (!config) return;
    Object.assign(KAJABI.checkout, config.checkout || {});
    if (config.login) KAJABI.login = config.login;
  })
  .catch(() => { /* the page still works without the config */ });

/* ---------------- toast ---------------- */
let toastTimer;
function toast(message) {
  const el = $("#toast");
  if (!el) return;
  $("#toastText").textContent = message;
  el.hidden = false;
  requestAnimationFrame(() => el.classList.add("is-visible"));
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    el.classList.remove("is-visible");
    setTimeout(() => { el.hidden = true; }, 350);
  }, 4200);
}

/* ---------------- announcement ---------------- */
(function announce() {
  const bar = $("#announce");
  if (!bar) return;
  try {
    if (sessionStorage.getItem("ctc-announce") === "dismissed") bar.hidden = true;
  } catch (_) { /* private mode */ }
  $("#announceClose")?.addEventListener("click", () => {
    bar.hidden = true;
    try { sessionStorage.setItem("ctc-announce", "dismissed"); } catch (_) { /* noop */ }
  });
})();

/* ---------------- header / nav ---------------- */
(function header() {
  const headerEl = $("#header");
  const nav = $("#nav");
  const menuBtn = $("#menuBtn");

  const setScrolled = () => {
    headerEl?.classList.toggle("is-scrolled", window.scrollY > 24);
  };
  setScrolled();
  window.addEventListener("scroll", setScrolled, { passive: true });

  if (menuBtn) {
    menuBtn.textContent = "Menu";
    menuBtn.setAttribute("aria-label", "Open menu");
  }

  const closeNav = () => {
    nav?.classList.remove("is-open");
    document.body.classList.remove("nav-open", "no-scroll");
    if (menuBtn) {
      menuBtn.setAttribute("aria-expanded", "false");
      menuBtn.setAttribute("aria-label", "Open menu");
      menuBtn.textContent = "Menu";
    }
  };

  menuBtn?.addEventListener("click", () => {
    const open = nav?.classList.toggle("is-open");
    document.body.classList.toggle("nav-open", !!open);
    document.body.classList.toggle("no-scroll", !!open);
    menuBtn.setAttribute("aria-expanded", String(!!open));
    menuBtn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    menuBtn.textContent = open ? "Close" : "Menu";
  });

  $$("#nav a").forEach((a) => a.addEventListener("click", closeNav));
  window.addEventListener("resize", () => { if (window.innerWidth > 760) closeNav(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeNav(); });
})();

/* ---------------- scroll reveal ---------------- */
(function reveal() {
  const items = $$(".reveal");
  if (!items.length) return;
  if (!("IntersectionObserver" in window)) {
    items.forEach((el) => el.classList.add("is-visible"));
    return;
  }
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("is-visible");
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
  items.forEach((el) => io.observe(el));
})();

/* ---------------- checkout / login / small actions ---------------- */
document.addEventListener("click", (e) => {
  const checkout = e.target.closest("[data-checkout]");
  if (checkout) {
    const key = checkout.getAttribute("data-checkout");
    const url = KAJABI.checkout[key];
    if (url) {
      e.preventDefault();
      window.location.href = url;
      return;
    }
    const href = checkout.getAttribute("href");
    if (href && href !== "#") return; // let links to membership/events work
    e.preventDefault();
    toast("Checkout opens on 5 December. Join the letter below and we'll send the link.");
    return;
  }

  const login = e.target.closest("[data-login]");
  if (login) {
    e.preventDefault();
    if (KAJABI.login) {
      window.location.href = KAJABI.login;
    } else {
      toast("Member login opens with the launch — access is handled by Kajabi.");
    }
    return;
  }

  const generic = e.target.closest("[data-toast]");
  if (generic) {
    e.preventDefault();
    toast(generic.getAttribute("data-toast"));
  }
});

/* ---------------- film modal ---------------- */
(function film() {
  const modal = $("#filmModal");
  if (!modal) return;
  const video = $("#filmVideo");
  let lastFocus = null;

  const open = () => {
    lastFocus = document.activeElement;
    modal.hidden = false;
    document.body.classList.add("no-scroll");
    $("#filmClose")?.focus();
    if (video) {
      video.currentTime = 0;
      video.play().catch(() => {});
    }
  };
  const close = () => {
    modal.hidden = true;
    document.body.classList.remove("no-scroll");
    video?.pause();
    lastFocus?.focus?.();
  };

  $("#watchFilm")?.addEventListener("click", open);
  $("#filmClose")?.addEventListener("click", close);
  $("#filmDismiss")?.addEventListener("click", close);
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !modal.hidden) close(); });
})();

/* ---------------- hero film ---------------- */
(function heroFilm() {
  const video = $("#heroVideo");
  if (!video) return;
  video.muted = true;
  const play = () => video.play().catch(() => {});
  play();
  video.addEventListener("canplay", play, { once: true });
})();

/* ---------------- members' dashboard preview ---------------- */
(function dashboard() {
  const dash = $("#dashboard");
  if (!dash) return;
  const tabs = $$(".dash-tab", dash);
  const panels = $$("[data-panel-view]", dash);
  const label = $("#panelLabel");

  const show = (name) => {
    tabs.forEach((tab) => tab.classList.toggle("is-active", tab.dataset.panel === name));
    panels.forEach((panel) => { panel.hidden = panel.dataset.panelView !== name; });

    const active = tabs.find((tab) => tab.dataset.panel === name);
    if (label && active) {
      const clone = active.cloneNode(true);
      clone.querySelectorAll(".dash-soon").forEach((el) => el.remove());
      label.textContent = clone.textContent.trim();
    }
  };

  tabs.forEach((tab) => tab.addEventListener("click", () => show(tab.dataset.panel)));

  $$("[data-panel-jump]", dash).forEach((btn) => {
    btn.addEventListener("click", () => {
      show(btn.dataset.panelJump);
      dash.scrollIntoView({ behavior: "smooth", block: "start" });
    });
  });
})();

/* ---------------- newsletter + course launch list ---------------- */
(function notifyForms() {
  const forms = $$("#newsletter, #courseNotify");
  if (!forms.length) return;

  forms.forEach((form) => {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const input = form.querySelector('input[type="email"]');
      const button = form.querySelector('button[type="submit"]');
      const note = form.id === "courseNotify" ? $("#courseNote") : $("#newsletterNote");
      const email = input?.value.trim() || "";

      if (!email) {
        if (note) note.textContent = "Add your email first.";
        input?.focus();
        return;
      }

      const original = button?.textContent;
      if (button) {
        button.disabled = true;
        button.textContent = "Sending…";
      }

      try {
        const response = await fetch("/api/notify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, source: form.dataset.source || form.id }),
        });
        const data = await response.json().catch(() => ({}));

        if (!response.ok) throw new Error(data.error || "Could not save that right now.");

        input.value = "";
        if (note) {
          note.textContent =
            form.id === "courseNotify"
              ? "You're on the list. You'll hear the launch date first."
              : "You're on the list. One letter a month, no noise.";
        }
        toast(
          form.id === "courseNotify"
            ? "You're on the course list. We'll be in touch."
            : "You're on the list. One letter a month, no noise."
        );
      } catch (error) {
        if (note) note.textContent = error.message;
        toast(error.message);
      } finally {
        if (button) {
          button.disabled = false;
          button.textContent = original;
        }
      }
    });
  });
})();

/* ---------------- back to top + year ---------------- */
$("#backTop")?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));
const year = $("#year");
if (year) year.textContent = String(new Date().getFullYear());

/* ---------------- FAQ: one answer at a time ---------------- */
$$(".faq-item").forEach((item) => {
  item.addEventListener("toggle", () => {
    if (!item.open) return;
    $$(".faq-item").forEach((other) => { if (other !== item) other.open = false; });
  });
});
