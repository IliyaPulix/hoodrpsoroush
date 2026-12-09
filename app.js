/**
 * HOOD RP — Frontend Interactive Engine (Vanilla JS, v2 Pro)
 * - Scroll progress hairline, scroll-spy nav, back-to-top & accessible mobile drawer
 * - Subtle hero parallax + 3-slide crossfade with animated progress indicator
 * - Throttled cursor spotlight on dark glass cards (desktop only, respects reduced-motion)
 * - Staggered scroll-reveal via IntersectionObserver
 * - Honest Cfx.re live server status + dynamic capacity slot meter
 * - 20-rule filterable & searchable Roleplay Rulebook + RP Glossary
 * - Gallery category filter + keyboard/touch Lightbox
 * - Shop-to-ticket prefill + validated Persian clipboard ticket builder
 */
(function () {
  "use strict";

  const CFG = window.HOOD_CONFIG || {};
  const LINKS = CFG.links || {};
  const REDUCED_MOTION = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const FINE_POINTER = window.matchMedia && window.matchMedia("(pointer: fine)").matches;

  let activeGalleryItems = Array.isArray(CFG.gallery) ? [...CFG.gallery] : [];
  let lightboxIndex = 0;
  let activeRuleGroup = "all";
  let activeRuleQuery = "";

  function escapeHtml(value) {
    return String(value == null ? "" : value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function showToast(message, variant) {
    const stack = document.getElementById("toast-stack");
    if (!stack) return;

    const toast = document.createElement("div");
    toast.className = "toast" + (variant ? " is-" + variant : "");
    toast.setAttribute("role", "status");
    const iconId = variant === "success" ? "#icon-check" : "#icon-sparkles";
    toast.innerHTML =
      '<svg class="icon icon-accent" aria-hidden="true"><use href="' +
      iconId +
      '"></use></svg><span>' +
      escapeHtml(message) +
      "</span>";

    stack.appendChild(toast);
    window.setTimeout(function () {
      toast.classList.add("is-leaving");
      window.setTimeout(function () {
        toast.remove();
      }, 220);
    }, 3600);
  }

  async function copyToClipboard(text) {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (_) {
        // Legacy fallback
      }
    }
    const helper = document.createElement("textarea");
    helper.value = text;
    helper.setAttribute("readonly", "");
    helper.style.position = "fixed";
    helper.style.opacity = "0";
    helper.style.insetInlineStart = "-9999px";
    document.body.appendChild(helper);
    helper.select();
    helper.setSelectionRange(0, text.length);
    let ok = false;
    try {
      ok = document.execCommand("copy");
    } catch (_) {
      ok = false;
    }
    helper.remove();
    return ok;
  }

  function flashCopyButton(btn) {
    if (!btn || btn.classList.contains("footer-link-btn")) return;
    const labelEl = btn.querySelector(".js-copy-label");
    const prevText = labelEl ? labelEl.textContent : "";
    btn.classList.add("is-copied");
    if (labelEl) labelEl.textContent = "کپی شد!";
    window.setTimeout(function () {
      btn.classList.remove("is-copied");
      if (labelEl) labelEl.textContent = prevText;
    }, 1800);
  }

  function getConnectCommand() {
    const addr = (LINKS.serverAddress || "").trim();
    if (!addr) return "";
    return addr.toLowerCase().startsWith("connect ") ? addr : "connect " + addr;
  }

  /* ---------------------------------------------------------
     1. Header, Scroll Progress, Parallax, Back-to-Top & Drawer
  ---------------------------------------------------------- */
  function initNavigationAndScrollFX() {
    const header = document.getElementById("site-header");
    const progressBar = document.getElementById("scroll-progress-bar");
    const heroImg = document.getElementById("hero-bg-img");
    const backToTop = document.getElementById("back-to-top");

    const toggleBtn = document.getElementById("mobile-menu-toggle");
    const drawer = document.getElementById("mobile-drawer");
    const closeBtn = document.getElementById("mobile-drawer-close");
    const backdrop = document.getElementById("mobile-drawer-backdrop");

    let ticking = false;
    function onScroll() {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        const y = window.scrollY || 0;
        if (header) header.classList.toggle("is-scrolled", y > 18);

        if (progressBar) {
          const docH = document.documentElement.scrollHeight - window.innerHeight;
          const pct = docH > 0 ? Math.min(100, Math.max(0, (y / docH) * 100)) : 0;
          progressBar.style.width = pct.toFixed(2) + "%";
        }

        if (backToTop) {
          backToTop.hidden = y < 520;
        }

        if (heroImg && !REDUCED_MOTION && y < 900) {
          heroImg.style.transform = "scale(1.04) translate3d(0, " + Math.round(y * 0.14) + "px, 0)";
        }

        ticking = false;
      });
    }

    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    if (backToTop) {
      backToTop.addEventListener("click", function () {
        window.scrollTo({ top: 0, behavior: REDUCED_MOTION ? "auto" : "smooth" });
      });
    }

    function openDrawer() {
      if (!drawer || !toggleBtn) return;
      drawer.hidden = false;
      toggleBtn.setAttribute("aria-expanded", "true");
      toggleBtn.setAttribute("aria-label", "بستن منوی ناوبری");
      document.body.classList.add("no-scroll");
      if (closeBtn) closeBtn.focus();
    }

    function closeDrawer() {
      if (!drawer || !toggleBtn || drawer.hidden) return;
      drawer.hidden = true;
      toggleBtn.setAttribute("aria-expanded", "false");
      toggleBtn.setAttribute("aria-label", "باز کردن منوی ناوبری");
      document.body.classList.remove("no-scroll");
      toggleBtn.focus();
    }

    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        if (drawer && drawer.hidden) openDrawer();
        else closeDrawer();
      });
    }
    if (closeBtn) closeBtn.addEventListener("click", closeDrawer);
    if (backdrop) backdrop.addEventListener("click", closeDrawer);

    if (drawer) {
      drawer.querySelectorAll("a, button.js-copy-connect").forEach(function (el) {
        el.addEventListener("click", closeDrawer);
      });
    }

    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") {
        if (drawer && !drawer.hidden) closeDrawer();
        closeLightbox();
      }
    });

    // Scroll-spy active nav highlight
    const navLinks = Array.from(document.querySelectorAll(".primary-nav .nav-link"));
    const observedIds = navLinks
      .map(function (a) {
        return (a.getAttribute("href") || "").replace("#", "");
      })
      .filter(Boolean);

    if ("IntersectionObserver" in window && observedIds.length) {
      const observer = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            const id = entry.target.id;
            navLinks.forEach(function (link) {
              link.classList.toggle("is-active", link.getAttribute("href") === "#" + id);
            });
          });
        },
        { rootMargin: "-34% 0px -56% 0px", threshold: 0.01 }
      );
      observedIds.forEach(function (id) {
        const sec = document.getElementById(id);
        if (sec) observer.observe(sec);
      });
    }
  }

  /* ---------------------------------------------------------
     2. Staggered Scroll Reveals & Desktop Cursor Spotlight
  ---------------------------------------------------------- */
  function initScrollReveals() {
    if (REDUCED_MOTION || !("IntersectionObserver" in window)) return;
    document.documentElement.classList.add("js-ready");

    // Apply subtle stagger to siblings inside .reveal-stagger containers
    document.querySelectorAll(".reveal-stagger").forEach(function (group) {
      Array.from(group.children).forEach(function (child, idx) {
        if (child.classList.contains("reveal")) {
          child.style.setProperty("--reveal-delay", Math.min(idx, 5) * 65 + "ms");
        }
      });
    });

    const io = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -6% 0px", threshold: 0.06 }
    );

    document.querySelectorAll(".reveal").forEach(function (el) {
      io.observe(el);
    });
  }

  function initCursorSpotlight() {
    if (REDUCED_MOTION || !FINE_POINTER) return;
    document.querySelectorAll(".spotlight-card").forEach(function (card) {
      let rafId = null;
      card.addEventListener("mousemove", function (e) {
        if (rafId) return;
        rafId = window.requestAnimationFrame(function () {
          const rect = card.getBoundingClientRect();
          card.style.setProperty("--mx", Math.round(e.clientX - rect.left) + "px");
          card.style.setProperty("--my", Math.round(e.clientY - rect.top) + "px");
          rafId = null;
        });
      });
    });
  }

  /* ---------------------------------------------------------
     3. Hero 3-Slide Crossfade with Animated Progress
  ---------------------------------------------------------- */
  function initHeroSlides() {
    const slides = Array.isArray(CFG.heroSlides) ? CFG.heroSlides : [];
    const kickerEl = document.getElementById("hero-kicker");
    const titleEl = document.getElementById("hero-title");
    const leadEl = document.getElementById("hero-lead");
    const dots = Array.from(document.querySelectorAll("#hero-dots .hero-dot"));
    if (!slides.length || !kickerEl || !titleEl || !leadEl || !dots.length) return;

    let current = 0;
    let timer = null;

    function showSlide(index, animateText) {
      const s = slides[index];
      if (!s) return;
      current = index;

      dots.forEach(function (d, i) {
        d.classList.remove("is-active");
        // Restart CSS progress animation cleanly
        void d.offsetWidth;
        if (i === index) d.classList.add("is-active");
        d.setAttribute("aria-selected", i === index ? "true" : "false");
      });

      if (animateText && !REDUCED_MOTION) {
        titleEl.classList.add("is-fading");
        leadEl.classList.add("is-fading");
        window.setTimeout(function () {
          kickerEl.textContent = s.kicker;
          titleEl.textContent = s.title;
          leadEl.textContent = s.lead;
          titleEl.classList.remove("is-fading");
          leadEl.classList.remove("is-fading");
        }, 190);
      } else {
        kickerEl.textContent = s.kicker;
        titleEl.textContent = s.title;
        leadEl.textContent = s.lead;
      }
    }

    function startAutoplay() {
      if (REDUCED_MOTION || window.innerWidth < 720) return;
      window.clearInterval(timer);
      timer = window.setInterval(function () {
        showSlide((current + 1) % slides.length, true);
      }, 8000);
    }

    dots.forEach(function (dot) {
      dot.addEventListener("click", function () {
        const idx = parseInt(dot.getAttribute("data-slide") || "0", 10);
        showSlide(idx, true);
        startAutoplay();
      });
    });

    showSlide(0, false);
    startAutoplay();
  }

  /* ---------------------------------------------------------
     4. Links, Discord Invite, Server Connect & /report Copy
  ---------------------------------------------------------- */
  function initConfiguredLinks() {
    const discordUrl = (LINKS.discordInvite || "").trim();
    document.querySelectorAll(".js-discord-link").forEach(function (anchor) {
      if (discordUrl) {
        anchor.setAttribute("href", discordUrl);
        anchor.setAttribute("target", "_blank");
        anchor.setAttribute("rel", "noopener noreferrer");
      } else {
        anchor.addEventListener("click", function (e) {
          e.preventDefault();
          showToast("لینک رسمی دیسکورد در config.js تنظیم نشده است.", "warning");
        });
      }
    });

    const connectCmd = getConnectCommand();
    const heroAddrEl = document.getElementById("hero-connect-address");
    const statusCmdEl = document.getElementById("status-connect-command");
    const launchBtn = document.getElementById("fivem-launch-btn");

    if (heroAddrEl) heroAddrEl.textContent = LINKS.serverAddress || "در انتظار تنظیم";
    if (statusCmdEl) statusCmdEl.textContent = connectCmd || "آدرس اتصال تنظیم نشده است";

    if (launchBtn) {
      const cleanAddr = (LINKS.serverAddress || "").trim().replace(/^connect\s+/i, "");
      if (cleanAddr) {
        launchBtn.setAttribute("href", "fivem://connect/" + encodeURIComponent(cleanAddr));
      } else {
        launchBtn.setAttribute("aria-disabled", "true");
      }
    }

    document.querySelectorAll(".js-copy-connect").forEach(function (btn) {
      btn.addEventListener("click", async function () {
        if (!connectCmd) {
          showToast("آدرس اتصال سرور در config.js ثبت نشده است.", "warning");
          return;
        }
        const ok = await copyToClipboard(connectCmd);
        if (ok) {
          flashCopyButton(btn);
          showToast("دستور اتصال کپی شد: " + connectCmd, "success");
        } else {
          showToast("کپی خودکار ممکن نشد؛ لطفاً آدرس را دستی انتخاب کنید.", "warning");
        }
      });
    });

    const reportBtn = document.getElementById("copy-report-cmd-btn");
    if (reportBtn) {
      reportBtn.addEventListener("click", async function () {
        const cmd = LINKS.inGameReportCommand || "/report";
        const ok = await copyToClipboard(cmd);
        if (ok) {
          showToast("دستور " + cmd + " کپی شد — داخل چت شهر استفاده کنید.", "success");
        }
      });
    }

    const rulebookBtn = document.getElementById("full-rulebook-btn");
    if (rulebookBtn && LINKS.fullRulebookUrl && LINKS.fullRulebookUrl.trim()) {
      rulebookBtn.hidden = false;
      rulebookBtn.setAttribute("href", LINKS.fullRulebookUrl.trim());
    }

    if (LINKS.supportChannelLabel) {
      const el1 = document.getElementById("support-channel-name");
      const el2 = document.getElementById("support-channel-name-inline");
      if (el1) el1.textContent = LINKS.supportChannelLabel;
      if (el2) el2.textContent = LINKS.supportChannelLabel;
    }

    const socialsWrap = document.getElementById("footer-socials");
    if (socialsWrap && Array.isArray(CFG.socials) && CFG.socials.length > 0) {
      const valid = CFG.socials.filter(function (s) {
        return s && s.url && s.label;
      });
      if (valid.length > 0) {
        socialsWrap.hidden = false;
        socialsWrap.innerHTML = valid
          .map(function (s) {
            return (
              '<a class="social-pill" href="' +
              escapeHtml(s.url) +
              '" target="_blank" rel="noopener noreferrer">' +
              escapeHtml(s.label) +
              "</a>"
            );
          })
          .join("");
      }
    }

    const yearEl = document.getElementById("copyright-year");
    if (yearEl && CFG.brand && CFG.brand.copyrightYear) {
      yearEl.textContent = String(CFG.brand.copyrightYear);
    }
  }

  /* ---------------------------------------------------------
     5. Genuine Cfx.re Live Status + Dynamic Slot Meter
  ---------------------------------------------------------- */
  function setStatusUI(state) {
    const dot = document.getElementById("hero-status-dot");
    const heroLabel = document.getElementById("hero-status-label");
    const heroBadge = document.getElementById("hero-status-badge");
    const heroPlayers = document.getElementById("hero-players-count");
    const heroMax = document.getElementById("hero-max-players");
    const slotFill = document.getElementById("hero-slot-fill");
    const slotCaption = document.getElementById("hero-slot-caption");

    const stateText = document.getElementById("status-state-text");
    const playersText = document.getElementById("status-players-text");
    const pingText = document.getElementById("status-ping-text");
    const sourceNote = document.getElementById("status-source-note");

    if (dot) {
      dot.classList.remove("is-online", "is-offline");
      if (state.mode === "online") dot.classList.add("is-online");
      if (state.mode === "offline") dot.classList.add("is-offline");
    }

    if (heroBadge) {
      heroBadge.classList.remove("is-online", "is-offline", "is-unknown");
      heroBadge.classList.add("is-" + state.mode);
      heroBadge.textContent = state.badgeText;
    }

    if (heroLabel) heroLabel.textContent = state.heroSub;
    if (heroPlayers) heroPlayers.textContent = state.playersOnline;
    if (heroMax) heroMax.textContent = state.playersMax;
    if (slotFill) slotFill.style.width = (state.fillPct || 0) + "%";
    if (slotCaption && state.slotCaption) slotCaption.textContent = state.slotCaption;

    if (stateText) stateText.textContent = state.serviceLabel;
    if (playersText) playersText.textContent = state.playersPair;
    if (pingText) pingText.textContent = state.pingLabel;
    if (sourceNote && state.note) sourceNote.textContent = state.note;
  }

  async function fetchServerStatus(manualTrigger) {
    const cfxId = (LINKS.cfxServerId || "").trim();
    const customUrl = (LINKS.customStatusEndpoint || "").trim();

    if (!cfxId && !customUrl) {
      setStatusUI({
        mode: "unknown",
        badgeText: "در انتظار API",
        heroSub: "آمار زنده پس از ثبت شناسه Cfx.re فعال می‌شود",
        playersOnline: "—",
        playersMax: "—",
        fillPct: 0,
        slotCaption: "هیچ آمار ساختگی نمایش داده نمی‌شود — آماده اتصال به Cfx.re",
        serviceLabel: "وضعیت زنده غیرفعال",
        playersPair: "— / —",
        pingLabel: "نامشخص",
        note: "برای نمایش لحظه‌ای تعداد بازیکنان آنلاین، شناسه Cfx.re سرور را در فایل config.js ثبت کنید.",
      });
      if (manualTrigger) {
        showToast("شناسه cfxServerId در فایل config.js هنوز وارد نشده است.", "warning");
      }
      return;
    }

    const endpoint = customUrl || "https://servers-frontend.fivem.net/api/servers/single/" + encodeURIComponent(cfxId);
    const timeoutMs = (CFG.status && CFG.status.requestTimeoutMs) || 7000;
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timer = controller ? window.setTimeout(function () { controller.abort(); }, timeoutMs) : null;

    const startTime = performance.now();
    try {
      const response = await fetch(endpoint, {
        method: "GET",
        headers: { Accept: "application/json" },
        signal: controller ? controller.signal : undefined,
      });
      if (timer) window.clearTimeout(timer);
      if (!response.ok) throw new Error("HTTP " + response.status);

      const payload = await response.json();
      const data = payload && payload.Data ? payload.Data : payload;
      const clients = typeof data.clients === "number" ? data.clients : null;
      const maxClients = typeof data.sv_maxclients === "number"
        ? data.sv_maxclients
        : typeof data.maxClients === "number"
        ? data.maxClients
        : null;

      if (clients === null || maxClients === null) throw new Error("Invalid payload");

      const latency = Math.max(1, Math.round(performance.now() - startTime));
      const pct = maxClients > 0 ? Math.min(100, Math.round((clients / maxClients) * 100)) : 0;

      setStatusUI({
        mode: "online",
        badgeText: "آنلاین",
        heroSub: "متصل به سرویس رسمی Cfx.re",
        playersOnline: String(clients),
        playersMax: String(maxClients),
        fillPct: pct,
        slotCaption: pct + "٪ ظرفیت شهر تکمیل است",
        serviceLabel: "آنلاین و فعال",
        playersPair: clients + " / " + maxClients,
        pingLabel: latency + " ms (API)",
        note: "اطلاعات بالا به‌صورت زنده از سرویس رسمی Cfx.re دریافت شده است.",
      });
      if (manualTrigger) showToast("وضعیت زنده سرور به‌روزرسانی شد.", "success");
    } catch (_) {
      if (timer) window.clearTimeout(timer);
      setStatusUI({
        mode: "unknown",
        badgeText: "در دسترس نیست",
        heroSub: "امکان دریافت وضعیت زنده وجود ندارد",
        playersOnline: "—",
        playersMax: "—",
        fillPct: 0,
        slotCaption: "پاسخی از نقطه پایانی Cfx.re دریافت نشد",
        serviceLabel: "در دسترس نیست",
        playersPair: "— / —",
        pingLabel: "نامشخص",
        note: "ارتباط با API وضعیت برقرار نشد یا CORS مرورگر آن را محدود کرد. هیچ عدد ساختگی نمایش داده نمی‌شود.",
      });
      if (manualTrigger) {
        showToast("دریافت وضعیت زنده در این لحظه ممکن نشد.", "warning");
      }
    }
  }

  function initServerStatus() {
    fetchServerStatus(false);
    const refreshBtn = document.getElementById("refresh-status-btn");
    if (refreshBtn) {
      refreshBtn.addEventListener("click", function () {
        fetchServerStatus(true);
      });
    }
    const hasSource = Boolean((LINKS.cfxServerId || "").trim() || (LINKS.customStatusEndpoint || "").trim());
    const interval = (CFG.status && CFG.status.refreshIntervalMs) || 60000;
    if (hasSource && interval >= 15000) {
      window.setInterval(function () {
        fetchServerStatus(false);
      }, interval);
    }
  }

  /* ---------------------------------------------------------
     6. RP Glossary Rendering
  ---------------------------------------------------------- */
  function initGlossary() {
    const grid = document.getElementById("glossary-grid");
    if (!grid || !Array.isArray(CFG.glossary)) return;

    grid.innerHTML = CFG.glossary
      .map(function (item) {
        return (
          '<article class="glossary-card">' +
          '<span class="glossary-term">' +
          escapeHtml(item.term) +
          "</span>" +
          '<strong class="glossary-persian">' +
          escapeHtml(item.persian) +
          "</strong>" +
          '<p class="glossary-desc">' +
          escapeHtml(item.desc) +
          "</p>" +
          "</article>"
        );
      })
      .join("");
  }

  /* ---------------------------------------------------------
     7. Gallery & Lightbox
  ---------------------------------------------------------- */
  function renderGallery(filter) {
    const grid = document.getElementById("gallery-grid");
    if (!grid || !Array.isArray(CFG.gallery)) return;

    activeGalleryItems =
      filter === "all"
        ? [...CFG.gallery]
        : CFG.gallery.filter(function (item) {
            return item.category === filter;
          });

    grid.innerHTML = activeGalleryItems
      .map(function (item, idx) {
        return (
          '<button type="button" class="gallery-card" data-gallery-index="' +
          idx +
          '" aria-label="مشاهده تمام‌صفحه: ' +
          escapeHtml(item.title) +
          '">' +
          '<div class="gallery-thumb">' +
          '<img src="' +
          escapeHtml(item.src) +
          '" alt="' +
          escapeHtml(item.caption || item.title) +
          '" width="1280" height="720" loading="lazy">' +
          '<span class="gallery-zoom-icon" aria-hidden="true"><svg class="icon"><use href="#icon-expand"></use></svg></span>' +
          "</div>" +
          '<div class="gallery-card-meta">' +
          '<span class="gallery-card-title">' +
          escapeHtml(item.title) +
          "</span>" +
          '<span class="gallery-card-tag">' +
          escapeHtml(item.categoryLabel) +
          "</span>" +
          "</div>" +
          "</button>"
        );
      })
      .join("");

    grid.querySelectorAll(".gallery-card").forEach(function (card) {
      card.addEventListener("click", function () {
        openLightbox(Number(card.getAttribute("data-gallery-index")) || 0);
      });
    });
  }

  function openLightbox(index) {
    const modal = document.getElementById("lightbox");
    if (!modal || !activeGalleryItems.length) return;
    lightboxIndex = (index + activeGalleryItems.length) % activeGalleryItems.length;
    updateLightboxView();
    modal.hidden = false;
    document.body.classList.add("no-scroll");
    const closeBtn = document.getElementById("lightbox-close");
    if (closeBtn) closeBtn.focus();
  }

  function updateLightboxView() {
    const item = activeGalleryItems[lightboxIndex];
    if (!item) return;
    const img = document.getElementById("lightbox-img");
    const title = document.getElementById("lightbox-title");
    const desc = document.getElementById("lightbox-desc");
    const counter = document.getElementById("lightbox-counter");

    if (img) {
      img.src = item.src;
      img.alt = item.caption || item.title;
    }
    if (title) title.textContent = item.title;
    if (desc) desc.textContent = item.caption || "";
    if (counter) counter.textContent = lightboxIndex + 1 + " / " + activeGalleryItems.length;
  }

  function closeLightbox() {
    const modal = document.getElementById("lightbox");
    if (!modal || modal.hidden) return;
    modal.hidden = true;
    document.body.classList.remove("no-scroll");
  }

  function initGallery() {
    renderGallery("all");
    const filterBtns = document.querySelectorAll(".gallery-filters .filter-chip");
    filterBtns.forEach(function (btn) {
      btn.addEventListener("click", function () {
        filterBtns.forEach(function (b) {
          b.classList.remove("is-active");
          b.setAttribute("aria-selected", "false");
        });
        btn.classList.add("is-active");
        btn.setAttribute("aria-selected", "true");
        renderGallery(btn.getAttribute("data-filter") || "all");
      });
    });

    const closeBtn = document.getElementById("lightbox-close");
    const backdrop = document.getElementById("lightbox-backdrop");
    const prevBtn = document.getElementById("lightbox-prev");
    const nextBtn = document.getElementById("lightbox-next");

    if (closeBtn) closeBtn.addEventListener("click", closeLightbox);
    if (backdrop) backdrop.addEventListener("click", closeLightbox);
    if (prevBtn) {
      prevBtn.addEventListener("click", function () {
        lightboxIndex = (lightboxIndex - 1 + activeGalleryItems.length) % activeGalleryItems.length;
        updateLightboxView();
      });
    }
    if (nextBtn) {
      nextBtn.addEventListener("click", function () {
        lightboxIndex = (lightboxIndex + 1) % activeGalleryItems.length;
        updateLightboxView();
      });
    }

    document.addEventListener("keydown", function (e) {
      const modal = document.getElementById("lightbox");
      if (!modal || modal.hidden) return;
      if (e.key === "ArrowLeft") {
        lightboxIndex = (lightboxIndex + 1) % activeGalleryItems.length;
        updateLightboxView();
      } else if (e.key === "ArrowRight") {
        lightboxIndex = (lightboxIndex - 1 + activeGalleryItems.length) % activeGalleryItems.length;
        updateLightboxView();
      }
    });
  }

  /* ---------------------------------------------------------
     8. Shop Packages (Starter, City, Band, Business)
  ---------------------------------------------------------- */
  function initShop() {
    const grid = document.getElementById("packages-grid");
    const policyEl = document.getElementById("shop-policy-text");
    const shopCfg = CFG.shop || {};

    if (policyEl && shopCfg.policyNotice) policyEl.textContent = shopCfg.policyNotice;
    if (!grid || !Array.isArray(shopCfg.packages)) return;

    const externalShop = (LINKS.externalShopUrl || "").trim();

    grid.innerHTML = shopCfg.packages
      .map(function (pkg) {
        const badgeHtml = pkg.badge ? '<span class="package-badge">' + escapeHtml(pkg.badge) + "</span>" : "";
        const featuresHtml = (pkg.features || [])
          .map(function (feat) {
            return (
              '<li><svg class="icon" aria-hidden="true"><use href="#icon-check"></use></svg><span>' +
              escapeHtml(feat) +
              "</span></li>"
            );
          })
          .join("");

        const optionLabel = pkg.name + " (" + pkg.persianName + " — " + pkg.price + ")";
        const ctaBtnClass = pkg.featured
          ? "btn btn-primary btn-block btn-sheen"
          : "btn btn-secondary-blue btn-block";
        const ctaHtml = externalShop
          ? '<a href="' +
            escapeHtml(externalShop) +
            '" target="_blank" rel="noopener noreferrer" class="' +
            ctaBtnClass +
            '"><svg class="icon" aria-hidden="true"><use href="#icon-external"></use></svg><span>مشاهده در فروشگاه</span></a>'
          : '<button type="button" class="' +
            ctaBtnClass +
            ' js-select-package" data-package="' +
            escapeHtml(optionLabel) +
            '" data-pkg-short="' +
            escapeHtml(pkg.name) +
            '"><svg class="icon" aria-hidden="true"><use href="#icon-support"></use></svg><span>سفارش از طریق تیکت دیسکورد</span></button>';

        return (
          '<article class="package-card spotlight-card reveal' +
          (pkg.featured ? " is-featured" : "") +
          '">' +
          '<div class="package-top">' +
          '<img src="' +
          escapeHtml(pkg.icon) +
          '" alt="نشان پکیج ' +
          escapeHtml(pkg.name) +
          '" class="package-emblem" width="58" height="58" loading="lazy">' +
          badgeHtml +
          "</div>" +
          '<div class="package-name-row">' +
          '<h3 class="package-name">' +
          escapeHtml(pkg.name) +
          "</h3>" +
          '<span class="package-persian-name">' +
          escapeHtml(pkg.persianName || "") +
          "</span>" +
          "</div>" +
          '<p class="package-sub">' +
          escapeHtml(pkg.persianSubtitle) +
          "</p>" +
          '<div class="package-price-box">' +
          '<strong class="package-price">' +
          escapeHtml(pkg.price) +
          "</strong>" +
          '<span class="package-price-note">' +
          escapeHtml(pkg.priceNote || "") +
          "</span>" +
          "</div>" +
          '<p class="package-desc">' +
          escapeHtml(pkg.description) +
          "</p>" +
          '<ul class="package-features">' +
          featuresHtml +
          "</ul>" +
          ctaHtml +
          "</article>"
        );
      })
      .join("");

    grid.querySelectorAll(".js-select-package").forEach(function (btn) {
      btn.addEventListener("click", function () {
        prefillPackageTicket(
          btn.getAttribute("data-package") || "",
          btn.getAttribute("data-pkg-short") || ""
        );
      });
    });
  }

  function prefillPackageTicket(optionLabel, shortName) {
    const categorySelect = document.getElementById("ticket-category");
    const packageWrap = document.getElementById("package-field-wrap");
    const packageSelect = document.getElementById("ticket-package");
    const subjectInput = document.getElementById("ticket-subject");
    const supportSec = document.getElementById("support");

    if (categorySelect) {
      categorySelect.value = "خرید و مالی";
      categorySelect.dispatchEvent(new Event("change"));
    }
    if (packageWrap) packageWrap.hidden = false;
    if (packageSelect && optionLabel) packageSelect.value = optionLabel;
    if (subjectInput && shortName) subjectInput.value = "درخواست خرید پکیج " + shortName;

    if (supportSec) supportSec.scrollIntoView({ behavior: REDUCED_MOTION ? "auto" : "smooth" });
    showToast("پکیج " + shortName + " در فرم تیکت انتخاب شد. مشخصات خود را کامل کنید.", "success");
  }

  /* ---------------------------------------------------------
     9. Searchable & Filterable 20-Rule Rulebook + FAQ
  ---------------------------------------------------------- */
  function renderRules() {
    const list = document.getElementById("rules-accordion");
    const metaEl = document.getElementById("rules-count-meta");
    if (!list || !Array.isArray(CFG.rules)) return;

    const q = activeRuleQuery.trim().toLowerCase();
    const filtered = CFG.rules.filter(function (rule) {
      const groupMatch = activeRuleGroup === "all" || rule.group === activeRuleGroup;
      if (!groupMatch) return false;
      if (!q) return true;
      const haystack = (
        rule.number +
        " " +
        rule.title +
        " " +
        rule.summary +
        " " +
        rule.details +
        " " +
        (rule.example || "") +
        " " +
        (rule.severity || "")
      ).toLowerCase();
      return haystack.indexOf(q) !== -1;
    });

    if (metaEl) {
      metaEl.textContent =
        "نمایش " + filtered.length + " بند از مجموع " + CFG.rules.length + " قانون رسمی سرور";
    }

    if (filtered.length === 0) {
      list.innerHTML =
        '<div class="rules-empty-state">موردی مطابق عبارت جستجو پیدا نشد. کلیدواژه دیگری امتحان کنید یا فیلتر دسته‌بندی را روی «همه قوانین» قرار دهید.</div>';
      return;
    }

    list.innerHTML = filtered
      .map(function (rule, idx) {
        const openFirst = idx === 0 && !q;
        const panelId = "rule-panel-" + rule.number + "-" + idx;
        const sevClass = "is-" + (rule.severityType || "info");
        const exampleHtml = rule.example
          ? '<div class="rule-example-box"><strong>مثال در RP:</strong>' + escapeHtml(rule.example) + "</div>"
          : "";

        return (
          '<article class="accordion-item' +
          (openFirst ? " is-open" : "") +
          '">' +
          '<h3><button type="button" class="accordion-trigger" aria-expanded="' +
          (openFirst ? "true" : "false") +
          '" aria-controls="' +
          panelId +
          '">' +
          '<span class="accordion-trigger-main">' +
          '<span class="rule-num-badge">' +
          escapeHtml(rule.number) +
          "</span>" +
          '<span class="accordion-title-group">' +
          '<span class="accordion-title">' +
          escapeHtml(rule.title) +
          "</span>" +
          '<span class="accordion-summary">' +
          escapeHtml(rule.summary) +
          "</span>" +
          "</span>" +
          "</span>" +
          '<span class="accordion-meta">' +
          '<span class="rule-severity-pill ' +
          sevClass +
          '">' +
          escapeHtml(rule.severity || rule.groupLabel) +
          "</span>" +
          '<svg class="accordion-chevron" aria-hidden="true"><use href="#icon-chevron-down"></use></svg>' +
          "</span>" +
          "</button></h3>" +
          '<div class="accordion-panel" id="' +
          panelId +
          '">' +
          '<div class="accordion-panel-inner"><div class="accordion-body">' +
          escapeHtml(rule.details) +
          exampleHtml +
          "</div></div>" +
          "</div>" +
          "</article>"
        );
      })
      .join("");

    bindAccordionContainer(list, false);

    const toggleAllBtn = document.getElementById("toggle-all-rules-btn");
    if (toggleAllBtn) {
      toggleAllBtn.setAttribute("data-expanded", "false");
      toggleAllBtn.querySelector("span").textContent = "باز کردن همه بندها";
    }
  }

  function initRules() {
    renderRules();

    const tabs = document.querySelectorAll(".rules-tabs .rule-tab");
    tabs.forEach(function (tab) {
      tab.addEventListener("click", function () {
        tabs.forEach(function (t) {
          t.classList.remove("is-active");
          t.setAttribute("aria-selected", "false");
        });
        tab.classList.add("is-active");
        tab.setAttribute("aria-selected", "true");
        activeRuleGroup = tab.getAttribute("data-rule-group") || "all";
        renderRules();
      });
    });

    const searchInput = document.getElementById("rules-search-input");
    if (searchInput) {
      searchInput.addEventListener("input", function () {
        activeRuleQuery = searchInput.value || "";
        renderRules();
      });
    }

    const toggleAllBtn = document.getElementById("toggle-all-rules-btn");
    const list = document.getElementById("rules-accordion");
    if (toggleAllBtn && list) {
      toggleAllBtn.addEventListener("click", function () {
        const isExpanded = toggleAllBtn.getAttribute("data-expanded") === "true";
        const nextState = !isExpanded;
        list.querySelectorAll(".accordion-item").forEach(function (item) {
          item.classList.toggle("is-open", nextState);
          const btn = item.querySelector(".accordion-trigger");
          if (btn) btn.setAttribute("aria-expanded", String(nextState));
        });
        toggleAllBtn.setAttribute("data-expanded", String(nextState));
        toggleAllBtn.querySelector("span").textContent = nextState ? "بستن همه بندها" : "باز کردن همه بندها";
      });
    }
  }

  function initFaq() {
    const list = document.getElementById("faq-accordion");
    if (!list || !Array.isArray(CFG.faq)) return;

    list.innerHTML = CFG.faq
      .map(function (item, idx) {
        const panelId = "faq-panel-" + idx;
        return (
          '<article class="accordion-item">' +
          '<h3><button type="button" class="accordion-trigger" aria-expanded="false" aria-controls="' +
          panelId +
          '">' +
          '<span class="accordion-title">' +
          escapeHtml(item.q) +
          "</span>" +
          '<svg class="accordion-chevron" aria-hidden="true"><use href="#icon-chevron-down"></use></svg>' +
          "</button></h3>" +
          '<div class="accordion-panel" id="' +
          panelId +
          '">' +
          '<div class="accordion-panel-inner"><div class="accordion-body">' +
          escapeHtml(item.a) +
          "</div></div>" +
          "</div>" +
          "</article>"
        );
      })
      .join("");

    bindAccordionContainer(list, true);
  }

  function bindAccordionContainer(container, singleOpen) {
    container.querySelectorAll(".accordion-trigger").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const item = btn.closest(".accordion-item");
        if (!item) return;
        const willOpen = !item.classList.contains("is-open");

        if (singleOpen && willOpen) {
          container.querySelectorAll(".accordion-item.is-open").forEach(function (other) {
            other.classList.remove("is-open");
            const ob = other.querySelector(".accordion-trigger");
            if (ob) ob.setAttribute("aria-expanded", "false");
          });
        }
        item.classList.toggle("is-open", willOpen);
        btn.setAttribute("aria-expanded", String(willOpen));
      });
    });
  }

  /* ---------------------------------------------------------
     10. News & Changelogs
  ---------------------------------------------------------- */
  function initNews() {
    const container = document.getElementById("news-container");
    if (!container) return;

    const items = Array.isArray(CFG.news) ? CFG.news : [];
    if (items.length === 0) {
      container.innerHTML =
        '<div class="news-empty-card">' +
        "<div>" +
        '<div class="news-empty-head">' +
        '<span class="news-empty-icon" aria-hidden="true"><svg class="icon"><use href="#icon-news"></use></svg></span>' +
        "<h3>مرکز اطلاعیه‌ها و آپدیت‌های هفتگی</h3>" +
        "</div>" +
        "<p>جدیدترین آپدیت‌های هفتگی (خودروها، مپ‌ها و سیستم‌های تازه)، زمان‌بندی ایونت‌های شهری و گزارش‌های فنی HOOD RP به‌طور مستقیم در سرور رسمی دیسکورد منتشر می‌شوند. برای جلوگیری از نمایش تاریخ یا خبر ساختگی، این فید پس از افزودن اطلاعیه‌های واقعی در <code dir=\"ltr\" class=\"latin-inline\">config.js</code> به‌صورت خودکار به‌روزرسانی می‌شود.</p>" +
        "</div>" +
        '<div class="news-categories-preview" aria-label="دسته‌بندی‌های قابل انتشار">' +
        '<div class="news-cat-tile"><svg class="icon" aria-hidden="true"><use href="#icon-news"></use></svg><span>اطلاعیه‌های رسمی</span></div>' +
        '<div class="news-cat-tile"><svg class="icon" aria-hidden="true"><use href="#icon-updates"></use></svg><span>آپدیت‌های هفتگی</span></div>' +
        '<div class="news-cat-tile"><svg class="icon" aria-hidden="true"><use href="#icon-sparkles"></use></svg><span>ایونت‌های شهری</span></div>' +
        '<div class="news-cat-tile"><svg class="icon" aria-hidden="true"><use href="#icon-server"></use></svg><span>گزارش نگهداری فنی</span></div>' +
        "</div>" +
        "</div>";
      return;
    }

    container.innerHTML =
      '<div class="news-grid">' +
      items
        .map(function (item) {
          const imgHtml = item.image
            ? '<img src="' +
              escapeHtml(item.image) +
              '" alt="' +
              escapeHtml(item.title) +
              '" class="news-card-img" width="1280" height="720" loading="lazy">'
            : "";
          const linkHtml = item.link
            ? '<a href="' +
              escapeHtml(item.link) +
              '" target="_blank" rel="noopener noreferrer" class="step-link"><span>مطالعه بیشتر</span><svg class="icon" aria-hidden="true"><use href="#icon-external"></use></svg></a>'
            : "";
          return (
            '<article class="news-card">' +
            imgHtml +
            '<div class="news-card-body">' +
            '<div class="news-card-meta">' +
            '<span class="news-cat">' +
            escapeHtml(item.category || "اطلاعیه") +
            "</span>" +
            '<span class="news-date">' +
            escapeHtml(item.date || "") +
            "</span>" +
            "</div>" +
            '<h3 class="news-card-title">' +
            escapeHtml(item.title) +
            "</h3>" +
            '<p class="news-card-excerpt">' +
            escapeHtml(item.excerpt || "") +
            "</p>" +
            linkHtml +
            "</div>" +
            "</article>"
          );
        })
        .join("") +
      "</div>";
  }

  /* ---------------------------------------------------------
     11. Validated Ticket Builder
  ---------------------------------------------------------- */
  function initTicketForm() {
    const form = document.getElementById("ticket-form");
    if (!form) return;

    const playerInput = document.getElementById("ticket-player");
    const discordInput = document.getElementById("ticket-discord");
    const categorySelect = document.getElementById("ticket-category");
    const packageWrap = document.getElementById("package-field-wrap");
    const packageSelect = document.getElementById("ticket-package");
    const subjectInput = document.getElementById("ticket-subject");
    const messageInput = document.getElementById("ticket-message");

    const successBox = document.getElementById("ticket-success-box");
    const previewOutput = document.getElementById("ticket-preview-output");
    const copyAgainBtn = document.getElementById("copy-preview-again-btn");

    const errors = {
      player: document.getElementById("error-player"),
      discord: document.getElementById("error-discord"),
      category: document.getElementById("error-category"),
      subject: document.getElementById("error-subject"),
      message: document.getElementById("error-message"),
    };

    function setError(input, errorEl, msg) {
      if (input) input.classList.toggle("is-invalid", Boolean(msg));
      if (errorEl) errorEl.textContent = msg || "";
    }

    function clearAllErrors() {
      setError(playerInput, errors.player, "");
      setError(discordInput, errors.discord, "");
      setError(categorySelect, errors.category, "");
      setError(subjectInput, errors.subject, "");
      setError(messageInput, errors.message, "");
    }

    if (categorySelect && packageWrap) {
      categorySelect.addEventListener("change", function () {
        const isShop = categorySelect.value === "خرید و مالی";
        packageWrap.hidden = !isShop;
        if (!isShop && packageSelect) packageSelect.value = "";
      });
    }

    form.addEventListener("reset", function () {
      clearAllErrors();
      if (packageWrap) packageWrap.hidden = true;
      if (successBox) successBox.hidden = true;
    });

    form.addEventListener("submit", async function (e) {
      e.preventDefault();
      clearAllErrors();

      let valid = true;
      const playerVal = (playerInput.value || "").trim();
      const discordVal = (discordInput.value || "").trim();
      const categoryVal = (categorySelect.value || "").trim();
      const packageVal = packageSelect ? (packageSelect.value || "").trim() : "";
      const subjectVal = (subjectInput.value || "").trim();
      const messageVal = (messageInput.value || "").trim();

      if (playerVal.length < 2) {
        setError(playerInput, errors.player, "لطفاً نام داخل سرور خود را وارد کنید.");
        valid = false;
      }
      if (discordVal.length < 2) {
        setError(discordInput, errors.discord, "لطفاً نام کاربری معتبر دیسکورد را وارد کنید.");
        valid = false;
      }
      if (!categoryVal) {
        setError(categorySelect, errors.category, "انتخاب موضوع تیکت الزامی است.");
        valid = false;
      }
      if (subjectVal.length < 4) {
        setError(subjectInput, errors.subject, "عنوان تیکت باید حداقل ۴ کاراکتر باشد.");
        valid = false;
      }
      if (messageVal.length < 10) {
        setError(messageInput, errors.message, "لطفاً توضیحات درخواست را کامل‌تر (حداقل ۱۰ کاراکتر) بنویسید.");
        valid = false;
      }

      if (!valid) {
        const firstInvalid = form.querySelector(".is-invalid");
        if (firstInvalid) firstInvalid.focus();
        showToast("لطفاً فیلدهای مشخص‌شده در فرم تیکت را تکمیل کنید.", "warning");
        return;
      }

      const timestamp = new Date().toLocaleString("fa-IR");
      const lines = [
        "=== تیکت HOOD RP ===",
        "موضوع: " + categoryVal,
        "نام داخل سرور: " + playerVal,
        "آیدی دیسکورد: " + discordVal,
      ];
      if (packageVal) lines.push("پکیج انتخابی: " + packageVal);
      lines.push("عنوان: " + subjectVal);
      lines.push("زمان: " + timestamp);
      lines.push("— — —");
      lines.push(messageVal);

      const ticketText = lines.join("\n");
      if (previewOutput) previewOutput.value = ticketText;
      if (successBox) successBox.hidden = false;

      const copied = await copyToClipboard(ticketText);
      if (copied) {
        showToast("متن تیکت کپی شد — در کانال #tickets دیسکورد بچسبانید.", "success");
      } else {
        showToast("متن تیکت آماده شد؛ لطفاً آن را از کادر پیش‌نمایش دستی کپی کنید.", "warning");
      }

      if (successBox) {
        successBox.scrollIntoView({ behavior: REDUCED_MOTION ? "auto" : "smooth", block: "nearest" });
      }
    });

    if (copyAgainBtn && previewOutput) {
      copyAgainBtn.addEventListener("click", async function () {
        const ok = await copyToClipboard(previewOutput.value || "");
        if (ok) showToast("متن تیکت مجدداً در کلیپ‌بورد کپی شد.", "success");
        else showToast("کپی خودکار ممکن نشد؛ متن را دستی انتخاب کنید.", "warning");
      });
    }
  }

  /* ---------------------------------------------------------
     Bootstrap
  ---------------------------------------------------------- */
  document.addEventListener("DOMContentLoaded", function () {
    initShop();
    initGlossary();
    initGallery();
    initRules();
    initNews();
    initFaq();
    initNavigationAndScrollFX();
    initHeroSlides();
    initConfiguredLinks();
    initServerStatus();
    initTicketForm();
    initScrollReveals();
    initCursorSpotlight();
  });
})();
