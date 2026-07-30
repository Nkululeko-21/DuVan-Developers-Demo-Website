/* ============================================================
   DU-VAN DEVELOPERS — scroll-driven site controller
   Frame sequence extracted from the supplied construction video.
   Motion timings follow Du-Van Digital Brand System v1.0 §13.
   ============================================================ */
(function () {
  "use strict";

  /* ---------------------------------------------------------
     0. Config
     --------------------------------------------------------- */
  var FRAME_COUNT  = 171;                 // frames/frame_0001..0171.webp (26fps, 1280px)
  var FRAME_PATH   = function (i) {
    return "frames/frame_" + String(i + 1).padStart(4, "0") + ".webp";
  };
  var FRAME_SPEED  = 2.0;                 // scene completes by ~50% of scroll
  var IMAGE_SCALE  = 1.0;                 // full-bleed cover — the site is landscape-led
  var EAGER_COUNT  = 12;                  // frames loaded before first paint

  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  var loader        = document.getElementById("loader");
  var loaderBar     = document.getElementById("loader-bar");
  var loaderPercent = document.getElementById("loader-percent");
  var canvas        = document.getElementById("canvas");
  var canvasWrap    = document.getElementById("canvas-wrap");
  var canvasClip    = document.getElementById("canvas-clip");
  var heroSection   = document.querySelector(".hero-standalone");
  var scrollWrap    = document.getElementById("scroll-container");
  var scrollStage   = document.getElementById("scroll-stage");
  var darkOverlay   = document.getElementById("dark-overlay");
  var header        = document.getElementById("site-header");
  var pageTail      = document.getElementById("page-tail");
  var ctx           = canvas.getContext("2d", { alpha: false });

  var frames        = new Array(FRAME_COUNT);
  var currentFrame  = -1;
  var bgColor       = "#16181B";           /* --ink */

  /* ---------------------------------------------------------
     1. Lenis smooth scroll
     --------------------------------------------------------- */
  var lenis = null;
  if (window.Lenis && !prefersReduced) {
    lenis = new Lenis({
      duration: 1.2,
      easing: function (t) { return Math.min(1, 1.001 - Math.pow(2, -10 * t)); },
      smoothWheel: true
    });
    lenis.on("scroll", ScrollTrigger.update);
    gsap.ticker.add(function (time) { lenis.raf(time * 1000); });
    gsap.ticker.lagSmoothing(0);
  }

  function scrollToTarget(hash) {
    var el = document.querySelector(hash);
    if (!el) return;
    if (lenis) lenis.scrollTo(el, { offset: -72 });
    else el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------------------------------------------------------
     2. Canvas renderer — padded cover with sampled backdrop
     --------------------------------------------------------- */
  function sizeCanvas() {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width  = Math.round(window.innerWidth  * dpr);
    canvas.height = Math.round(window.innerHeight * dpr);
    canvas.style.width  = window.innerWidth + "px";
    canvas.style.height = window.innerHeight + "px";
    drawFrame(Math.max(currentFrame, 0));
  }

  var sampler = document.createElement("canvas");
  sampler.width = sampler.height = 8;
  var sctx = sampler.getContext("2d", { willReadFrequently: true });

  function sampleBgColor(img) {
    try {
      sctx.drawImage(img, 0, 0, 8, 8);
      var d = sctx.getImageData(0, 0, 8, 8).data;
      var r = 0, g = 0, b = 0, n = 0;
      for (var i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; b += d[i + 2]; n++; }
      bgColor = "rgb(" + ((r / n) | 0) + "," + ((g / n) | 0) + "," + ((b / n) | 0) + ")";
    } catch (e) { /* tainted canvas — keep the ink fallback */ }
  }

  function drawFrame(index) {
    var img = frames[index];
    if (!img) return;
    var cw = canvas.width, ch = canvas.height;
    var iw = img.naturalWidth, ih = img.naturalHeight;
    if (!iw || !ih) return;

    if (index % 20 === 0) sampleBgColor(img);

    var scale = Math.max(cw / iw, ch / ih) * IMAGE_SCALE;
    var dw = iw * scale, dh = ih * scale;
    var dx = (cw - dw) / 2, dy = (ch - dh) / 2;

    ctx.fillStyle = bgColor;
    ctx.fillRect(0, 0, cw, ch);
    ctx.drawImage(img, dx, dy, dw, dh);
  }

  /* ---------------------------------------------------------
     3. Two-phase frame preloader
     --------------------------------------------------------- */
  function loadFrame(i) {
    return new Promise(function (resolve) {
      var img = new Image();
      img.decoding = "async";
      img.onload = function () { frames[i] = img; resolve(); };
      img.onerror = function () { resolve(); };
      img.src = FRAME_PATH(i);
    });
  }

  function setProgress(loaded, total) {
    var pct = Math.round((loaded / total) * 100);
    if (loaderBar) loaderBar.style.width = pct + "%";
    if (loaderPercent) loaderPercent.textContent = pct + "%";
  }

  function preload() {
    var loaded = 0;
    var eager = [];
    for (var i = 0; i < Math.min(EAGER_COUNT, FRAME_COUNT); i++) {
      eager.push(loadFrame(i).then(function () { setProgress(++loaded, FRAME_COUNT); }));
    }

    return Promise.all(eager).then(function () {
      sizeCanvas();
      drawFrame(0);
      var rest = [];
      for (var j = EAGER_COUNT; j < FRAME_COUNT; j++) {
        rest.push(loadFrame(j).then(function () { setProgress(++loaded, FRAME_COUNT); }));
      }
      return Promise.all(rest);
    });
  }

  function hideLoader() {
    if (!loader) return;
    loader.classList.add("is-done");
    setTimeout(function () { loader.style.display = "none"; }, 520);
    document.body.classList.add("is-ready");
  }

  /* ---------------------------------------------------------
     4. Hero entrance (staggered: label -> words -> tagline)
     --------------------------------------------------------- */
  function playHero() {
    if (prefersReduced) return;
    var tl = gsap.timeline({ defaults: { ease: "power3.out" } });
    tl.from(".hero-label", { y: 16, opacity: 0, duration: 0.6 })
      .from(".hero-word > span", { yPercent: 110, duration: 0.9, stagger: 0.09 }, "-=0.25")
      .from(".hero-tagline", { y: 16, opacity: 0, duration: 0.7 }, "-=0.45")
      .from(".scroll-indicator", { opacity: 0, duration: 0.5 }, "-=0.4");
  }

  /* ---------------------------------------------------------
     5. Section choreography
        Every section gets a different entrance type; children
        stagger label -> heading -> body -> note/CTA.
     --------------------------------------------------------- */
  var sections = Array.prototype.slice.call(document.querySelectorAll(".scroll-section"));

  function buildTimeline(section) {
    var type = section.dataset.animation;
    var children = section.querySelectorAll(
      ".section-label, .section-heading, .section-body, .rule-list li, .section-note, .cta-row, .btn-text, .stat, .stats-note"
    );
    var tl = gsap.timeline({ paused: true });
    if (prefersReduced || !children.length) return tl;

    switch (type) {
      case "fade-up":
        tl.from(children, { y: 50, opacity: 0, stagger: 0.12, duration: 0.9, ease: "power3.out" });
        break;
      case "slide-left":
        tl.from(children, { x: -80, opacity: 0, stagger: 0.14, duration: 0.9, ease: "power3.out" });
        break;
      case "slide-right":
        tl.from(children, { x: 80, opacity: 0, stagger: 0.14, duration: 0.9, ease: "power3.out" });
        break;
      case "scale-up":
        tl.from(children, { scale: 0.85, opacity: 0, stagger: 0.12, duration: 1.0, ease: "power2.out", transformOrigin: "left center" });
        break;
      case "rotate-in":
        tl.from(children, { y: 40, rotation: 3, opacity: 0, stagger: 0.1, duration: 0.9, ease: "power3.out", transformOrigin: "left center" });
        break;
      case "stagger-up":
        tl.from(children, { y: 60, opacity: 0, stagger: 0.15, duration: 0.8, ease: "power3.out" });
        break;
      case "clip-reveal":
        tl.from(children, { clipPath: "inset(100% 0 0 0)", opacity: 0, stagger: 0.15, duration: 1.2, ease: "power4.inOut" });
        break;
      default:
        tl.from(children, { y: 40, opacity: 0, stagger: 0.12, duration: 0.9, ease: "power3.out" });
    }
    return tl;
  }

  var sectionState = sections.map(function (section) {
    return {
      el: section,
      enter: parseFloat(section.dataset.enter) / 100,
      leave: parseFloat(section.dataset.leave) / 100,
      persist: section.dataset.persist === "true",
      tl: buildTimeline(section),
      active: false,
      done: false
    };
  });

  function updateSections(p) {
    sectionState.forEach(function (s) {
      var inRange = p >= s.enter && p <= s.leave;
      var keep = s.persist && p > s.leave;

      if (inRange || keep) {
        if (!s.active) {
          s.active = true;
          s.el.classList.add("is-active");
          s.el.style.visibility = "visible";
          s.el.style.opacity = "1";
          s.tl.play();
          s.done = true;
        }
      } else if (s.active) {
        s.active = false;
        s.el.classList.remove("is-active");
        s.el.style.opacity = "0";
        s.tl.reverse();
        var el = s.el;
        setTimeout(function () {
          if (!el.classList.contains("is-active")) el.style.visibility = "hidden";
        }, 340);
      }
    });
  }

  /* ---------------------------------------------------------
     5b. Project totals — counted from the rendered register, so
         the badge and the stat can never drift from the list.
         Must run BEFORE initCounters() reads data-value.
     --------------------------------------------------------- */
  function syncProjectCounts() {
    var list = document.getElementById("completed-projects");
    if (!list) return;
    var total = list.querySelectorAll("li").length;

    /* Badge next to the "Completed" heading. */
    document.querySelectorAll("[data-project-count]").forEach(function (el) {
      el.textContent = String(total);
    });

    /* Any stat that declares the register as its source. */
    document.querySelectorAll(".stat-number[data-count-source]").forEach(function (el) {
      var src = document.querySelector(el.dataset.countSource);
      if (src) el.dataset.value = String(src.querySelectorAll("li").length);
    });

    /* Renumber the rows so deletions never leave a gap. */
    list.querySelectorAll("li").forEach(function (li, i) {
      var num = li.querySelector(".pl-num");
      if (num) num.textContent = String(i + 1).padStart(2, "0");
    });
  }

  /* ---------------------------------------------------------
     6. Counters — every figure counts up from zero
     --------------------------------------------------------- */
  function initCounters() {
    document.querySelectorAll(".stat-number").forEach(function (el) {
      var target = parseFloat(el.dataset.value);
      var decimals = parseInt(el.dataset.decimals || "0", 10);
      if (prefersReduced) { el.textContent = target.toFixed(decimals); return; }
      var obj = { v: 0 };
      el.__count = gsap.to(obj, {
        v: target,
        duration: 2,
        ease: "power1.out",
        paused: true,
        onUpdate: function () { el.textContent = obj.v.toFixed(decimals); }
      });
    });
  }

  function playCounters() {
    document.querySelectorAll(".stat-number").forEach(function (el) {
      if (el.__count) el.__count.restart();
    });
  }

  /* ---------------------------------------------------------
     7. Marquees — oversized type sliding horizontally on scroll
     --------------------------------------------------------- */
  var marquees = Array.prototype.slice.call(document.querySelectorAll(".marquee-wrap"));

  function initMarquees() {
    marquees.forEach(function (wrap) {
      var speed = parseFloat(wrap.dataset.scrollSpeed) || -25;
      gsap.to(wrap.querySelector(".marquee-text"), {
        xPercent: speed,
        ease: "none",
        scrollTrigger: {
          trigger: scrollWrap,
          start: "top top",
          end: "bottom bottom",
          scrub: true
        }
      });
    });
  }

  function updateMarquees(p) {
    var fade = 0.05;
    marquees.forEach(function (wrap) {
      var enter = parseFloat(wrap.dataset.enter) / 100;
      var leave = parseFloat(wrap.dataset.leave) / 100;
      var o = 0;
      if (p >= enter - fade && p < enter)      o = (p - (enter - fade)) / fade;
      else if (p >= enter && p <= leave)       o = 1;
      else if (p > leave && p <= leave + fade) o = 1 - (p - leave) / fade;
      wrap.style.opacity = o;
    });
  }

  /* ---------------------------------------------------------
     8. Dark ink overlay behind the figures section
     --------------------------------------------------------- */
  var OVERLAY_ENTER = 0.68, OVERLAY_LEAVE = 0.835, OVERLAY_MAX = 0.9;

  function updateOverlay(p) {
    var fade = 0.04, o = 0;
    if (p >= OVERLAY_ENTER - fade && p < OVERLAY_ENTER)      o = OVERLAY_MAX * ((p - (OVERLAY_ENTER - fade)) / fade);
    else if (p >= OVERLAY_ENTER && p < OVERLAY_LEAVE)        o = OVERLAY_MAX;
    else if (p >= OVERLAY_LEAVE && p <= OVERLAY_LEAVE + fade) o = OVERLAY_MAX * (1 - (p - OVERLAY_LEAVE) / fade);
    darkOverlay.style.opacity = o;
  }

  /* ---------------------------------------------------------
     9. Hero circle-wipe reveal + canvas fade-out at the tail
     --------------------------------------------------------- */
  function updateHero(p) {
    heroSection.style.opacity = Math.max(0, 1 - p * 15);
    heroSection.style.pointerEvents = p > 0.02 ? "none" : "auto";

    var wipe = Math.min(1, Math.max(0, (p - 0.005) / 0.055));
    canvasClip.style.clipPath = "circle(" + (wipe * 80) + "% at 50% 50%)";
  }

  /* ---------------------------------------------------------
     10. Master scroll binding
     --------------------------------------------------------- */
  var countersFired = false;

  function initScroll() {
    initMarquees();
    syncProjectCounts();   /* writes data-value before counters are built */
    initCounters();

    ScrollTrigger.create({
      trigger: scrollWrap,
      start: "top top",
      end: "bottom bottom",
      scrub: true,
      onUpdate: function (self) {
        var p = self.progress;

        /* frame playback */
        var accelerated = Math.min(p * FRAME_SPEED, 1);
        var index = Math.min(Math.floor(accelerated * FRAME_COUNT), FRAME_COUNT - 1);
        if (index !== currentFrame) {
          currentFrame = index;
          requestAnimationFrame(function () { drawFrame(currentFrame); });
        }

        updateHero(p);
        updateSections(p);
        updateMarquees(p);
        updateOverlay(p);

        if (!countersFired && p >= OVERLAY_ENTER) { countersFired = true; playCounters(); }
        if (countersFired && p < OVERLAY_ENTER - 0.06) countersFired = false;
      }
    });

    /* Canvas and copy stage retire once the document tail takes over. */
    ScrollTrigger.create({
      trigger: pageTail,
      start: "top bottom",
      end: "top top",
      scrub: true,
      onUpdate: function (self) {
        var o = 1 - self.progress;
        canvasWrap.style.opacity = o;
        scrollStage.style.opacity = o;
      },
      onLeave: function () {
        canvasWrap.style.visibility = "hidden";
        scrollStage.style.visibility = "hidden";
      },
      onEnterBack: function () {
        canvasWrap.style.visibility = "visible";
        scrollStage.style.visibility = "visible";
      }
    });

    /* Header state */
    ScrollTrigger.create({
      start: 40,
      end: 99999,
      onToggle: function (self) { header.classList.toggle("is-stuck", self.isActive); }
    });

    /* The header inverts only over the light bands (projects, work,
       associated) — not over the ink contact band or the steel footer. */
    ScrollTrigger.create({
      trigger: document.getElementById("projects"),
      start: "top 72px",
      endTrigger: document.getElementById("contact"),
      end: "top 72px",
      onToggle: function (self) { header.classList.toggle("is-light", self.isActive); }
    });
  }

  /* ---------------------------------------------------------
     11. Tail reveals — §13: fade up 12px, once, never re-read
     --------------------------------------------------------- */
  function initReveals() {
    var items = document.querySelectorAll(".reveal");
    if (prefersReduced || !("IntersectionObserver" in window)) {
      items.forEach(function (el) { el.classList.add("is-in"); });
      return;
    }
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-in");
          io.unobserve(entry.target);
        }
      });
    }, { rootMargin: "0px 0px -12% 0px", threshold: 0.05 });
    items.forEach(function (el) { io.observe(el); });
  }

  /* ---------------------------------------------------------
     12. Navigation
     --------------------------------------------------------- */
  function initNav() {
    var toggle = document.getElementById("nav-toggle");
    var nav = document.getElementById("site-nav");
    var root = document.documentElement;

    function isOpen() { return nav.classList.contains("is-open"); }

    function setMenu(open) {
      nav.classList.toggle("is-open", open);
      header.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");

      /* Lock html AND body: the page underneath must not scroll or peek. */
      root.classList.toggle("nav-locked", open);
      document.body.classList.toggle("nav-locked", open);

      /* Lenis drives its own scroll loop, so pause it too. */
      if (lenis) { open ? lenis.stop() : lenis.start(); }
    }

    function closeMenu() { if (isOpen()) setMenu(false); }

    toggle.addEventListener("click", function () { setMenu(!isOpen()); });

    /* Escape closes, matching the visible X control. */
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape") closeMenu();
    });

    /* Resizing up to the inline-nav breakpoint must not leave the page
       locked with a stale open panel. */
    var mq = window.matchMedia("(min-width: 1024px)");
    var onBreakpoint = function (e) { if (e.matches) closeMenu(); };
    if (mq.addEventListener) mq.addEventListener("change", onBreakpoint);
    else mq.addListener(onBreakpoint);

    document.querySelectorAll('a[href^="#"]').forEach(function (link) {
      link.addEventListener("click", function (e) {
        var hash = link.getAttribute("href");
        if (hash.length < 2) return;
        e.preventDefault();
        closeMenu();
        scrollToTarget(hash);
      });
    });
  }

  /* ---------------------------------------------------------
     13. Enquiry form — composes a message to info@duvan.co.sz
         NOTE: no server endpoint is wired up; this opens the
         visitor's own mail client.
     --------------------------------------------------------- */
  function initForm() {
    var form = document.getElementById("enquiry-form");
    if (!form) return;
    var status = document.getElementById("form-status");

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var name = form.name.value.trim();
      var email = form.email.value.trim();
      var type = form.type.value;
      var message = form.message.value.trim();

      if (!name || !email || !message) {
        status.textContent = "Please complete your name, email and project details.";
        status.className = "form-status is-err";
        return;
      }

      var subject = "Website enquiry — " + type;
      var body =
        "Name: " + name + "\n" +
        "Email: " + email + "\n" +
        "Project type: " + type + "\n\n" +
        message;

      window.location.href =
        "mailto:info@duvan.co.sz?subject=" + encodeURIComponent(subject) +
        "&body=" + encodeURIComponent(body);

      status.textContent = "Your email client should now open with the enquiry ready to send.";
      status.className = "form-status is-ok";
    });
  }

  /* ---------------------------------------------------------
     15. Footer — social links + TextHoverEffect
     --------------------------------------------------------- */

  /* ==== CONFIGURE SOCIAL DESTINATIONS HERE ====
     Set `href` to "#" to disable a channel without removing it.
     Every entry opens in a new tab with rel="noopener noreferrer". */
  var SOCIAL_LINKS = [
    {
      label: "Facebook",
      href: "https://www.facebook.com/duvandevelopers/",
      path: "M22 12.06C22 6.5 17.52 2 12 2S2 6.5 2 12.06c0 5.02 3.66 9.18 8.44 9.94v-7.03H7.9v-2.91h2.54V9.85c0-2.52 1.49-3.91 3.77-3.91 1.09 0 2.24.2 2.24.2v2.46h-1.26c-1.24 0-1.63.78-1.63 1.57v1.89h2.78l-.45 2.91h-2.33V22c4.78-.76 8.44-4.92 8.44-9.94Z"
    },
    {
      label: "LinkedIn",
      href: "https://www.linkedin.com/company/du-van-developers",
      path: "M4.98 3.5a2.5 2.5 0 1 1 0 5 2.5 2.5 0 0 1 0-5ZM3 9h4v12H3V9Zm7 0h3.83v1.64h.05c.53-.96 1.83-1.97 3.77-1.97 4.03 0 4.78 2.53 4.78 5.82V21h-4v-5.66c0-1.35-.03-3.09-1.96-3.09-1.96 0-2.26 1.47-2.26 2.99V21h-4V9Z"
    }
  ];

  function renderSocialLinks() {
    var list = document.getElementById("social-list");
    if (!list) return;

    SOCIAL_LINKS.forEach(function (item) {
      var isLive = item.href && item.href !== "#";
      var li = document.createElement("li");
      var a = document.createElement("a");

      a.className = "social-link";
      a.href = item.href || "#";
      a.setAttribute("aria-label", item.label);
      if (isLive) {
        a.target = "_blank";
        a.rel = "noopener noreferrer";
      } else {
        a.setAttribute("aria-disabled", "true");
        a.title = item.label + " — link not yet configured";
      }

      a.innerHTML =
        '<span class="social-icon" aria-hidden="true">' +
          '<svg viewBox="0 0 24 24" fill="currentColor"><path d="' + item.path + '"/></svg>' +
        '</span>' +
        '<span class="social-label">' + item.label + '</span>';

      li.appendChild(a);
      list.appendChild(li);
    });
  }

  /* TextHoverEffect — the reference uses React state + motion's
     animated radialGradient. Here the same three-layer SVG is driven
     by pointer events and a CSS stroke-dash transition. */
  function initTextHoverEffect() {
    var svg = document.getElementById("text-hover-effect");
    if (!svg) return;

    var mask = document.getElementById("thaRevealMask");

    /* Kick off the one-shot red draw-in on the next frame. */
    requestAnimationFrame(function () { svg.classList.add("is-drawn"); });

    if (prefersReduced) return;

    svg.addEventListener("pointerenter", function () { svg.classList.add("is-hovered"); });
    svg.addEventListener("pointerleave", function () { svg.classList.remove("is-hovered"); });
    svg.addEventListener("pointermove", function (e) {
      var r = svg.getBoundingClientRect();
      if (!r.width || !r.height) return;
      mask.setAttribute("cx", (((e.clientX - r.left) / r.width) * 100) + "%");
      mask.setAttribute("cy", (((e.clientY - r.top) / r.height) * 100) + "%");
    });
  }

  function initHoverFooter() {
    renderSocialLinks();
    initTextHoverEffect();
  }

  /* ---------------------------------------------------------
     16. Boot
     --------------------------------------------------------- */
  function onResize() {
    sizeCanvas();
    ScrollTrigger.refresh();
  }

  document.getElementById("year").textContent = String(new Date().getFullYear());

  sizeCanvas();
  syncProjectCounts();   /* badge is correct on first paint, not after preload */
  initNav();
  initReveals();
  initForm();
  initHoverFooter();

  var resizeTimer;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(onResize, 180);
  });

  preload().then(function () {
    hideLoader();
    drawFrame(0);
    initScroll();
    playHero();
    ScrollTrigger.refresh();
  });
})();
