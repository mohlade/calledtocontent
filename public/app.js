/* ============================================================
   Called to Content — front-end interactions
   ------------------------------------------------------------
   Checkout, booking and login links can be set in .env and are
   read from /api/config at runtime. Membership checkout is a
   normal link on the Collective page; the rest are handled here.
   ============================================================ */

const KAJABI = {
  checkout: {
    bundle: "",    // Kajabi offer checkout URL — ACE Carousel System £39.99
  },
  booking: {
    coffee: "",    // Luma — Coffee & Create
    events: "",    // Ticket Tailor — online and face-to-face events
  },
  login: "https://called-to-content.mykajabi.com/login", // Kajabi members' login URL
};

const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

/* Kajabi URLs can be set in .env; this fills them in without a rebuild. */
fetch("/api/config")
  .then((response) => (response.ok ? response.json() : null))
  .then((config) => {
    if (!config) return;
    Object.assign(KAJABI.checkout, config.checkout || {});
    Object.assign(KAJABI.booking, config.booking || {});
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

  /* After launch day the banner stops saying "opens". */
  const today = new Date();
  const launch = "2026-12-05";
  const localDate = [
    today.getFullYear(),
    String(today.getMonth() + 1).padStart(2, "0"),
    String(today.getDate()).padStart(2, "0"),
  ].join("-");
  if (localDate >= launch) {
    const text = $("#announceText");
    const link = $("#announceLink");
    if (text) text.innerHTML = '<span class="announce-dot"></span> Membership is open &bull; one membership, one price';
    if (link) {
      link.textContent = "Join the Collective";
      link.href = "https://called-to-content.mykajabi.com/offers/cwL2bRfb/checkout";
    }
  }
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
    toast("The bundle checkout is being connected. Email calledtocontent@gmail.com and we'll send the link.");
    return;
  }

  const booking = e.target.closest("[data-booking]");
  if (booking) {
    const key = booking.getAttribute("data-booking");
    const url = KAJABI.booking[key];
    if (url) {
      e.preventDefault();
      window.location.href = url;
      return;
    }
    e.preventDefault();
    toast(
      key === "coffee"
        ? "Coffee & Create booking opens soon. Join the newsletter to hear first."
        : "Event booking opens soon. Join the newsletter to hear first."
    );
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

/* ---------------- Kajabi footer form ---------------- */
(function kajabiForm() {
  const struggle = document.getElementById("form_submission_custom_1");
  if (struggle) struggle.placeholder = "Content struggle";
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
