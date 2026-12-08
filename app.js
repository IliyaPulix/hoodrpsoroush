/* ============================================================
   HOOD RP — interactions
   Vanilla JS · no dependencies
   ============================================================ */

(function () {
  "use strict";

  var cfg = window.HOOD_CONFIG || {};
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var faNum = function (value) {
    return String(value).replace(/\d/g, function (d) {
      return "۰۱۲۳۴۵۶۷۸۹"[Number(d)];
    });
  };

  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) {
    return Array.prototype.slice.call((root || document).querySelectorAll(sel));
  };

  /* ---------------------------------------------------------
     Configuration → DOM
     --------------------------------------------------------- */
  (function applyConfig() {
    if (cfg.discordInvite) {
      $$("[data-cfg-discord]").forEach(function (el) {
        el.setAttribute("href", cfg.discordInvite);
        el.setAttribute("target", "_blank");
        el.setAttribute("rel", "noopener");
      });
    }

    if (cfg.serverAddress) {
      $$("[data-address]").forEach(function (el) {
        el.textContent = cfg.serverAddress;
      });
      $$("[data-connect]").forEach(function (el) {
        el.setAttribute("href", "fivem://connect/" + cfg.serverAddress);
      });
    }

    if (cfg.maxPlayers) {
      $$("[data-max-players]").forEach(function (el) {
        el.textContent = faNum(cfg.maxPlayers);
      });
    }

    if (cfg.ticketsChannel) {
      $$("[data-tickets-channel]").forEach(function (el) {
        el.textContent = cfg.ticketsChannel;
      });
    }

    var yearEl = $("#year");
    if (yearEl) yearEl.textContent = faNum(cfg.copyrightYear || new Date().getFullYear());
  })();

  /* ---------------------------------------------------------
     Toast
     --------------------------------------------------------- */
  var toastEl = $("#toast");
  var toastTimer = null;

  function toast(message) {
    if (!toastEl) return;
    toastEl.textContent = message;
    toastEl.classList.add("show");
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.classList.remove("show");
    }, 3600);
  }

  /* ---------------------------------------------------------
     Clipboard (with legacy fallback)
     --------------------------------------------------------- */
  function copyText(text, done) {
    var finish = function (ok) { done(ok); };

    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).then(
        function () { finish(true); },
        function () { finish(legacyCopy(text)); }
      );
      return;
    }
    finish(legacyCopy(text));
  }

  function legacyCopy(text) {
    var area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.top = "-1000px";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    area.setSelectionRange(0, text.length);
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (err) { ok = false; }
    document.body.removeChild(area);
    return ok;
  }

  $$("[data-copy-address]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      if (!cfg.serverAddress) return;
      var original = btn.innerHTML;
      copyText(cfg.serverAddress, function (ok) {
        toast(ok ? "آدرس اتصال کپی شد." : "کپی نشد؛ آدرس را دستی انتخاب کن.");
        if (!ok) return;
        btn.innerHTML = '<svg class="ic" aria-hidden="true"><use href="assets/icons/sprite.svg#i-check"></use></svg> کپی شد';
        btn.disabled = true;
        window.setTimeout(function () {
          btn.innerHTML = original;
          btn.disabled = false;
        }, 1800);
      });
    });
  });

  /* ---------------------------------------------------------
     Header + mobile navigation
     --------------------------------------------------------- */
  var head = $("#siteHead");
  var burger = $("#burger");
  var nav = $("#nav");

  function setScrolled() {
    if (!head) return;
    head.classList.toggle("scrolled", window.scrollY > 12);
  }
  setScrolled();
  window.addEventListener("scroll", setScrolled, { passive: true });

  function closeNav() {
    if (!nav || !burger) return;
    nav.classList.remove("open");
    burger.setAttribute("aria-expanded", "false");
    burger.setAttribute("aria-label", "باز کردن منو");
    document.body.classList.remove("nav-open");
  }

  function openNav() {
    if (!nav || !burger) return;
    nav.classList.add("open");
    burger.setAttribute("aria-expanded", "true");
    burger.setAttribute("aria-label", "بستن منو");
    document.body.classList.add("nav-open");
  }

  if (burger && nav) {
    burger.addEventListener("click", function () {
      if (nav.classList.contains("open")) closeNav(); else openNav();
    });

    nav.addEventListener("click", function (event) {
      if (event.target.closest("a")) closeNav();
    });

    document.addEventListener("click", function (event) {
      if (!nav.classList.contains("open")) return;
      if (nav.contains(event.target) || burger.contains(event.target)) return;
      closeNav();
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && nav.classList.contains("open")) {
        closeNav();
        burger.focus();
      }
    });

    window.addEventListener("resize", function () {
      if (window.innerWidth > 1080) closeNav();
    });
  }

  /* ---------------------------------------------------------
     Scroll spy for the main navigation
     --------------------------------------------------------- */
  (function scrollSpy() {
    var links = $$("#nav a");
    if (!links.length) return;

    var targets = [];
    links.forEach(function (link) {
      var section = document.getElementById(link.getAttribute("href").slice(1));
      if (section) targets.push({ section: section, link: link });
    });
    if (!targets.length) return;

    var ticking = false;

    function update() {
      var probe = window.scrollY + (head ? head.offsetHeight : 0) + 140;
      var current = targets[0];

      targets.forEach(function (target) {
        if (target.section.offsetTop <= probe) current = target;
      });

      var atBottom = window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4;
      if (atBottom) current = targets[targets.length - 1];

      targets.forEach(function (target) {
        target.link.classList.toggle("is-active", target === current);
      });
    }

    window.addEventListener("scroll", function () {
      if (ticking) return;
      ticking = true;
      window.requestAnimationFrame(function () {
        update();
        ticking = false;
      });
    }, { passive: true });

    window.addEventListener("resize", update);
    update();
  })();

  /* ---------------------------------------------------------
     Server status (honest unknown state unless configured)
     --------------------------------------------------------- */
  var statusBadge = $("#statusBadge");
  var statusText = $("#statusText");
  var playersCount = $("#playersCount");
  var playersBig = $("#playersBig");
  var pingBig = $("#pingBig");
  var pingValue = $("#pingValue");

  function setStatus(state, players, max, ping) {
    var online = state === "online";

    if (statusBadge) {
      statusBadge.textContent = online ? "آنلاین" : "نامشخص";
      statusBadge.classList.toggle("is-online", online);
    }
    if (statusText) {
      statusText.textContent = online ? "آنلاین" : "نامشخص";
      statusText.classList.toggle("is-online", online);
    }

    var capacity = max || cfg.maxPlayers || 64;
    var playerText = online ? String(players) : "—";
    if (playersCount) playersCount.textContent = playerText;
    if (playersBig) playersBig.textContent = playerText;

    var pingText = online && typeof ping === "number" && ping > 0 ? ping + " ms" : "—";
    if (pingValue) pingValue.textContent = pingText;
    if (pingBig) pingBig.textContent = pingText;

    var capacityEls = $$("[data-max-players]");
    capacityEls.forEach(function (el) { el.textContent = faNum(capacity); });

    var firstSub = $(".stat-card .stat-sub");
    if (firstSub) {
      firstSub.textContent = online
        ? "متصل به Cfx.re · به‌روزرسانی هر ۶۰ ثانیه"
        : (cfg.cfxServerId ? "منبع وضعیت در دسترس نیست" : "اتصال به Cfx.re تنظیم نشده است");
    }
  }

  function loadStatus() {
    if (!cfg.cfxServerId) {
      setStatus("unknown");
      return;
    }

    var base = cfg.statusApiBase || "https://servers-frontend.fivem.net/api/servers/single/";
    var url = base + encodeURIComponent(cfg.cfxServerId) + "/dynamic.json";

    fetch(url, { cache: "no-store" })
      .then(function (res) {
        if (!res.ok) throw new Error("status " + res.status);
        return res.json();
      })
      .then(function (data) {
        var payload = data && data.Data ? data.Data : data;
        var players = Number(payload.clients);
        if (!isFinite(players)) throw new Error("no clients field");
        setStatus(
          "online",
          players,
          Number(payload.sv_maxclients) || cfg.maxPlayers,
          Number(payload.ping) || null
        );
      })
      .catch(function () {
        setStatus("unknown");
      });
  }

  if (cfg.cfxServerId) {
    loadStatus();
    window.setInterval(loadStatus, 60000);
  } else {
    setStatus("unknown");
  }

  /* ---------------------------------------------------------
     Gallery lightbox
     --------------------------------------------------------- */
  (function gallery() {
    var grid = $("#galleryGrid");
    var box = $("#lightbox");
    var image = $("#lbImage");
    var caption = $("#lbCaption");
    if (!grid || !box || !image) return;

    var items = $$(".g-item", grid);
    var index = 0;
    var lastFocus = null;

    function render() {
      var item = items[index];
      if (!item) return;
      var img = $("img", item);
      image.src = item.getAttribute("data-full");
      image.alt = (img && img.alt) || "";
      if (caption) caption.textContent = item.getAttribute("data-caption") || "";
    }

    function open(i) {
      index = i;
      lastFocus = document.activeElement;
      render();
      box.hidden = false;
      document.body.style.overflow = "hidden";
      var closeBtn = $("[data-lb-close]", box);
      if (closeBtn) closeBtn.focus();
    }

    function close() {
      box.hidden = true;
      image.src = "";
      document.body.style.overflow = "";
      if (lastFocus) lastFocus.focus();
    }

    function step(delta) {
      index = (index + delta + items.length) % items.length;
      render();
    }

    items.forEach(function (item, i) {
      item.addEventListener("click", function () { open(i); });
    });

    $$("[data-lb-close]", box).forEach(function (b) {
      b.addEventListener("click", close);
    });
    $$("[data-lb-prev]", box).forEach(function (b) {
      b.addEventListener("click", function () { step(1); });
    });
    $$("[data-lb-next]", box).forEach(function (b) {
      b.addEventListener("click", function () { step(-1); });
    });

    box.addEventListener("click", function (event) {
      if (event.target === box) close();
    });

    document.addEventListener("keydown", function (event) {
      if (box.hidden) return;
      if (event.key === "Escape") close();
      if (event.key === "ArrowLeft") step(1);
      if (event.key === "ArrowRight") step(-1);
    });
  })();

  /* ---------------------------------------------------------
     News feed from config
     --------------------------------------------------------- */
  (function news() {
    var grid = $("#newsGrid");
    var empty = $("#newsEmpty");
    if (!grid) return;

    var list = Array.isArray(cfg.news) ? cfg.news : [];
    if (!list.length) { grid.hidden = true; return; }
    if (empty) empty.hidden = true;

    list.forEach(function (item) {
      var article = document.createElement("article");
      article.className = "news-card";

      var thumb = "";
      if (item.image) {
        thumb =
          '<div class="news-thumb"><img src="' + item.image + '" alt="' +
          (item.title || "") + '" loading="lazy" width="640" height="360"></div>';
      }

      var link = item.url
        ? '<a class="news-link" href="' + item.url + '" target="_blank" rel="noopener">ادامهٔ خبر' +
          '<svg class="ic" aria-hidden="true"><use href="assets/icons/sprite.svg#i-arrow"></use></svg></a>'
        : "";

      article.innerHTML =
        thumb +
        '<div class="news-body">' +
          '<div class="news-meta">' +
            (item.category ? '<span class="news-cat">' + item.category + "</span>" : "") +
            (item.date ? '<span class="mono">' + item.date + "</span>" : "") +
          "</div>" +
          "<h3>" + (item.title || "") + "</h3>" +
          "<p>" + (item.excerpt || "") + "</p>" +
          link +
        "</div>";

      grid.appendChild(article);
    });
  })();

  /* ---------------------------------------------------------
     Rules accordion (one open at a time)
     --------------------------------------------------------- */
  (function rules() {
    var all = $$("#rulesList .rule");
    all.forEach(function (item) {
      item.addEventListener("toggle", function () {
        if (!item.open) return;
        all.forEach(function (other) {
          if (other !== item) other.open = false;
        });
      });
    });
  })();

  /* ---------------------------------------------------------
     Support: topic preselect + form
     --------------------------------------------------------- */
  var form = $("#ticketForm");
  var topicSelect = $("#tTopic");
  var bodyField = $("#tBody");
  var countEl = $("#bodyCount");
  var resultBox = $("#ticketResult");
  var preview = $("#ticketPreview");
  var lastTicket = "";

  function syncCount() {
    if (!countEl || !bodyField) return;
    var len = bodyField.value.trim().length;
    countEl.textContent = faNum(len) + " / ۲۰";
    countEl.style.color = len > 0 && len < 20 ? "#c93b3b" : "";
  }

  function chooseTopic(topic) {
    if (!topicSelect) return;
    var found = false;
    Array.prototype.forEach.call(topicSelect.options, function (option) {
      if (option.value === topic) { found = true; }
    });
    if (!found) {
      var opt = document.createElement("option");
      opt.value = topic;
      opt.textContent = "خرید پکیج «" + topic + "»";
      topicSelect.appendChild(opt);
    }
    topicSelect.value = found ? topic : "خرید پکیج «" + topic + "»";
  }

  $$("[data-topic]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      chooseTopic(btn.getAttribute("data-topic"));
      if (form) {
        form.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        if (bodyField) bodyField.focus({ preventScroll: true });
        toast("موضوع «" + btn.getAttribute("data-topic") + "» انتخاب شد.");
      }
    });
  });

  $$("[data-package]").forEach(function (link) {
    link.addEventListener("click", function () {
      if (!topicSelect) return;
      chooseTopic("خرید و مالی");
      window.setTimeout(function () {
        if (bodyField) {
          bodyField.focus({ preventScroll: true });
          if (!bodyField.value.trim()) {
            bodyField.value = "درخواست خرید پکیج «" + link.getAttribute("data-package") + "»\n";
            syncCount();
          }
        }
      }, 420);
      toast("موضوع «خرید و مالی» انتخاب شد؛ نام پکیج را در توضیحات بنویس.");
    });
  });

  if (bodyField) {
    bodyField.addEventListener("input", syncCount);
    syncCount();
  }

  function setError(field, message) {
    if (!field) return;
    var wrap = field.closest(".field");
    var err = $(".field-err", wrap || field.parentNode);
    if (wrap) wrap.classList.toggle("invalid", Boolean(message));
    if (err) err.textContent = message || "";
  }

  if (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();

      var name = form.elements.name;
      var discord = form.elements.discord;
      var body = form.elements.body;
      var proof = form.elements.proof;
      var firstInvalid = null;

      var nameValue = name.value.trim();
      var bodyValue = body.value.trim();
      var discordValue = discord.value.trim();

      setError(name, "");
      setError(body, "");
      setError(discord, "");

      if (nameValue.length < 3) {
        setError(name, "نام داخل سرور را کامل بنویس (حداقل ۳ حرف).");
        firstInvalid = firstInvalid || name;
      }
      if (bodyValue.length < 20) {
        setError(body, "توضیحات باید حداقل ۲۰ کاراکتر باشد تا استاف بتواند بررسی کند.");
        firstInvalid = firstInvalid || body;
      }
      if (discordValue && !/^[A-Za-z0-9._#-]{2,40}$/.test(discordValue)) {
        setError(discord, "آیدی دیسکورد معتبر نیست (فقط حروف انگلیسی، عدد، نقطه و آندرلاین).");
        firstInvalid = firstInvalid || discord;
      }

      if (firstInvalid) {
        firstInvalid.focus();
        toast("چند فیلد نیاز به اصلاح دارد.");
        return;
      }

      var lines = [
        "تیکت HOOD RP",
        "موضوع: " + topicSelect.value,
        "نام داخل سرور: " + nameValue
      ];
      if (discordValue) lines.push("آیدی دیسکورد: " + discordValue);
      lines.push("زمان: " + new Date().toLocaleString("fa-IR"));
      lines.push("—————");
      lines.push(bodyValue);
      lines.push("شاهد/مدرک: " + (proof && proof.checked ? "دارد (پیوست می‌شود)" : "ندارد"));

      lastTicket = lines.join("\n");

      if (preview) preview.textContent = lastTicket;
      if (resultBox) resultBox.hidden = false;

      copyText(lastTicket, function (ok) {
        toast(ok
          ? "متن تیکت کپی شد؛ آن را در کانال تیکت دیسکورد بچسبان."
          : "کپی خودکار ممکن نشد؛ متن را از کادر زیر انتخاب و کپی کن.");
        if (!ok && resultBox) {
          resultBox.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth", block: "center" });
        }
      });
    });
  }

  var copyAgain = $("#copyAgain");
  if (copyAgain) {
    copyAgain.addEventListener("click", function () {
      if (!lastTicket) return;
      copyText(lastTicket, function (ok) {
        toast(ok ? "دوباره کپی شد." : "کپی نشد؛ متن را دستی انتخاب کن.");
      });
    });
  }
})();
